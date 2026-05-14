# QA: Content + Visual

QA is not optional. **Your first render is almost never correct.** Approach this as a bug hunt, not a confirmation step. If your first pass finds zero issues, you weren't looking hard enough.

---

## QA stages

1. **Content QA** — placeholders, ordering, typos.
2. **Structural QA** — layout repetition, slide count.
3. **Visual QA** — overflow, overlap, contrast, alignment.
4. **Variation QA** — does the deck feel monotonous?

The runner handles 1–2 automatically. Stages 3–4 require human (or sub-agent) eyes on actual rendered images.

---

## Run the automated checks

```powershell
python scripts\qa\run_qa.py --input deck.pptx --out-dir qa-out --profile balanced --seed 42 --render
```

Flags:
- `--render` — exports a PDF and per-slide PNGs via PowerPoint COM. Required for visual QA.
- `--include-hidden` — also render hidden slides.
- `--dpi 200` — higher resolution PNGs (default 150).
- `--timeout 300` — total seconds budget for the render (default 180).
- `--profile <conservative|balanced|creative>` — sets the layout-repetition tolerance.
- `--seed 42` — deterministic style-plan reference.

Outputs:

```
qa-out\
  qa-report.json           <-- machine-readable summary
  style-plan.json          <-- reference plan used for repetition checks
  render\
    deck.pdf
    slides\
      slide-01-...png
      slide-02-...png
      ...
```

---

## Read `qa-report.json`

Structure:

```json
{
  "schema_version": "1.0",
  "ok": false,
  "profile": "balanced",
  "seed": 42,
  "checks": [
    { "name": "slide_count_nonzero",  "ok": true,  "detail": "slides=14" },
    { "name": "placeholder_scan",     "ok": false, "detail": "findings=3" },
    { "name": "layout_repetition",    "ok": false, "detail": "max_run=4, allowed=2" },
    { "name": "powerpoint_render",    "ok": true,  "detail": "render ok" }
  ],
  "metrics": {
    "slide_count": 14,
    "layout_sequence": ["slideLayout2", "slideLayout2", ...],
    "max_layout_run": 4,
    "placeholder_findings": 3
  },
  "findings": {
    "placeholder_examples": [
      { "slide": 3, "text": "Lorem ipsum dolor sit amet", "pattern": "..." },
      ...
    ],
    "style_plan_path": "...",
    "render": { ... },
    "render_error": null
  },
  "manual_visual_checklist": [ ... ]
}
```

What to act on:

- **`placeholder_scan` failed** → fix `findings.placeholder_examples`, then re-run.
- **`layout_repetition` failed** → break up the run by replacing one of the repeated slides with a different layout. Or change to a more permissive profile if it's intentional.
- **`powerpoint_render` failed** → see `findings.render_error`. Common: PowerPoint dialog blocking, file locked, missing fonts. Run `python scripts\office\powerpoint.py check-env` to diagnose.

---

## Visual QA prompt (use a sub-agent with fresh eyes)

After the render step, pass the PNGs to a fresh sub-agent. Do **not** review your own slides — you'll see what you intended, not what's there.

Prompt template:

```
You are reviewing a PowerPoint deck rendered as individual slide images.
Assume there are issues — find them. Don't be polite.

For each slide, look for:

LAYOUT
- Overlapping elements (text through shapes, lines through words)
- Text overflow or cut off at the edge of a text box or slide
- Decorative lines positioned for single-line text but the title wrapped to two
- Source citations or footers colliding with content above
- Elements too close together (< 0.3" gaps) or visibly different gaps slide-to-slide
- Insufficient margin from slide edges (< 0.5")
- Columns or repeated elements that are not aligned consistently
- Text boxes too narrow causing excessive wrapping

CONTRAST
- Body text contrast too low against background
- Icons or thin shapes invisible against background
- Light-on-light or dark-on-dark elements

CONTENT
- Leftover placeholder content ("Lorem ipsum", "TBD", "{{X}}", "<placeholder>")
- Inconsistent number formatting across similar slides
- Inconsistent capitalization in titles

VARIATION
- Same layout pattern repeated many times in a row
- Same opening verb on every title
- Same icon-in-circle on every slide header
- Same 2x2 card grid on every content slide

For each slide:
1. Brief description of what you see.
2. Issues found (bullet list, including minor ones).
3. Severity: blocker | high | medium | low.

Report ALL issues including minor ones.
Slides:
1. qa-out/render/slides/slide-01-...png  (Expected: Title)
2. qa-out/render/slides/slide-02-...png  (Expected: Agenda)
...
```

Adapt "Expected" lines to your deck so the sub-agent knows what each slide is supposed to be.

---

## The fix-and-verify loop

1. Run QA → read report → review PNGs (sub-agent).
2. List issues (if none, look again; you missed something).
3. Fix issues in the source (PptxGenJS script or template XML).
4. **Re-render only affected slides** to save time:
   ```powershell
   python scripts\office\powerpoint.py render --input deck.pptx --out-dir qa-out\render --png --slides 3,5-7
   ```
5. Re-inspect those slides.
6. Repeat until a full pass finds no new issues.

**Do not declare success until at least one fix-and-verify cycle has happened.**

---

## Variation check (specific to this skill)

After the visual pass, do a dedicated **monotony audit**:

1. Open `qa-out\thumbnails.jpg` (or run `python scripts\office\thumbnail.py deck.pptx`).
2. Squint. Do all slides look like the same shape?
3. Read all titles in sequence. Are they grammatically identical? (e.g. "Drive X", "Drive Y", "Drive Z")
4. Count layouts:
   ```powershell
   python -c "import json; r=json.load(open('qa-out/qa-report.json')); print(r['metrics']['layout_sequence'])"
   ```
5. If `max_layout_run` exceeds `style-plan.json`'s `max_repeat_layout_allowed`, fix it.

See [anti-monotony.md](anti-monotony.md) for the full criteria.

---

## Re-running with a different seed

If the variation feels wrong, change the seed and replan:

```powershell
python scripts\style\style_planner.py plan --profile balanced --slides 14 --seed 99 --out style-plan-v2.json
```

Then adjust the deck so its layout sequence matches the new plan (or close to it).

---

## What to do when PowerPoint won't render

| Error | Fix |
|-------|-----|
| `RPC_E_DISCONNECTED` / `CO_E_SERVER_EXEC_FAILURE` | Close all PowerPoint windows; retry. PowerPoint can deadlock if multiple COM connections compete. |
| `Class not registered` | Re-install pywin32: `pip install --force-reinstall pywin32` |
| Render hangs | Some templates trigger "Repair" dialogs. Open the file in PowerPoint manually once, accept any dialogs, save, then retry. |
| Fonts substituted | Install the missing font system-wide. Render will reflow text otherwise. |
| `Permission denied` writing PDF/PNG | Output folder is read-only or the file is open in another app. Close + retry. |

---

## Manual visual checklist (final pass)

Even if QA passes, eyeball the deck before delivery:

- [ ] First slide has impact (no centered tiny title on a blank background)
- [ ] Last slide isn't another title slide with "Thank you"
- [ ] No two consecutive slides have the exact same composition
- [ ] At least 30% of slides have a non-icon visual element (image, chart, shape)
- [ ] Titles vary in grammar (not all "Verb the noun")
- [ ] Footer/footnote text doesn't repeat trivia ("Internal use only" on every slide is fine; "Page X of Y" appearing twice differently is not)
