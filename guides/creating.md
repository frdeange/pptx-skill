# Creating a Deck from Scratch (PptxGenJS)

Use this path when you have no reference template. For template-based work, see [editing.md](editing.md).

> 💡 **Fastest path: use a recipe family.** If your deck fits one of the eight built-in families (pitch, keynote, case study, roadmap, talk, all-hands, tech deep dive, finance), skip ahead and run one of these instead of writing PptxGenJS from scratch:
>
> ```powershell
> node ..\recipes\families\pitch-deck\build.js --theme microsoft-azure --out deck.pptx
> ```
>
> See [`recipes\README.md`](../recipes/README.md) and [`themes\README.md`](../themes/README.md) for the catalog. The rest of this guide explains the low-level API in case you need to author a new layout or family.

PptxGenJS is a Node.js library that writes `.pptx` directly. It's faster than python-pptx for slide creation and has better support for charts, shapes, and rich text.

---

## Setup

```powershell
npm install -g pptxgenjs react react-dom react-icons sharp
```

Or per project:

```powershell
npm install pptxgenjs react react-dom react-icons sharp
```

---

## Minimal example

```javascript
const pptxgen = require("pptxgenjs");

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";       // 10" x 5.625"
pres.author = "Your Team";
pres.title = "Q3 Strategy Update";

const slide = pres.addSlide();
slide.background = { color: "F8FAFC" };
slide.addText("Hello, deck", {
  x: 0.5, y: 0.5, w: 9, h: 0.8,
  fontSize: 40, bold: true, fontFace: "Georgia", color: "1E2761",
});

pres.writeFile({ fileName: "out.pptx" });
```

Run with `node build.js`.

---

## Layout dimensions

| Layout | Width (in) | Height (in) |
|--------|-----------|-------------|
| `LAYOUT_16x9` | 10 | 5.625 |
| `LAYOUT_16x10` | 10 | 6.25 |
| `LAYOUT_4x3` | 10 | 7.5 |
| `LAYOUT_WIDE` | 13.3 | 7.5 |

All x/y/w/h values are inches.

---

## Text

```javascript
// Single block
slide.addText("Headline", {
  x: 0.5, y: 0.5, w: 9, h: 0.8,
  fontSize: 36, bold: true, fontFace: "Georgia", color: "1E2761",
  align: "left", valign: "middle",
  margin: 0,  // remove text-box internal padding when aligning with shapes
});

// Rich text runs (bold + italic mix)
slide.addText([
  { text: "We grew ", options: { fontSize: 18 } },
  { text: "37%", options: { fontSize: 22, bold: true, color: "0F766E" } },
  { text: " year over year.", options: { fontSize: 18 } },
], { x: 0.5, y: 2, w: 9, h: 0.8 });

// Multi-line — every line except the last needs breakLine: true
slide.addText([
  { text: "Line one", options: { breakLine: true } },
  { text: "Line two", options: { breakLine: true } },
  { text: "Line three" },
], { x: 0.5, y: 3, w: 9, h: 1.5, fontSize: 16 });

// Character spacing — use charSpacing, NOT letterSpacing
slide.addText("SPACED CAPS", { x: 0.5, y: 4.5, w: 9, h: 0.5, charSpacing: 8 });
```

---

## Bullets

```javascript
// ✅ correct
slide.addText([
  { text: "First point",  options: { bullet: true, breakLine: true } },
  { text: "Second point", options: { bullet: true, breakLine: true } },
  { text: "Third point",  options: { bullet: true } },
], { x: 0.5, y: 1, w: 9, h: 3, fontSize: 16 });

// Numbered
{ text: "Step one", options: { bullet: { type: "number" }, breakLine: true } }

// Sub-items
{ text: "Sub-item", options: { bullet: true, indentLevel: 1 } }

// ❌ wrong — never use Unicode bullets in the string
slide.addText("• First point", { ... });  // creates double bullets
```

---

## Shapes

```javascript
// Rectangle with fill + border
slide.addShape(pres.shapes.RECTANGLE, {
  x: 0.5, y: 1, w: 4, h: 2.5,
  fill: { color: "1E2761" },
  line: { color: "1E2761", width: 0 },
});

// Rounded rectangle
slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
  x: 5, y: 1, w: 4, h: 2.5,
  fill: { color: "FFFFFF" },
  line: { color: "CBD5E1", width: 1 },
  rectRadius: 0.1,
});

// Line (use w for length, h: 0 for horizontal)
slide.addShape(pres.shapes.LINE, {
  x: 0.5, y: 4, w: 9, h: 0,
  line: { color: "1E2761", width: 2 },
});

// Oval / circle
slide.addShape(pres.shapes.OVAL, {
  x: 4.5, y: 1.5, w: 1, h: 1,
  fill: { color: "F96167" },
});

// Soft shadow (use opacity, NOT 8-char hex)
slide.addShape(pres.shapes.RECTANGLE, {
  x: 0.5, y: 1, w: 4, h: 2.5,
  fill: { color: "FFFFFF" },
  shadow: { type: "outer", color: "000000", opacity: 0.15, blur: 6, offset: 2, angle: 135 },
});
```

