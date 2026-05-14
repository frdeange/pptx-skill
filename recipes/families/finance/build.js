// recipes/families/finance/build.js
// Financial review: waterfall, comp table, sensitivity, KPI row, summary.
// Inspired by MCP finance servers but built locally on pptxgenjs + custom drawing.
const path = require("path");
const fs = require("fs");
const { createPresentation, resolveThemePath, savePresentation } = require("../../lib/pptx_factory");

const titleMessage = require("../../layouts/title-message");
const kpiRow       = require("../../layouts/kpi-row");
const chartFocus   = require("../../layouts/chart-focus");
const summary      = require("../../layouts/summary");
const S = require("../../lib/style_apply");

function parseArgs(argv) {
  const out = { theme: "ir-classic", out: "finance.pptx", data: null };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--theme") out.theme = argv[++i];
    else if (a === "--out") out.out = argv[++i];
    else if (a === "--data") out.data = argv[++i];
  }
  return out;
}

function loadData(p) {
  if (!p) return require("./data.json");
  return JSON.parse(fs.readFileSync(path.isAbsolute(p) ? p : path.resolve(process.cwd(), p), "utf-8"));
}

// ---- Custom finance slides --------------------------------------------------

function waterfallSlide(pres, theme, content) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  S.applyTitle(slide, content.title || "Revenue bridge", theme);
  S.addTitleAccentLine(slide, pres, theme, 1.4);

  const m = theme.spacing.margin_in;
  const items = content.items || []; // [{label, value, kind: "start"|"add"|"sub"|"end"}]
  if (!items.length) return slide;

  const y = 2.2;
  const h = theme.slide_size.h - y - m - 0.8;
  const totalW = theme.slide_size.w - m * 2;
  const barW = (totalW / items.length) * 0.6;
  const gap  = (totalW / items.length) - barW;

  // Compute running total and max for scaling
  let running = 0;
  const runningVals = items.map((it) => {
    if (it.kind === "start" || it.kind === "end") {
      running = it.value;
    } else if (it.kind === "add") {
      running += it.value;
    } else if (it.kind === "sub") {
      running -= Math.abs(it.value);
    }
    return running;
  });
  const max = Math.max(...runningVals, ...items.map((it) => Math.abs(it.value)));
  const scale = (h - 0.8) / max;

  let prev = 0;
  items.forEach((it, i) => {
    const x = m + i * (barW + gap) + gap / 2;
    let barH, top, color;
    if (it.kind === "start" || it.kind === "end") {
      barH = it.value * scale;
      top  = y + h - barH;
      color = theme.colors.primary;
      prev = it.value;
    } else if (it.kind === "add") {
      barH = it.value * scale;
      top  = y + h - (prev + it.value) * scale;
      color = theme.colors.support || theme.colors.accent;
      prev += it.value;
    } else if (it.kind === "sub") {
      const v = Math.abs(it.value);
      barH = v * scale;
      top  = y + h - prev * scale;
      color = theme.colors.accent;
      prev -= v;
    }

    slide.addShape(pres.shapes.RECTANGLE, {
      x, y: top, w: barW, h: barH,
      fill: { color }, line: { color, width: 0 },
    });

    // value label above bar
    slide.addText(it.value >= 0 ? `+${it.value}` : `${it.value}`, {
      x: x - 0.1, y: top - 0.4, w: barW + 0.2, h: 0.35,
      fontSize: theme.type_scale.caption_pt + 1,
      bold: true,
      fontFace: theme.fonts.body,
      color: theme.colors.foreground,
      align: "center", margin: 0,
    });

    // category label below bar
    slide.addText(it.label || "", {
      x: x - 0.1, y: y + h + 0.05, w: barW + 0.2, h: 0.6,
      fontSize: theme.type_scale.caption_pt,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "center", margin: 0,
    });
  });

  return slide;
}

function compTableSlide(pres, theme, content) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  S.applyTitle(slide, content.title || "Public comps", theme);
  S.addTitleAccentLine(slide, pres, theme, 1.4);

  const m = theme.spacing.margin_in;
  const cols = content.columns || ["Company", "Revenue", "Growth", "GM", "EV/Rev"];
  const rows = content.rows || [];
  const y = 2.0;
  const h = theme.slide_size.h - y - m;
  const w = theme.slide_size.w - m * 2;

  const tableRows = [
    cols.map((c) => ({
      text: c,
      options: {
        bold: true,
        color: theme.colors.background,
        fill: { color: theme.colors.primary },
        align: "left",
        fontFace: theme.fonts.heading,
        fontSize: theme.type_scale.body_pt,
      },
    })),
    ...rows.map((r, ri) =>
      r.map((cell, ci) => ({
        text: String(cell),
        options: {
          color: theme.colors.foreground,
          fill: { color: ri % 2 ? (theme.colors.muted || "F5F5F5") : theme.colors.background },
          align: ci === 0 ? "left" : "right",
          fontFace: theme.fonts.body,
          fontSize: theme.type_scale.body_pt,
        },
      }))
    ),
  ];

  slide.addTable(tableRows, {
    x: m, y, w, h,
    border: { type: "solid", color: theme.colors.muted || "E5E5E5", pt: 0.5 },
    rowH: Math.min(0.5, h / Math.max(tableRows.length, 1)),
  });

  return slide;
}

