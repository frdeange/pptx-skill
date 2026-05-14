// recipes/families/tech-deep-dive/build.js
// Engineering technical deep-dive (architecture, sequence, perf numbers).
const path = require("path");
const fs = require("fs");
const { createPresentation, resolveThemePath, savePresentation } = require("../../lib/pptx_factory");

const titleMessage = require("../../layouts/title-message");
const twoColumn    = require("../../layouts/two-column");
const processFlow  = require("../../layouts/process-flow");
const chartFocus   = require("../../layouts/chart-focus");
const kpiRow       = require("../../layouts/kpi-row");
const comparison   = require("../../layouts/comparison");
const summary      = require("../../layouts/summary");

function parseArgs(argv) {
  const out = { theme: "microsoft-azure", out: "tech-deep-dive.pptx", data: null };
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

  twoColumn(pres, theme, {
    title: d.context.title || "Context",
    left:  { heading: "What we built",  bullets: d.context.what },
    right: { heading: "Why this matters", bullets: d.context.why },
  });

  await processFlow(pres, theme, {
    title: d.architecture.title || "Architecture",
    steps: d.architecture.steps,
  });

  chartFocus(pres, theme, {
    title: d.perf.title || "Performance",
    takeaway: d.perf.takeaway,
    chart: d.perf.chart,
  });

  await kpiRow(pres, theme, {
    title: d.numbers.title || "By the numbers",
    stats: d.numbers.stats,
  });

  comparison(pres, theme, {
    title: d.tradeoffs.title || "Trade-offs",
    left:  { heading: "What we gained",   bullets: d.tradeoffs.gained },
    right: { heading: "What we accepted", bullets: d.tradeoffs.accepted },
  });

  summary(pres, theme, {
    title: d.closing.title || "What's next",
    points: d.closing.points,
    cta: d.closing.cta,
  });

  await savePresentation(pres, args.out);
  console.log(`OK: wrote ${args.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
