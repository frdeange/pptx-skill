# Recipes

This folder contains **layouts** (single-slide building blocks) and **families** (multi-slide deck templates) that consume a theme JSON from `..\themes\`.

## How to use a layout

```js
const pptxgen = require("pptxgenjs");
const { createPresentation, resolveThemePath, savePresentation } =
  require("./lib/pptx_factory");

const titleMessage = require("./layouts/title-message");
const threeCards   = require("./layouts/three-cards");

(async () => {
  const { pres, theme } = createPresentation({
    themePath: resolveThemePath("microsoft-azure"),
    title:   "Quarterly Update",
    author:  "Your Team",
    company: "Microsoft",
  });

  titleMessage(pres, theme, {
    eyebrow: "Q4 FY25",
    title:   "Solving the AI scale gap",
    subtitle:"How we cut inference cost 38% while improving latency",
  });

  threeCards(pres, theme, {
    title: "Three pillars",
    cards: [
      { title: "Scale",   body: "Provision the next tier of compute by Q1." },
      { title: "Trust",   body: "Compliance posture across 47 regulated workloads." },
      { title: "Cost",    body: "Reserved capacity strategy + commitments." },
    ],
  });

  await savePresentation(pres, "out.pptx");
})();
```

## Layout API contract

Each `recipes/layouts/*.js` exports a function:

```js
module.exports = function build(pres, theme, content) { ... }
```

- **`pres`** — a `pptxgenjs` presentation that was created via `createPresentation()`.
- **`theme`** — the loaded theme JSON (already validated).
- **`content`** — a plain object whose shape is defined per-layout (documented at the top of each file).

The layout returns the `slide` object (so callers can attach extra shapes if needed).

## Available layouts

| File | Purpose |
|------|---------|
| `title-message.js` | Cover / section title with optional eyebrow + subtitle |
| `agenda.js` | Numbered list of topics with optional time column |
| `two-column.js` | Heading + two-column body |
| `three-cards.js` | Three equally-weighted cards |
| `kpi-row.js` | 3–5 large stats with caption labels |
| `timeline.js` | Horizontal phased timeline |
| `comparison.js` | "Before / After" or "Us / Them" side-by-side |
| `image-quote.js` | Large quote with attribution |
| `chart-focus.js` | Single chart with takeaway message |
| `process-flow.js` | Arrow-connected steps |
| `stat-callout.js` | One huge statistic dominating the slide |
| `split-hero.js` | 60/40 split: hero text + supporting visual block |
| `summary.js` | Closing / next-steps slide |

## Available families

| Family | Use case |
|--------|----------|
| `pitch-deck/` | 10-slide startup / project pitch |
| `product-keynote/` | Product launch (premium-keynote.json default) |
| `case-study/` | Customer case study (problem / approach / results) |
| `roadmap/` | Quarter-by-quarter roadmap |
| `conference-talk/` | Minimal big-text talk |
| `all-hands/` | Internal all-hands update |
| `tech-deep-dive/` | Architecture / technical |
| `finance/` | Financial review (waterfall, comp table, sensitivity) |

Run any family with:

```sh
node recipes/families/<family>/build.js --theme microsoft-azure --out out.pptx
```

Each family ships with a small `data.json` sample so the build works end-to-end without an LLM in the loop.
