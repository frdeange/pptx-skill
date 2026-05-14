"""Pack a working folder back into a valid .pptx, re-encoding smart quotes.

Usage:
  python scripts\\office\\pack.py unpacked_dir\\ output.pptx [--original template.pptx]

The optional --original is used to verify that no required parts went missing
and as a tie-breaker for content types if the working folder has been edited.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
from pathlib import Path
from typing import Dict, List, Set


SMART_QUOTES_REVERSE = [
    (re.compile(r"&#x201C;"), "\u201C"),
    (re.compile(r"&#x201D;"), "\u201D"),
    (re.compile(r"&#x2018;"), "\u2018"),
    (re.compile(r"&#x2019;"), "\u2019"),
]


def _is_xml(name: str) -> bool:
    lower = name.lower()
    return lower.endswith(".xml") or lower.endswith(".rels")


def _condense_xml(text: str) -> str:
    # collapse multi-line indentation between tags
    text = re.sub(r">\s+<", "><", text)
    return text.strip() + "\n"


def _restore_smart_quotes(text: str) -> str:
    out = text
    for pattern, replacement in SMART_QUOTES_REVERSE:
        out = pattern.sub(replacement, out)
    return out


def _collect_required_parts(original_pptx: Path) -> Set[str]:
    with zipfile.ZipFile(original_pptx, "r") as zf:
        return set(zf.namelist())


def pack(source_dir: Path, output_pptx: Path, original_pptx: Path | None) -> Dict:
    if not source_dir.exists() or not source_dir.is_dir():
        raise FileNotFoundError(f"Source folder not found: {source_dir}")
    if not (source_dir / "[Content_Types].xml").exists():
        raise FileNotFoundError(
            f"[Content_Types].xml missing in {source_dir}; was this folder unpacked from a .pptx?"
        )

    output_pptx.parent.mkdir(parents=True, exist_ok=True)

    files_to_write: List[Path] = []
    for p in source_dir.rglob("*"):
        if p.is_file() and p.name != ".quotes-map.json":
            files_to_write.append(p)

    missing_required: List[str] = []
    if original_pptx and original_pptx.exists():
        required = _collect_required_parts(original_pptx)
        present = {p.relative_to(source_dir).as_posix() for p in files_to_write}
        for name in required:
            if name not in present and not name.startswith("docProps/thumbnail"):
                missing_required.append(name)

    if missing_required:
        return {
            "ok": False,
            "error": "missing required parts compared to original",
            "missing_required": missing_required,
        }

    with zipfile.ZipFile(output_pptx, "w", zipfile.ZIP_DEFLATED) as zf:
        for path in files_to_write:
            arcname = path.relative_to(source_dir).as_posix()
            if _is_xml(arcname):
                text = path.read_text(encoding="utf-8")
                text = _restore_smart_quotes(text)
                text = _condense_xml(text)
                zf.writestr(arcname, text.encode("utf-8"))
            else:
                zf.write(path, arcname)

    return {
        "ok": True,
        "source_dir": str(source_dir),
        "output_pptx": str(output_pptx),
        "files_written": len(files_to_write),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Pack a working folder back into a .pptx")
    parser.add_argument("source_dir", help="Unpacked working folder")
    parser.add_argument("output_pptx", help="Output .pptx path")
    parser.add_argument("--original", default=None, help="Original .pptx for required-parts validation")
    args = parser.parse_args()

    result = pack(
        Path(args.source_dir).resolve(),
        Path(args.output_pptx).resolve(),
        Path(args.original).resolve() if args.original else None,
    )
    print(json.dumps(result, indent=2))
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    raise SystemExit(main())
