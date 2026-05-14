"""Remove orphan files from an unpacked .pptx folder.

Looks at:
  - ppt/presentation.xml -> <p:sldIdLst> for the slides actually referenced.
  - ppt/_rels/presentation.xml.rels for the slide rels.
  - each slide's _rels for the media it references.

Removes:
  - slide XML files not referenced by <p:sldIdLst>.
  - their _rels files.
  - media files not referenced from any slide/layout/master rels.
  - dangling Override entries in [Content_Types].xml.

Usage:
  python scripts\\office\\clean.py unpacked\\
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Dict, List, Set
from xml.etree import ElementTree as ET


NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_PKG_RELS = "http://schemas.openxmlformats.org/package/2006/relationships"
NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"


def _read_referenced_slide_rids(unpacked_dir: Path) -> Set[str]:
    pres_path = unpacked_dir / "ppt" / "presentation.xml"
    tree = ET.parse(pres_path)
    root = tree.getroot()
    rids: Set[str] = set()
    for sld in root.iter(f"{{{NS_P}}}sldId"):
        rid = sld.attrib.get(f"{{{NS_R}}}id")
        if rid:
            rids.add(rid)
    return rids


def _read_slide_target_for_rids(unpacked_dir: Path, rids: Set[str]) -> Set[str]:
    rels_path = unpacked_dir / "ppt" / "_rels" / "presentation.xml.rels"
    tree = ET.parse(rels_path)
    targets: Set[str] = set()
    for rel in tree.getroot().findall(f"{{{NS_PKG_RELS}}}Relationship"):
        if rel.attrib.get("Id") in rids and rel.attrib.get("Type", "").endswith("/slide"):
            targets.add(rel.attrib.get("Target", ""))
    return targets


def _collect_media_refs(unpacked_dir: Path, slide_xmls: Set[str]) -> Set[str]:
    refs: Set[str] = set()
    # check slide rels
    for slide in slide_xmls:
        rels_file = unpacked_dir / "ppt" / "slides" / "_rels" / f"{slide}.rels"
        if rels_file.exists():
            for rel in ET.parse(rels_file).getroot().findall(f"{{{NS_PKG_RELS}}}Relationship"):
                t = rel.attrib.get("Target", "")
                if "media/" in t:
                    refs.add(Path(t).name)

    # also check layouts and masters (kept even if no slide uses them, but media must stay if referenced)
    for sub in ("slideLayouts", "slideMasters"):
        rels_dir = unpacked_dir / "ppt" / sub / "_rels"
        if not rels_dir.exists():
            continue
        for rels_file in rels_dir.glob("*.rels"):
            for rel in ET.parse(rels_file).getroot().findall(f"{{{NS_PKG_RELS}}}Relationship"):
                t = rel.attrib.get("Target", "")
                if "media/" in t:
                    refs.add(Path(t).name)

    return refs


def clean(unpacked_dir: Path) -> Dict:
    if not unpacked_dir.exists():
        raise FileNotFoundError(f"Folder not found: {unpacked_dir}")
    if not (unpacked_dir / "ppt" / "presentation.xml").exists():
        raise FileNotFoundError(f"Not an unpacked .pptx: {unpacked_dir}")

    rids = _read_referenced_slide_rids(unpacked_dir)
    targets = _read_slide_target_for_rids(unpacked_dir, rids)
    # targets look like "slides/slide2.xml"
    referenced_slide_xmls = {Path(t).name for t in targets if t.startswith("slides/")}

    # remove unreferenced slide files
    removed_slides: List[str] = []
    slides_dir = unpacked_dir / "ppt" / "slides"
    for slide_xml in slides_dir.glob("slide*.xml"):
        if slide_xml.name not in referenced_slide_xmls:
            removed_slides.append(slide_xml.name)
            slide_xml.unlink()
            rels = slides_dir / "_rels" / f"{slide_xml.name}.rels"
            if rels.exists():
                rels.unlink()

    # collect media references and remove unreferenced
    media_refs = _collect_media_refs(unpacked_dir, referenced_slide_xmls)
    removed_media: List[str] = []
    media_dir = unpacked_dir / "ppt" / "media"
    if media_dir.exists():
        for media_file in media_dir.iterdir():
            if media_file.is_file() and media_file.name not in media_refs:
                removed_media.append(media_file.name)
                media_file.unlink()

    # clean Content_Types overrides for removed slides
    ct_path = unpacked_dir / "[Content_Types].xml"
    if removed_slides and ct_path.exists():
        text = ct_path.read_text(encoding="utf-8")
        for slide_name in removed_slides:
            part = f"/ppt/slides/{slide_name}"
            text = re.sub(
                rf'<Override\s+PartName="{re.escape(part)}"[^/]*/>',
                "",
                text,
            )
        ct_path.write_text(text, encoding="utf-8")

    # clean presentation rels for removed slides
    rels_path = unpacked_dir / "ppt" / "_rels" / "presentation.xml.rels"
    if removed_slides and rels_path.exists():
        tree = ET.parse(rels_path)
        root = tree.getroot()
        to_remove = []
        for rel in root.findall(f"{{{NS_PKG_RELS}}}Relationship"):
            target = rel.attrib.get("Target", "")
            if target.startswith("slides/") and Path(target).name in removed_slides:
                to_remove.append(rel)
        for rel in to_remove:
            root.remove(rel)
        ET.register_namespace("", NS_PKG_RELS)
        tree.write(rels_path, encoding="utf-8", xml_declaration=True)

    return {
        "ok": True,
        "removed_slides": removed_slides,
        "removed_media": removed_media,
        "kept_slides": sorted(referenced_slide_xmls),
        "kept_media_refs": sorted(media_refs),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Clean orphan files in an unpacked .pptx folder")
    parser.add_argument("unpacked_dir", help="Folder produced by unpack.py")
    args = parser.parse_args()

    result = clean(Path(args.unpacked_dir).resolve())
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