### Shadow option reference

| Option | Type | Notes |
|--------|------|-------|
| `type` | string | `"outer"` or `"inner"` |
| `color` | 6-char hex (no `#`) | Never use 8-char hex |
| `blur` | number 0–100 | pt |
| `offset` | number ≥ 0 | pt; negative values corrupt file |
| `angle` | number 0–359 | 135 = bottom-right; 270 = upward |
| `opacity` | number 0–1 | Use this for transparency |

### Reuse pitfall

PptxGenJS **mutates** option objects in place (converts pt→EMU). Never reuse the same object across calls. Use a factory:

```javascript
const makeShadow = () => ({
  type: "outer", color: "000000", opacity: 0.15, blur: 6, offset: 2, angle: 135,
});

slide.addShape(pres.shapes.RECTANGLE, { ..., shadow: makeShadow() });
slide.addShape(pres.shapes.RECTANGLE, { ..., shadow: makeShadow() });  // fresh
```

---

## Images

```javascript
// From file
slide.addImage({ path: "assets/hero.jpg", x: 5, y: 0.5, w: 4.5, h: 3 });

// From URL
slide.addImage({ path: "https://example.com/photo.jpg", x: 5, y: 0.5, w: 4.5, h: 3 });

// From base64
slide.addImage({ data: "image/png;base64,iVBOR...", x: 0.5, y: 0.5, w: 1, h: 1 });

// Sizing modes
{ sizing: { type: "contain", w: 4, h: 3 } }  // fit inside, preserve ratio
{ sizing: { type: "cover",   w: 4, h: 3 } }  // fill area, may crop
{ sizing: { type: "crop", x: 0.5, y: 0.5, w: 2, h: 2 } }

// Circular crop, rotation, alt text
slide.addImage({
  path: "headshot.jpg",
  x: 0.5, y: 0.5, w: 1.4, h: 1.4,
  rounding: true, altText: "CEO portrait",
});
```

### Preserve aspect ratio

```javascript
const origW = 1978, origH = 923, maxH = 3.0;
const w = maxH * (origW / origH);
const x = (10 - w) / 2;  // center on 10" slide
slide.addImage({ path: "wide.png", x, y: 1, w, h: maxH });
```

---

## Icons (vector → PNG via react-icons + sharp)

PowerPoint renders SVG correctly in modern Microsoft 365, but PNG is universal. Generate icons at 256+ px so they stay crisp.

```javascript
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const { FaCheckCircle, FaChartLine, FaShieldAlt } = require("react-icons/fa");

async function iconPng(Icon, color = "#1E2761", size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(
    React.createElement(Icon, { color, size: String(size) })
  );
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

// usage
const data = await iconPng(FaCheckCircle, "#0F766E", 256);
slide.addImage({ data, x: 0.5, y: 0.5, w: 0.5, h: 0.5 });
```

Icon libraries inside `react-icons`:
- `react-icons/fa` — Font Awesome
- `react-icons/md` — Material Design
- `react-icons/hi` — Heroicons
- `react-icons/bi` — Bootstrap Icons

---

## Tables

```javascript
slide.addTable(
  [
    ["Metric", "Q2", "Q3", "Δ"],
    ["Revenue", "$1.2M", "$1.6M", "+33%"],
    ["Users", "12k", "18k", "+50%"],
  ],
  {
    x: 0.5, y: 1, w: 9,
    colW: [3, 2, 2, 2],
    border: { type: "solid", pt: 0.5, color: "CBD5E1" },
    fontSize: 14,
    fontFace: "Calibri",
  }
);
```

For merged cells, use `{ text: "...", options: { colspan: 2 } }` instead of a raw string.

---

## Charts

```javascript
// Bar chart (cleaner defaults)
slide.addChart(pres.charts.BAR, [
  { name: "Revenue", labels: ["Q1", "Q2", "Q3", "Q4"], values: [42, 58, 71, 84] },
], {
  x: 0.5, y: 1, w: 9, h: 3.5,
  barDir: "col",
  chartColors: ["0D9488"],
  chartArea:   { fill: { color: "FFFFFF" }, roundedCorners: true },
  catAxisLabelColor: "64748B",
  valAxisLabelColor: "64748B",
  valGridLine: { color: "E2E8F0", size: 0.5 },
  catGridLine: { style: "none" },
  showValue: true,
  dataLabelPosition: "outEnd",
  dataLabelColor: "1E293B",
  showLegend: false,
});

// Line chart
slide.addChart(pres.charts.LINE, [
  { name: "ARR", labels: ["Jan","Feb","Mar","Apr","May","Jun"], values: [12,18,21,28,34,42] },
], { x: 0.5, y: 1, w: 9, h: 3.5, lineSize: 3, lineSmooth: true });

// Pie chart
slide.addChart(pres.charts.PIE, [
  { name: "Mix", labels: ["EU","US","APAC"], values: [42,38,20] },
], { x: 3, y: 0.5, w: 4, h: 4, showPercent: true, chartColors: ["1E2761","CADCFC","F96167"] });
```

