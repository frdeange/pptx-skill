#!/usr/bin/env python3
"""validate_layout.py — detect overflow and severe overlap in a PPTX.

Reads a PPTX via python-pptx (if installed) or falls back to parsing the XML
directly. Emits a JSON report:

  {
    "schema_version": "1.0",
    "file": "<path>",
    "slide_count": N,
    "issues": [
       {"slide": 1, "type": "overflow", "shape": "...", "detail": "..."},
       {"slide": 2, "type": "overlap",  "shapes": ["a","b"], "detail": "..."}
    ]
  }
"""
from __future__ import annotations
import argparse
import json
import sys
import zipfile
from pathlib import Path
import re
import xml.etree.ElementTree as ET

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}

EMU_PER_INCH = 914400


def emu_to_in(v):
    try:
        return float(v) / EMU_PER_INCH
    except (TypeError, ValueError):
        return 0.0


def get_slide_size(prs_xml):
    sld_sz = prs_xml.find("p:sldSz", NS)
    if sld_sz is None:
        return 13.333, 7.5
    return emu_to_in(sld_sz.get("cx")), emu_to_in(sld_sz.get("cy"))


def iter_shapes(slide_xml):
    spTree = slide_xml.find(".//p:cSld/p:spTree", NS)
    if spTree is None:
        return
    for sp in list(spTree):
        tag = sp.tag.split("}")[-1]
        if tag not in ("sp", "pic", "graphicFrame", "cxnSp", "grpSp"):
            continue
        nv = sp.find(".//p:nvSpPr/p:cNvPr", NS)
        if nv is None:
            nv = sp.find(".//p:nvPicPr/p:cNvPr", NS)
        if nv is None:
            nv = sp.find(".//p:nvGraphicFramePr/p:cNvPr", NS)
        if nv is None:
            nv = sp.find(".//p:nvGrpSpPr/p:cNvPr", NS)
        name = nv.get("name") if nv is not None else tag

        xfrm = sp.find(".//a:xfrm", NS)
        if xfrm is None:
            xfrm = sp.find(".//p:xfrm", NS)
        if xfrm is None:
            continue
        off = xfrm.find("a:off", NS)
        ext = xfrm.find("a:ext", NS)
        if off is None or ext is None:
            continue
        x = emu_to_in(off.get("x"))
        y = emu_to_in(off.get("y"))
        w = emu_to_in(ext.get("cx"))
        h = emu_to_in(ext.get("cy"))

        # Does this shape contain non-empty text?
        has_text = False
        for t in sp.iter():
            if t.tag.endswith("}t") and (t.text or "").strip():
                has_text = True
                break
        # Does this shape have a solid fill (i.e. is it visually a card/background)?
        has_fill = sp.find(".//a:solidFill", NS) is not None or sp.find(".//a:gradFill", NS) is not None

        yield {
            "name": name, "x": x, "y": y, "w": w, "h": h,
            "has_text": has_text, "has_fill": has_fill, "tag": tag,
        }


def overlap_area(a, b):
    ox = max(0.0, min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"]))
    oy = max(0.0, min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"]))
    return ox * oy


def analyze(pptx_path: Path, overlap_threshold_pct: float = 0.40):
    issues = []
    with zipfile.ZipFile(pptx_path) as z:
        prs_xml = ET.fromstring(z.read("ppt/presentation.xml"))
        slide_w, slide_h = get_slide_size(prs_xml)

        slide_names = sorted(
            [n for n in z.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", n)],
            key=lambda n: int(re.search(r"slide(\d+)", n).group(1)),
        )

        for idx, name in enumerate(slide_names, start=1):
            slide_xml = ET.fromstring(z.read(name))
            shapes = list(iter_shapes(slide_xml))

            for sh in shapes:
                # Overflow checks (tolerance 0.05 in)
                if sh["x"] + sh["w"] > slide_w + 0.05 or sh["y"] + sh["h"] > slide_h + 0.05:
                    # Decorative bleed (no text) is intentional in many designs — flag softly.
                    severity = "error" if sh["has_text"] else "warn"
                    issues.append({
                        "slide": idx,
                        "type": "overflow-content" if sh["has_text"] else "overflow-decorative",
                        "severity": severity,
                        "shape": sh["name"],
                        "detail": f"Bounds ({sh['x']:.2f},{sh['y']:.2f},{sh['w']:.2f}x{sh['h']:.2f}) exceed slide {slide_w:.2f}x{slide_h:.2f}",
                    })
                if sh["x"] < -0.05 or sh["y"] < -0.05:
                    severity = "error" if sh["has_text"] else "warn"
                    issues.append({
                        "slide": idx,
                        "type": "negative-position",
                        "severity": severity,
                        "shape": sh["name"],
                        "detail": f"Origin ({sh['x']:.2f},{sh['y']:.2f}) is off-slide",
                    })

            # Overlap pairwise — only flag REAL conflicts:
            #  - text-on-text (two text boxes colliding)
            #  - filled-on-filled with no text (visual element collision)
            # Skip text-over-card or text-over-image (intentional composition).
            for i in range(len(shapes)):
                for j in range(i + 1, len(shapes)):
                    a, b = shapes[i], shapes[j]
                    area_a = a["w"] * a["h"]
                    area_b = b["w"] * b["h"]
                    if area_a <= 0 or area_b <= 0:
                        continue
                    # Skip if either shape covers more than 60% of slide (likely background)
                    if area_a > 0.6 * slide_w * slide_h or area_b > 0.6 * slide_w * slide_h:
                        continue
                    # Skip intentional layering: text over a filled shape with no text.
                    text_pair = a["has_text"] and b["has_text"]
                    visual_pair = (not a["has_text"]) and (not b["has_text"]) and a["has_fill"] and b["has_fill"]
                    if not (text_pair or visual_pair):
                        continue
                    ov = overlap_area(a, b)
                    smaller = min(area_a, area_b)
                    if ov / smaller > overlap_threshold_pct:
                        issues.append({
                            "slide": idx,
                            "type": "overlap",
                            "severity": "error",
                            "shapes": [a["name"], b["name"]],
                            "kind": "text-on-text" if text_pair else "visual-on-visual",
                            "detail": f"{ov / smaller * 100:.0f}% overlap of smaller shape",
                        })

    return {
        "schema_version": "1.0",
        "file": str(pptx_path),
        "slide_count": len(slide_names),
        "slide_size_in": [round(slide_w, 3), round(slide_h, 3)],
        "issue_count": len(issues),
        "error_count": sum(1 for it in issues if it.get("severity") == "error"),
        "warn_count":  sum(1 for it in issues if it.get("severity") == "warn"),
        "issues": issues,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--out", default=None)
    ap.add_argument("--overlap-threshold", type=float, default=0.40,
                    help="Fraction of the smaller shape that must be overlapped to flag (default 0.40)")
    args = ap.parse_args()

    path = Path(args.input)
    if not path.exists():
        print(f"ERROR: file not found: {path}", file=sys.stderr)
        sys.exit(2)

    report = analyze(path, overlap_threshold_pct=args.overlap_threshold)
    out_path = Path(args.out) if args.out else path.with_suffix(".layout-report.json")
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"OK: wrote {out_path} — {report['error_count']} errors, {report['warn_count']} warnings across {report['slide_count']} slides")
    if report["error_count"] > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
