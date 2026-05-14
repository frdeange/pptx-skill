"""Duplicate a slide (or instantiate a slide from a layout) inside an unpacked .pptx folder.

Usage:
  python scripts\\office\\add_slide.py unpacked\\ slide2.xml         # duplicate
  python scripts\\office\\add_slide.py unpacked\\ slideLayout3.xml   # instantiate from layout

This handles:
  - Copying the XML file with a fresh slide number.
  - Updating [Content_Types].xml with the new Override entry.
  - Creating a new _rels file for the slide.
  - Adding the Relationship entry in ppt/_rels/presentation.xml.rels.
  - Printing the <p:sldId> element you need to insert into <p:sldIdLst> of
    ppt/presentation.xml at the desired position.

You're responsible for inserting the printed <p:sldId> at the right position.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from pathlib import Path
from typing import Dict
from xml.etree import ElementTree as ET


NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_PKG_RELS = "http://schemas.openxmlformats.org/package/2006/relationships"
NS_CT = "http://schemas.openxmlformats.org/package/2006/content-types"
NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"

REL_TYPE_SLIDE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide"
REL_TYPE_LAYOUT = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout"
CT_SLIDE = "application/vnd.openxmlformats-officedocument.presentationml.slide+xml"


def _next_slide_number(slides_dir: Path) -> int:
    max_n = 0
    for p in slides_dir.glob("slide*.xml"):
        m = re.match(r"slide(\d+)\.xml$", p.name)
        if m:
            max_n = max(max_n, int(m.group(1)))
    return max_n + 1


def _next_rid(rels_root: ET.Element) -> str:
    used: set[int] = set()
    for rel in rels_root.findall(f"{{{NS_PKG_RELS}}}Relationship"):
        rid = rel.attrib.get("Id", "")
        m = re.match(r"rId(\d+)$", rid)
        if m:
            used.add(int(m.group(1)))
    n = 1
    while n in used:
        n += 1
    return f"rId{n}"


def _register_namespaces() -> None:
    ET.register_namespace("", NS_PKG_RELS)
    ET.register_namespace("ct", NS_CT)
    ET.register_namespace("p", NS_P)
    ET.register_namespace("r", NS_R)


def _layout_target_for_slide(unpacked_dir: Path, slide_xml: str) -> str | None:
    rels_path = unpacked_dir / "ppt" / "slides" / "_rels" / f"{slide_xml}.rels"
    if not rels_path.exists():
        return None
    tree = ET.parse(rels_path)
    for rel in tree.getroot().findall(f"{{{NS_PKG_RELS}}}Relationship"):
        if rel.attrib.get("Type", "").endswith("/slideLayout"):
            return rel.attrib.get("Target", "")
    return None


def _duplicate_slide(unpacked_dir: Path, source_slide: str) -> Dict:
    source_path = unpacked_dir / "ppt" / "slides" / source_slide
    if not source_path.exists():
        raise FileNotFoundError(f"Source slide not found: {source_path}")

    slides_dir = unpacked_dir / "ppt" / "slides"
    new_n = _next_slide_number(slides_dir)
    new_slide_name = f"slide{new_n}.xml"
    new_slide_path = slides_dir / new_slide_name
    shutil.copyfile(source_path, new_slide_path)

    layout_target = _layout_target_for_slide(unpacked_dir, source_slide) or "../slideLayouts/slideLayout1.xml"

    rels_dir = slides_dir / "_rels"
    rels_dir.mkdir(parents=True, exist_ok=True)
    rels_path = rels_dir / f"{new_slide_name}.rels"
    rels_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<Relationships xmlns="{NS_PKG_RELS}">'
        f'<Relationship Id="rId1" Type="{REL_TYPE_LAYOUT}" Target="{layout_target}"/>'
        '</Relationships>'
    )
    rels_path.write_text(rels_xml, encoding="utf-8")

    _add_content_types(unpacked_dir, new_slide_name)
    new_rid = _register_presentation_rel(unpacked_dir, new_slide_name)

    sld_id_block = _emit_sldid_block(unpacked_dir, new_rid)

    return {
        "ok": True,
        "mode": "duplicate",
        "source": str(source_path),
        "new_slide": str(new_slide_path),
        "new_rid": new_rid,
        "sldid_to_insert": sld_id_block,
        "layout_target": layout_target,
    }


def _instantiate_layout(unpacked_dir: Path, source_layout: str) -> Dict:
    layout_path = unpacked_dir / "ppt" / "slideLayouts" / source_layout
    if not layout_path.exists():
        raise FileNotFoundError(f"Layout not found: {layout_path}")

    slides_dir = unpacked_dir / "ppt" / "slides"
    slides_dir.mkdir(parents=True, exist_ok=True)
    new_n = _next_slide_number(slides_dir)
    new_slide_name = f"slide{new_n}.xml"
    new_slide_path = slides_dir / new_slide_name

    new_slide_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        f'xmlns:p="{NS_P}">'
        '<p:cSld><p:spTree>'
        '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
        '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/>'
        '<a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
        '</p:spTree></p:cSld>'
        '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>'
        '</p:sld>'
    )
    new_slide_path.write_text(new_slide_xml, encoding="utf-8")

    layout_target = f"../slideLayouts/{source_layout}"
    rels_dir = slides_dir / "_rels"
    rels_dir.mkdir(parents=True, exist_ok=True)
    rels_path = rels_dir / f"{new_slide_name}.rels"
    rels_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<Relationships xmlns="{NS_PKG_RELS}">'
        f'<Relationship Id="rId1" Type="{REL_TYPE_LAYOUT}" Target="{layout_target}"/>'
        '</Relationships>'
    )
    rels_path.write_text(rels_xml, encoding="utf-8")

    _add_content_types(unpacked_dir, new_slide_name)
    new_rid = _register_presentation_rel(unpacked_dir, new_slide_name)

    sld_id_block = _emit_sldid_block(unpacked_dir, new_rid)

    return {
        "ok": True,
        "mode": "from_layout",
        "source_layout": str(layout_path),
        "new_slide": str(new_slide_path),
        "new_rid": new_rid,
        "sldid_to_insert": sld_id_block,
        "layout_target": layout_target,
    }


def _add_content_types(unpacked_dir: Path, new_slide_name: str) -> None:
    ct_path = unpacked_dir / "[Content_Types].xml"
    if not ct_path.exists():
        raise FileNotFoundError(f"Missing [Content_Types].xml in {unpacked_dir}")
    text = ct_path.read_text(encoding="utf-8")
    part = f"/ppt/slides/{new_slide_name}"
    if part in text:
        return
    override = f'<Override PartName="{part}" ContentType="{CT_SLIDE}"/>'
    text = re.sub(r"</Types>\s*$", f"{override}</Types>", text, flags=re.MULTILINE)
    ct_path.write_text(text, encoding="utf-8")


def _register_presentation_rel(unpacked_dir: Path, new_slide_name: str) -> str:
    rels_path = unpacked_dir / "ppt" / "_rels" / "presentation.xml.rels"
    if not rels_path.exists():
        raise FileNotFoundError(f"Missing rels file: {rels_path}")
    tree = ET.parse(rels_path)
    root = tree.getroot()
    new_rid = _next_rid(root)
    rel = ET.SubElement(root, f"{{{NS_PKG_RELS}}}Relationship")
    rel.set("Id", new_rid)
    rel.set("Type", REL_TYPE_SLIDE)
    rel.set("Target", f"slides/{new_slide_name}")
    ET.register_namespace("", NS_PKG_RELS)
    tree.write(rels_path, encoding="utf-8", xml_declaration=True)
    return new_rid


def _emit_sldid_block(unpacked_dir: Path, new_rid: str) -> str:
    # find next sld id number from presentation.xml
    pres_path = unpacked_dir / "ppt" / "presentation.xml"
    text = pres_path.read_text(encoding="utf-8")
    used_ids: set[int] = set()
    for m in re.finditer(r'<p:sldId\b[^>]*\sid="(\d+)"', text):
        used_ids.add(int(m.group(1)))
    candidate = 256
    while candidate in used_ids:
        candidate += 1
    return f'<p:sldId id="{candidate}" r:id="{new_rid}"/>'


def main() -> int:
    parser = argparse.ArgumentParser(description="Add a slide to an unpacked .pptx folder")
    parser.add_argument("unpacked_dir", help="Path to the unpacked .pptx folder")
    parser.add_argument("source", help="Source slide (slide2.xml) or layout (slideLayout3.xml)")
    args = parser.parse_args()

    _register_namespaces()
    unpacked_dir = Path(args.unpacked_dir).resolve()
    source = args.source.strip()

    if source.startswith("slideLayout"):
        result = _instantiate_layout(unpacked_dir, source)
    elif source.startswith("slide"):
        result = _duplicate_slide(unpacked_dir, source)
    else:
        result = {"ok": False, "error": f"Unknown source kind: {source}"}

    print(json.dumps(result, indent=2))
    if result.get("ok"):
        print("\nInsert this into <p:sldIdLst> at the desired position in ppt/presentation.xml:")
        print(result["sldid_to_insert"])
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    raise SystemExit(main())