Chart types: `BAR`, `LINE`, `PIE`, `DOUGHNUT`, `SCATTER`, `BUBBLE`, `RADAR`.

---

## Slide masters

Define a master once, then use it across slides:

```javascript
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: "F8FAFC" },
  objects: [
    { rect: { x: 0, y: 0, w: 10, h: 0.4, fill: { color: "1E2761" } } },
    { text: { text: "Q3 Strategy",
              options: { x: 0.5, y: 5.25, w: 9, h: 0.3, fontSize: 10, color: "94A3B8" } } },
  ],
});

const s = pres.addSlide({ masterName: "CONTENT" });
```

---

## Layout recipes (anti-monotony)

Each recipe matches a layout id from [design.md](design.md). Pick layouts based on your style plan (`style-plan.json` → `decisions.layout_sequence`).

### `title-message`

```javascript
const s = pres.addSlide();
s.background = { color: "1E2761" };
s.addText("Q3 Strategy", {
  x: 0.5, y: 2, w: 9, h: 1,
  fontSize: 60, bold: true, color: "FFFFFF", fontFace: "Georgia",
});
s.addText("How we'll grow ARR 40% in 90 days", {
  x: 0.5, y: 3, w: 9, h: 0.6,
  fontSize: 20, color: "CADCFC", fontFace: "Calibri",
});
```

### `kpi-row`

```javascript
const kpis = [
  { value: "$1.6M", label: "ARR" },
  { value: "+50%",  label: "Users" },
  { value: "92%",   label: "Retention" },
  { value: "18",    label: "Markets" },
];
const s = pres.addSlide();
s.addText("Q3 by the numbers", { x: 0.5, y: 0.4, w: 9, h: 0.6, fontSize: 28, bold: true });
kpis.forEach((k, i) => {
  const x = 0.5 + i * 2.35;
  s.addText(k.value, { x, y: 1.6, w: 2.1, h: 1.2, fontSize: 56, bold: true, color: "0F766E", align: "left" });
  s.addText(k.label, { x, y: 2.9, w: 2.1, h: 0.4, fontSize: 14, color: "64748B", align: "left" });
});
```

### `three-cards`

```javascript
const items = [
  { t: "Product",   d: "Two new launches in Q4." },
  { t: "Market",    d: "Enter LATAM and DACH." },
  { t: "Operations",d: "Cut cycle time by 25%." },
];
const s = pres.addSlide();
s.addText("Our three bets", { x: 0.5, y: 0.4, w: 9, h: 0.6, fontSize: 28, bold: true });
items.forEach((it, i) => {
  const x = 0.5 + i * 3.05;
  s.addShape(pres.shapes.RECTANGLE, { x, y: 1.4, w: 2.85, h: 2.8, fill: { color: "FFFFFF" }, line: { color: "E2E8F0", width: 1 } });
  s.addText(it.t, { x: x + 0.2, y: 1.6, w: 2.5, h: 0.5, fontSize: 18, bold: true });
  s.addText(it.d, { x: x + 0.2, y: 2.2, w: 2.5, h: 1.8, fontSize: 14, color: "475569" });
});
```

### `stat-callout`

```javascript
const s = pres.addSlide();
s.addText("37%", { x: 0.5, y: 0.8, w: 9, h: 3,
  fontSize: 220, bold: true, color: "F96167", fontFace: "Impact", align: "left" });
s.addText("Year-over-year revenue growth, driven by enterprise.", {
  x: 0.5, y: 4.2, w: 9, h: 0.8, fontSize: 20, color: "1E293B" });
```

---

## Common pitfalls

| Pitfall | Fix |
|---------|-----|
| `color: "#FF0000"` | Drop the `#`: `"FF0000"` |
| `shadow.color: "00000020"` | Use `opacity: 0.12` instead |
| Same options object across `addShape` calls | Use a factory function |
| `letterSpacing` | Use `charSpacing` |
| Reusing the same `pptxgen()` for multiple decks | Create a fresh instance each time |
| `lineSpacing` with bullets | Use `paraSpaceAfter` instead |
| `ROUNDED_RECTANGLE` + rectangular accent bar | Use `RECTANGLE` for both |
