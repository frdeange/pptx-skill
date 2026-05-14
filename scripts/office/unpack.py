"""Extract a .pptx into a working folder, pretty-printing XML and normalizing smart quotes.

Usage:
  python scripts\\office\\unpack.py input.pptx target_dir\\

Output:
  target_dir\\ contains the unpacked tree. XML files are pretty-printed.
  A .quotes-map.json file records the smart-quote substitutions so pack.py can reverse them.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import zipfile
from pathlib import Path
from typing import Dict

try:
    from defusedxml import minidom  # type: ignore
except Exception:  # pragma: no cover
    from xml.dom import minidom  # type: ignore


SMART_QUOTES = {
    "\u201C": '"',
    "\u201D": '"',
    "\u2018": "'",
    "\u2019": "'",
}

PRETTY_EXCLUDE_PARTS = {"docProps/thumbnail.jpeg"}


def _is_xml(name: str) -> bool:
    lower = name.lower()
    return lower.endswith(".xml") or lower.endswith(".rels")


def _pretty_xml(data: bytes) -> bytes:
    text = data.decode("utf-8")
    try:
        dom = minidom.parseString(text)
        pretty = dom.toprettyxml(indent="  ", encoding="UTF-8")
        # minidom adds blank lines; collapse them
        cleaned_lines = []
        for line in pretty.decode("utf-8").splitlines():
            if line.strip():
                cleaned_lines.append(line)
        return ("\n".join(cleaned_lines) + "\n").encode("utf-8")
    except Exception:
        return data


def _replace_smart_quotes(text: str) -> str:
    out = text
    for smart, plain in SMART_QUOTES.items():
        out = out.replace(smart, plain)
    return out


def unpack(input_pptx: Path, target_dir: Path) -> Dict:
    if not input_pptx.exists():
        raise FileNotFoundError(f"Input not found: {input_pptx}")
    if target_dir.exists():
        shutil.rmtree(target_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    smart_count = 0

    with zipfile.ZipFile(input_pptx, "r") as zf:
        for member in zf.namelist():
            data = zf.read(member)
            out_path = target_dir / member
            out_path.parent.mkdir(parents=True, exist_ok=True)

            if _is_xml(member) and member not in PRETTY_EXCLUDE_PARTS:
                text = data.decode("utf-8")
                count_before = sum(text.count(q) for q in SMART_QUOTES)
                if count_before:
                    text = _replace_smart_quotes(text)
                    smart_count += count_before
                pretty = _pretty_xml(text.encode("utf-8"))
                out_path.write_bytes(pretty)
            else:
                out_path.write_bytes(data)

    map_path = target_dir / ".quotes-map.json"
    map_path.write_text(
        json.dumps({"smart_quotes_replaced": smart_count}, indent=2),
        encoding="utf-8",
    )

    return {
        "ok": True,
        "input": str(input_pptx),
        "output_dir": str(target_dir),
        "smart_quotes_replaced": smart_count,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Unpack a .pptx into a working folder")
    parser.add_argument("input", help="Path to the .pptx file")
    parser.add_argument("output_dir", help="Target folder (will be replaced if it exists)")
    args = parser.parse_args()

    result = unpack(Path(args.input).resolve(), Path(args.output_dir).resolve())
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
