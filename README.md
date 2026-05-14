# pptx-skill

A [GitHub Copilot CLI](https://docs.github.com/copilot/concepts/agents/about-copilot-cli) skill (Copilot skill id: `pptx-rich`) that produces **professional PowerPoint decks with controlled variation** — no "AI-clone deck" smell. Patterns are available (and recommended for corporate decks), but they're applied **with intention**, not as the default for everything.

Uses **Microsoft PowerPoint** (Windows COM) for rendering and QA. No LibreOffice / OpenOffice required.

> **Platform support.** Full functionality (build + render + QA) needs **Windows + PowerPoint**. On macOS / Linux you can still use the **build** scripts (PptxGenJS is cross-platform) to generate `.pptx` files; rendering and visual QA will not run.

---

## What's in here

```
SKILL.md                           Skill entry point + design principles
guides\
  creating.md                      Build from scratch with PptxGenJS
  editing.md                       Template-based workflow (unpack/edit/pack)
  design.md                        Palettes, fonts, layouts, motifs
  anti-monotony.md                 Profiles + variation rules + AI-smell tells
  qa.md                            Content + visual QA workflow (PowerPoint COM)
  powerpoint-com.md                Technical reference for the renderer
references\                        (gitignored) Drop your own .pptx files here to derive themes

themes\
  microsoft-azure.json             Foundry / Azure 2023
  microsoft-fabric.json            FabCon 2026 (navy + gold)
  microsoft-collaboration.json     Copilot / Agent Framework
  mckinsey.json                    Consulting Navy
  deloitte.json                    Advisory Green
  ir-classic.json                  Investor Relations (cream + navy + gold)
  premium-keynote.json             Dark, oversized type (launch / keynote)
  modern-saas.json                 Light, vibrant accent (SaaS / developer)
  README.md

recipes\
  README.md
  lib\
    style_apply.js                 Theme -> PptxGenJS helpers (titles, stats, cards, motifs)
    pptx_factory.js                createPresentation({themePath,...}) boilerplate
  layouts\                         (13 single-slide layouts)
    title-message.js  agenda.js   two-column.js   three-cards.js
    kpi-row.js        timeline.js  comparison.js  image-quote.js
    chart-focus.js    process-flow.js  stat-callout.js  split-hero.js
    summary.js
  families\                        (8 multi-slide deck builders)
    pitch-deck\        product-keynote\   case-study\       roadmap\
    conference-talk\   all-hands\         tech-deep-dive\   finance\

scripts\
  office\
    powerpoint.py                  Preflight + render (PPTX -> PDF/PNG) via COM
    thumbnail.py                   Thumbnail grid (PNG) for template analysis
    unpack.py                      Extract a .pptx for editing
    pack.py                        Repack an unpacked folder to .pptx
    add_slide.py                   Duplicate slide / instantiate from layout
    clean.py                       Remove orphan slides/media/rels
  style\
    style_profiles.json            Conservative / balanced / creative presets
    style_planner.py               Deterministic style planning (CLI)
    palettes.json                  Extended palette catalog
    motifs.json                    Motif catalog with do/don't
  qa\
    run_qa.py                      Content + render QA, emits qa-report.json
  validate\
    validate_layout.py             Pre-render overflow/overlap validator
```

---

## Installation

### Prerequisites

- **Windows 10 / 11** (full functionality)
- **Microsoft PowerPoint desktop** (any modern version: 2016+, 2019, 2021, 365)
- **Python 3.10+**
- **Node.js 18+**

### Scripted install (recommended)

```powershell
git clone https://github.com/frdeange/pptx-skill.git
cd pptx-skill
.\install.ps1
```

The script will:

1. Install Python packages (`pywin32`, `markitdown[pptx]`, `Pillow`, `defusedxml`)
2. Install npm packages (`pptxgenjs`)
3. Create a directory junction at `%USERPROFILE%\.copilot\skills\pptx-rich` → repo path
4. Verify the PowerPoint COM bridge

Then, in Copilot CLI:

```
/skills reload
/skills info pptx-rich
```

### Manual install

```powershell
# 1. Dependencies
pip install pywin32 "markitdown[pptx]" Pillow defusedxml
npm install

# 2. Link the skill into Copilot CLI's skill folder
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.copilot\skills" | Out-Null
cmd /c mklink /J "$env:USERPROFILE\.copilot\skills\pptx-rich" "$PWD"

# 3. Verify
python scripts\office\powerpoint.py check-env
```

> The install uses a **directory junction** — no administrator rights and no Developer Mode required. Because the junction points to your local clone, any edit you make to the repo is reflected in the skill instantly.

### Uninstall

```powershell
Remove-Item "$env:USERPROFILE\.copilot\skills\pptx-rich" -Force
```

(This removes only the junction, not the cloned repo.)

---

## Quick start

```powershell
# 1. Verify environment
python scripts\office\powerpoint.py check-env

# 2a. ONE-SHOT: build a real deck from a family + theme
npm install pptxgenjs
node recipes\families\pitch-deck\build.js --theme microsoft-azure --out deck.pptx

# 2b. OR plan a style for from-scratch authoring
python scripts\style\style_planner.py plan `
  --profile balanced --slides 12 --seed 42 --out style-plan.json

# 3. Validate layout before rendering
python scripts\validate\validate_layout.py --input deck.pptx

# 4. Run QA with PowerPoint-based rendering
python scripts\qa\run_qa.py --input deck.pptx --out-dir qa-out `
  --profile balanced --seed 42 --render

# 5. Inspect:
#    qa-out\qa-report.json
#    qa-out\render\deck.pdf
#    qa-out\render\slides\slide-*.png
```

### Available families

| Family | Default theme | What it builds |
|--------|---------------|----------------|
| `pitch-deck` | `microsoft-azure` | 10-slide startup / project pitch |
| `product-keynote` | `premium-keynote` | Dark, oversized-type keynote |
| `case-study` | `deloitte` | Customer case study (problem/approach/results) |
| `roadmap` | `microsoft-fabric` | Quarterly roadmap (timeline-heavy) |
| `conference-talk` | `premium-keynote` | Minimal big-text talk |
| `all-hands` | `microsoft-collaboration` | Internal monthly update |
| `tech-deep-dive` | `microsoft-azure` | Architecture / engineering deep dive |
| `finance` | `ir-classic` | KPI + waterfall + comp table + sensitivity |

Every family accepts `--theme <id>` to swap design completely without changing content.

---

## Where to read next

- New to the skill → `SKILL.md`
- Themes catalog → `themes\README.md`
- Recipes (layouts + families) → `recipes\README.md`
- Avoiding the "AI deck look" → `guides\anti-monotony.md`
- Designing visuals → `guides\design.md`
- Code recipes (PptxGenJS) → `guides\creating.md`
- Working from a template → `guides\editing.md`
- QA loop → `guides\qa.md`
- COM technical detail → `guides\powerpoint-com.md`

---

## Acknowledgements

Inspired by Anthropic's [`pptx` skill](https://github.com/anthropics/skills/tree/main/skills/pptx). This implementation:

- Replaces LibreOffice / OpenOffice with **Microsoft PowerPoint COM** — no extra rendering tools needed if you already have PowerPoint.
- Adds **anti-monotony** mechanics (profiles, motifs, layout-variation rules) to defeat the "AI-clone deck" look.
- Ships a catalog of **8 themes** and **8 family recipes** for one-command deck generation.

The `microsoft-*` themes were derived by reading publicly visible design tokens (colors, fonts, spacing) from publicly accessible Microsoft event decks. No proprietary imagery, slide content, or layout XML was copied. The source `.pptx` files used for derivation are **not** included in this repository — see [`references/README.md`](references/README.md) if you want to derive your own themes.

---

## License

[MIT](LICENSE) © 2026 frdeange.
