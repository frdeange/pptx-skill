import argparse
import json
import re
import subprocess
import sys
import time
import zipfile
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from xml.etree import ElementTree as ET


SCHEMA_VERSION = "1.0"
NS_A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
NS_R = "{http://schemas.openxmlformats.org/package/2006/relationships}"

PLACEHOLDER_PATTERNS = [
    re.compile(r"\{\{[^}]+\}\}"),
    re.compile(r"\$\{[^}]+\}"),
    re.compile(r"<[^>]{2,40}>"),
    re.compile(r"\b(lorem ipsum|todo|tbd|xxxx|placeholder)\b", re.IGNORECASE),
]


def _read_slide_texts(zf: zipfile.ZipFile) -> Dict[int, List[str]]:
    result: Dict[int, List[str]] = {}
    slide_files = sorted(
        [name for name in zf.namelist() if name.startswith("ppt/slides/slide") and name.endswith(".xml")],
        key=lambda x: int(re.search(r"slide(\d+)\.xml$", x).group(1)),
    )
    for name in slide_files:
        num = int(re.search(r"slide(\d+)\.xml$", name).group(1))
        xml_bytes = zf.read(name)
        root = ET.fromstring(xml_bytes)
        texts = []
        for node in root.iter(f"{NS_A}t"):
            if node.text:
                texts.append(node.text)
        result[num] = texts
    return result


def _find_layout_targets(zf: zipfile.ZipFile) -> Dict[int, str]:
    mapping: Dict[int, str] = {}
    rel_files = sorted(
        [name for name in zf.namelist() if name.startswith("ppt/slides/_rels/slide") and name.endswith(".xml.rels")],
        key=lambda x: int(re.search(r"slide(\d+)\.xml\.rels$", x).group(1)),
    )
    for rel_name in rel_files:
        num = int(re.search(r"slide(\d+)\.xml\.rels$", rel_name).group(1))
        xml_bytes = zf.read(rel_name)
        root = ET.fromstring(xml_bytes)
        target = ""
        for rel in root.iter(f"{NS_R}Relationship"):
            rel_type = rel.attrib.get("Type", "")
            if rel_type.endswith("/slideLayout"):
                target = rel.attrib.get("Target", "")
                break
        mapping[num] = target or "unknown-layout"
    return mapping


def _max_consecutive_run(items: List[str]) -> int:
    if not items:
        return 0
    best = 1
    curr = 1
    for i in range(1, len(items)):
        if items[i] == items[i - 1]:
            curr += 1
            best = max(best, curr)
        else:
            curr = 1
    return best


def _scan_placeholders(slide_text: Dict[int, List[str]]) -> List[Dict]:
    findings = []
    for slide, texts in slide_text.items():
        for text in texts:
            for pattern in PLACEHOLDER_PATTERNS:
                if pattern.search(text):
                    findings.append(
                        {
                            "slide": slide,
                            "text": text,
                            "pattern": pattern.pattern,
                        }
                    )
                    break
    return findings