function sensitivitySlide(pres, theme, content) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  S.applyTitle(slide, content.title || "Sensitivity (NPV)", theme);
  S.addTitleAccentLine(slide, pres, theme, 1.4);

  const m = theme.spacing.margin_in;
  const grid = content.grid; // { rowAxis: { label, values }, colAxis: { label, values }, cells: [][] }
  if (!grid) return slide;

  const y = 2.2;
  const w = theme.slide_size.w - m * 2;
  const h = theme.slide_size.h - y - m;
  const cols = grid.colAxis.values.length;
  const rows = grid.rowAxis.values.length;
  const cellW = w / (cols + 1);
  const cellH = h / (rows + 1);

  // Find min/max in cells for heatmap shading
  const flat = grid.cells.flat();
  const min = Math.min(...flat);
  const max = Math.max(...flat);

  // Helper: blend the theme primary toward background by t in [0,1] => "darker = higher value"
  function shade(t) {
    return blend(theme.colors.background, theme.colors.primary, t);
  }
  function blend(hexA, hexB, t) {
    const a = hex(hexA), b = hex(hexB);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return [r, g, bl].map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  function hex(h) {
    h = h.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  // Column headers
  grid.colAxis.values.forEach((v, ci) => {
    slide.addText(String(v), {
      x: m + (ci + 1) * cellW, y, w: cellW, h: cellH,
      fontSize: theme.type_scale.caption_pt + 1,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.primary,
      align: "center", valign: "middle", margin: 0,
    });
  });
  // Row headers
  grid.rowAxis.values.forEach((v, ri) => {
    slide.addText(String(v), {
      x: m, y: y + (ri + 1) * cellH, w: cellW, h: cellH,
      fontSize: theme.type_scale.caption_pt + 1,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.primary,
      align: "center", valign: "middle", margin: 0,
    });
  });
  // Cells
  grid.cells.forEach((row, ri) => {
    row.forEach((val, ci) => {
      const t = max === min ? 0.5 : (val - min) / (max - min);
      const fill = shade(0.15 + t * 0.75);
      slide.addShape(pres.shapes.RECTANGLE, {
        x: m + (ci + 1) * cellW + 0.02,
        y: y + (ri + 1) * cellH + 0.02,
        w: cellW - 0.04, h: cellH - 0.04,
        fill: { color: fill },
        line: { color: fill, width: 0 },
      });
      slide.addText(String(val), {
        x: m + (ci + 1) * cellW,
        y: y + (ri + 1) * cellH,
        w: cellW, h: cellH,
        fontSize: theme.type_scale.body_pt,
        bold: true,
        fontFace: theme.fonts.body,
        color: t > 0.5 ? theme.colors.background : theme.colors.foreground,
        align: "center", valign: "middle", margin: 0,
      });
    });
  });

  // Axis labels
  slide.addText(grid.colAxis.label, {
    x: m, y: y - 0.5, w: w, h: 0.4,
    fontSize: theme.type_scale.caption_pt + 1,
    italic: true,
    fontFace: theme.fonts.body,
    color: theme.colors.subtle_text || theme.colors.foreground,
    align: "right", margin: 0,
  });

  return slide;
}

// ---- Main -------------------------------------------------------------------

async function main() {
  const args = parseArgs(process.argv);
  const d = loadData(args.data);
  const { pres, theme } = createPresentation({
    themePath: resolveThemePath(args.theme),
    title: d.meta && d.meta.title,
    author: d.meta && d.meta.author,
    company: d.meta && d.meta.company,
  });

  titleMessage(pres, theme, {
    eyebrow: d.meta && d.meta.eyebrow,
    title: d.cover.title,
    subtitle: d.cover.subtitle,
  });

  await kpiRow(pres, theme, {
    title: d.headline.title || "Headline numbers",
    stats: d.headline.stats,
  });

  waterfallSlide(pres, theme, d.bridge);

  chartFocus(pres, theme, {
    title: d.trend.title || "Trend",
    takeaway: d.trend.takeaway,
    chart: d.trend.chart,
  });

  compTableSlide(pres, theme, d.comps);

  sensitivitySlide(pres, theme, d.sensitivity);

  summary(pres, theme, {
    title: d.closing.title || "Takeaways",
    points: d.closing.points,
    cta: d.closing.cta,
  });

  await savePresentation(pres, args.out);
  console.log(`OK: wrote ${args.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
