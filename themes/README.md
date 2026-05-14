# Themes

Each `.json` file in this folder is a **design-token contract** that any layout recipe and family builder can consume to produce a coherent deck.

## Available themes

| File | Best for |
|------|----------|
| `microsoft-azure.json` | Azure pitches, customer briefings, technical sales |
| `microsoft-fabric.json` | Data platform pitches, conference talks |
| `microsoft-collaboration.json` | Copilot/AI pitches, internal innovation |
| `mckinsey.json` | Strategy decks, board readouts |
| `deloitte.json` | Advisory, transformation, audit |
| `ir-classic.json` | Investor relations, annual reports |
| `premium-keynote.json` | Product launches, keynote-style |
| `modern-saas.json` | SaaS pitches, developer tools |

## Schema (v1.0)

```jsonc
{
  "schema_version": "1.0",
  "id": "string id, used in code",
  "name": "Human name",
  "source": "Origin / inspiration note",
  "best_for": ["use-case", ...],
  "layout": "LAYOUT_WIDE | LAYOUT_16x9 | LAYOUT_4x3",
  "slide_size": { "w": 13.333, "h": 7.5 },
  "colors": {
    "background": "FFFFFF",
    "foreground": "000000",
    "primary":   "...",
    "secondary": "...",
    "accent":    "...",
    "support":   "...",
    "muted":     "...",
    "subtle_text": "...",
    "scheme": { "dk1":..., "lt1":..., "dk2":..., "lt2":..., "accent1"-"accent6": ... }
  },
  "fonts": {
    "heading": "Segoe UI Semibold",
    "body":    "Segoe UI",
    "display": "...",
    "mono":    "..."
  },
  "type_scale": {
    "display_pt": 64, "title_pt": 40, "section_pt": 24,
    "body_pt": 16,    "caption_pt": 11, "stat_pt": 84
  },
  "spacing": {
    "margin_in": 0.5, "gap_in": 0.35,
    "card_radius_in": 0.06, "block_y_in": 1.4
  },
  "motif": "fluent-cards | gradient-orb | bold-callout | soft-cards | kpi-band | side-label | clean-divider",
  "motif_options": { ... motif-specific keys ... },
  "modes": { "dark": false }
}
```

## How layouts consume themes

Layouts in `recipes\layouts\*.js` accept `(pres, theme, content)` and read tokens from `theme.colors.*`, `theme.type_scale.*`, etc. via the helpers in `recipes\lib\style_apply.js`.

This means: **the same recipe rendered with different themes produces visually distinct decks** without changing the content.

## Microsoft themes provenance

The three `microsoft-*` themes were derived by reading the `ppt/theme/theme1.xml` of publicly accessible Microsoft Foundry / Fabric / Agent Framework decks. Only the **design tokens** (colors, fonts, spacing) were extracted — no proprietary imagery, slide content, or layout XML was copied.

The source `.pptx` files used for derivation are **not** redistributed in this repository (large + copyrighted). If you want to derive new themes from your own decks, drop them in `references\` (gitignored) and follow the procedure in [`references/README.md`](../references/README.md).