def _run_style_plan(profile: str, slides: int, seed: int, out_dir: Path) -> Tuple[Optional[Path], Optional[Dict], Optional[str]]:
    plan_path = out_dir / "style-plan.json"
    planner = Path(__file__).resolve().parents[1] / "style" / "style_planner.py"
    cmd = [
        sys.executable,
        str(planner),
        "plan",
        "--profile",
        profile,
        "--slides",
        str(slides),
        "--seed",
        str(seed),
        "--out",
        str(plan_path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        return None, None, proc.stderr or proc.stdout
    try:
        data = json.loads(plan_path.read_text(encoding="utf-8"))
        return plan_path, data, None
    except Exception as ex:
        return plan_path, None, str(ex)


def _run_render(input_path: Path, out_dir: Path, include_hidden: bool, dpi: int, timeout: int) -> Tuple[Optional[Dict], Optional[str]]:
    renderer = Path(__file__).resolve().parents[1] / "office" / "powerpoint.py"
    cmd = [
        sys.executable,
        str(renderer),
        "render",
        "--input",
        str(input_path),
        "--out-dir",
        str(out_dir / "render"),
        "--pdf",
        "--png",
        "--dpi",
        str(dpi),
        "--include-hidden",
        "true" if include_hidden else "false",
        "--timeout",
        str(timeout),
        "--json",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0 and not proc.stdout.strip():
        return None, proc.stderr or "Render failed."
    try:
        payload = json.loads(proc.stdout)
    except Exception:
        return None, f"Render JSON parse failed: {proc.stdout[:300]}"
    if not payload.get("ok", False):
        return payload, payload.get("error", "Render reported failure.")
    return payload, None


def run_qa(
    input_pptx: Path,
    out_dir: Path,
    profile: str,
    seed: int,
    run_render: bool,
    include_hidden: bool,
    dpi: int,
    timeout: int,
) -> Dict:
    started = time.time()
    out_dir.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(input_pptx, "r") as zf:
        slide_text = _read_slide_texts(zf)
        layout_targets = _find_layout_targets(zf)

    slide_count = len(slide_text)
    placeholder_findings = _scan_placeholders(slide_text)
    layout_sequence = [layout_targets.get(i, "unknown-layout") for i in sorted(layout_targets.keys())]
    max_layout_run = _max_consecutive_run(layout_sequence)

    style_path, style_plan, style_error = _run_style_plan(profile, max(slide_count, 1), seed, out_dir)
    allowed_run = None
    if style_plan:
        allowed_run = style_plan["decisions"]["max_repeat_layout_allowed"]

    checks = []
    checks.append(
        {
            "name": "slide_count_nonzero",
            "ok": slide_count > 0,
            "detail": f"slides={slide_count}",
        }
    )
    checks.append(
        {
            "name": "placeholder_scan",
            "ok": len(placeholder_findings) == 0,
            "detail": f"findings={len(placeholder_findings)}",
        }
    )
    if allowed_run is not None:
        checks.append(
            {
                "name": "layout_repetition",
                "ok": max_layout_run <= allowed_run,
                "detail": f"max_run={max_layout_run}, allowed={allowed_run}",
            }
        )
    else:
        checks.append(
            {
                "name": "layout_repetition",
                "ok": False,
                "detail": f"style plan unavailable: {style_error}",
            }
        )

    render_data = None
    render_error = None
    if run_render:
        render_data, render_error = _run_render(input_pptx, out_dir, include_hidden, dpi, timeout)
        checks.append(
            {
                "name": "powerpoint_render",
                "ok": render_error is None and bool(render_data and render_data.get("ok")),
                "detail": render_error or "render ok",
            }
        )

    ok = all(item["ok"] for item in checks)
    report = {
        "schema_version": SCHEMA_VERSION,
        "ok": ok,
        "input": str(input_pptx),
        "profile": profile,
        "seed": seed,
        "generated_at_utc": int(time.time()),
        "duration_seconds": round(time.time() - started, 3),
        "checks": checks,
        "metrics": {
            "slide_count": slide_count,
            "layout_sequence": layout_sequence,
            "max_layout_run": max_layout_run,
            "placeholder_findings": len(placeholder_findings),
        },
        "findings": {
            "placeholder_examples": placeholder_findings[:25],
            "style_plan_path": str(style_path) if style_path else None,
            "style_plan_error": style_error,
            "render": render_data,
            "render_error": render_error,
        },
        "manual_visual_checklist": [
            "Check text overflow/cutoff on each exported slide PNG.",
            "Check overlaps and minimum spacing consistency.",
            "Check contrast for body text and icons.",
            "Check if visual rhythm varies (no repeated opening pattern).",
            "Check if citations/footers collide with content.",
        ],
    }
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="QA runner for pptx-rich")
    parser.add_argument("--input", required=True, help="Input PPTX")
    parser.add_argument("--out-dir", required=True, help="Output directory")
    parser.add_argument("--profile", default="balanced", choices=["conservative", "balanced", "creative"])
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--render", action="store_true", help="Run PowerPoint render to PDF/PNG")
    parser.add_argument("--include-hidden", action="store_true")
    parser.add_argument("--dpi", type=int, default=150)
    parser.add_argument("--timeout", type=int, default=180)

    args = parser.parse_args()

    input_path = Path(args.input).resolve()
    out_dir = Path(args.out_dir).resolve()
    if not input_path.exists():
        print(f"Input file not found: {input_path}")
        return 2

    report = run_qa(
        input_pptx=input_path,
        out_dir=out_dir,
        profile=args.profile,
        seed=args.seed,
        run_render=args.render,
        include_hidden=args.include_hidden,
        dpi=args.dpi,
        timeout=args.timeout,
    )

    report_path = out_dir / "qa-report.json"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"QA report written: {report_path}")
    for check in report["checks"]:
        status = "OK" if check["ok"] else "FAIL"
        print(f"- {status}: {check['name']} ({check['detail']})")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

