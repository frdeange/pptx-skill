import argparse
import json
import random
import time
from pathlib import Path
from typing import Dict, List, Tuple


SCHEMA_VERSION = "1.0"


def _load_profiles(path: Path) -> Dict:
    with path.open("r", encoding="utf-8") as f:
        data = json.load(f)
    if "profiles" not in data:
        raise ValueError("Invalid style profiles file: missing 'profiles'")
    return data


def _pick(rng: random.Random, choices: List):
    return choices[rng.randrange(len(choices))]


def _choose_layout_sequence(
    rng: random.Random,
    layout_pool: List[str],
    slides: int,
    max_repeat: int,
) -> Tuple[List[str], Dict]:
    seq: List[str] = []
    rerolls = 0
    for _ in range(slides):
        candidate = _pick(rng, layout_pool)
        while len(seq) >= max_repeat and all(x == candidate for x in seq[-max_repeat:]):
            candidate = _pick(rng, layout_pool)
            rerolls += 1
            if rerolls > 2000:
                break
        seq.append(candidate)

    max_run = 1
    current = 1
    for i in range(1, len(seq)):
        if seq[i] == seq[i - 1]:
            current += 1
            max_run = max(max_run, current)
        else:
            current = 1
    return seq, {"max_run": max_run, "rerolls": rerolls}


def build_plan(profile_name: str, slides: int, seed: int, profiles_path: Path) -> Dict:
    profile_data = _load_profiles(profiles_path)
    profiles = profile_data["profiles"]
    if profile_name not in profiles:
        raise ValueError(f"Unknown profile '{profile_name}'")

    profile = profiles[profile_name]
    rng = random.Random(seed)

    palette = _pick(rng, profile["palette_pool"])
    fonts = _pick(rng, profile["font_pairs"])
    motif = _pick(rng, profile["preferred_motifs"])
    layouts, stats = _choose_layout_sequence(
        rng=rng,
        layout_pool=profile["layout_pool"],
        slides=slides,
        max_repeat=int(profile["max_repeat_layout"]),
    )

    anti_patterns = [
        "avoid-title-underline-rule",
        "avoid-identical-slide-openings",
        "avoid-bullet-only-slide-overuse",
        "avoid-reusing-same-card-grid-consecutively",
    ]

    return {
        "schema_version": SCHEMA_VERSION,
        "generated_at_utc": int(time.time()),
        "profile": profile_name,
        "seed": seed,
        "slides": slides,
        "decisions": {
            "palette": palette,
            "font_pair": {"heading": fonts[0], "body": fonts[1]},
            "motif": motif,
            "pattern_weight": profile["pattern_weight"],
            "layout_sequence": layouts,
            "layout_stats": stats,
            "max_repeat_layout_allowed": profile["max_repeat_layout"],
            "anti_patterns": anti_patterns,
        },
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Style planning for pptx-rich")
    sub = parser.add_subparsers(dest="command", required=True)

    plan_cmd = sub.add_parser("plan", help="Generate a deterministic style plan")
    plan_cmd.add_argument("--profile", required=True, choices=["conservative", "balanced", "creative"])
    plan_cmd.add_argument("--slides", type=int, required=True)
    plan_cmd.add_argument("--seed", type=int, required=True)
    plan_cmd.add_argument(
        "--profiles-file",
        default=str(Path(__file__).with_name("style_profiles.json")),
        help="Path to style profile JSON",
    )
    plan_cmd.add_argument("--out", required=True, help="Output JSON file path")

    args = parser.parse_args()

    if args.command == "plan":
        if args.slides <= 0:
            print("slides must be > 0")
            return 2
        plan = build_plan(
            profile_name=args.profile,
            slides=args.slides,
            seed=args.seed,
            profiles_path=Path(args.profiles_file),
        )
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(plan, indent=2), encoding="utf-8")
        print(f"Style plan written: {out_path}")
        return 0

    return 1


if __name__ == "__main__":
    raise SystemExit(main())

