"""Generate a thumbnail grid (PNG) for a .pptx.

Uses PowerPoint COM to export each slide as PNG, then composes them in a grid.

Usage:
  python scripts\\office\\thumbnail.py deck.pptx [--out thumbnails.jpg] [--cols 3] [--dpi 96]
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import tempfile
from pathlib import Path
from typing import Dict

try:
    from PIL import Image, ImageDraw, ImageFont  # type: ignore
except Exception:
    Image = None  # type: ignore
    ImageDraw = None  # type: ignore
    ImageFont = None  # type: ignore

# Lazy import via subprocess to keep this script importable on non-Windows machines
import subprocess


def _run_renderer(input_pptx: Path, out_dir: Path, dpi: int) -> Dict:
    renderer = Path(__file__).with_name("powerpoint.py")
    cmd = [
        sys.executable,
        str(renderer),
        "render",
        "--input",
        str(input_pptx),
        "--out-dir",
        str(out_dir),
        "--png",
        "--dpi",
        str(dpi),
        "--include-hidden",
        "true",
        "--json",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    try:
        return json.loads(proc.stdout)
    except Exception:
        return {
            "ok": False,
            "error": (proc.stderr or proc.stdout or "render failed")[:500],
        }


def build_thumbnail(
    input_pptx: Path,
    out_image: Path,
    cols: int,
    dpi: int,
) -> Dict:
    if Image is None:
        raise RuntimeError("Pillow is required: pip install Pillow")

    with tempfile.TemporaryDirectory() as tmp:
        render_dir = Path(tmp) / "render"
        result = _run_renderer(input_pptx, render_dir, dpi)
        if not result.get("ok"):
            return {"ok": False, "error": "render failed", "detail": result}

        slides_dir = render_dir / "slides"
        png_paths = sorted(slides_dir.glob("slide-*.png"))
        if not png_paths:
            return {"ok": False, "error": "no slide PNGs found"}

        # measure
        images = [Image.open(p).convert("RGB") for p in png_paths]
        tw = max(img.width for img in images)
        th = max(img.height for img in images)
        rows = math.ceil(len(images) / cols)

        margin = max(8, tw // 80)
        label_h = max(18, th // 30)
        cell_w = tw + margin
        cell_h = th + margin + label_h

        canvas_w = cols * cell_w + margin
        canvas_h = rows * cell_h + margin

        canvas = Image.new("RGB", (canvas_w, canvas_h), (245, 245, 245))
        draw = ImageDraw.Draw(canvas)
        try:
            font = ImageFont.truetype("arial.ttf", size=max(12, label_h - 6))
        except Exception:
            font = ImageFont.load_default()

        for idx, (img, path) in enumerate(zip(images, png_paths)):
            r = idx // cols
            c = idx % cols
            x = margin + c * cell_w
            y = margin + r * cell_h
            canvas.paste(img, (x, y))
            draw.text(
                (x + 4, y + th + 4),
                path.name,
                fill=(40, 40, 40),
                font=font,
            )

        out_image.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(out_image, quality=88)

    return {
        "ok": True,
        "input": str(input_pptx),
        "output": str(out_image),
        "slides": len(png_paths),
        "cols": cols,
        "rows": rows,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate a thumbnail grid for a .pptx")
    parser.add_argument("input", help="Path to the .pptx file")
    parser.add_argument("--out", default="thumbnails.jpg", help="Output image path")
    parser.add_argument("--cols", type=int, default=3)
    parser.add_argument("--dpi", type=int, default=96, help="Render DPI (lower = smaller cells)")
    args = parser.parse_args()

    result = build_thumbnail(
        input_pptx=Path(args.input).resolve(),
        out_image=Path(args.out).resolve(),
        cols=max(1, args.cols),
        dpi=args.dpi,
    )
    print(json.dumps(result, indent=2))
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    raise SystemExit(main())
