// recipes/families/case-study/build.js
// Customer case study deck.
const path = require("path");
const fs = require("fs");
const { createPresentation, resolveThemePath, savePresentation } = require("../../lib/pptx_factory");

const titleMessage = require("../../layouts/title-message");
const splitHero    = require("../../layouts/split-hero");
const twoColumn    = require("../../layouts/two-column");
const processFlow  = require("../../layouts/process-flow");
const kpiRow       = require("../../layouts/kpi-row");
const imageQuote   = require("../../layouts/image-quote");
const summary      = require("../../layouts/summary");

function parseArgs(argv) {
  const out = { theme: "deloitte", out: "case-study.pptx", data: null };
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

  splitHero(pres, theme, {
    eyebrow: "The challenge",
    title: d.problem.title,
    body: d.problem.body,
    accentBlock: d.problem.stat || null,
  });

  twoColumn(pres, theme, {
    title: d.context.title || "Context",
    left:  { heading: "Where they started", bullets: d.context.before },
    right: { heading: "What was at stake",  bullets: d.context.stakes },
  });

  await processFlow(pres, theme, {
    title: d.approach.title || "Our approach",
    steps: d.approach.steps,
  });

  await kpiRow(pres, theme, {
    title: d.results.title || "Outcomes",
    stats: d.results.stats,
  });

  if (d.quote) imageQuote(pres, theme, d.quote);

  summary(pres, theme, {
    title: d.closing.title || "What unlocked the win",
    points: d.closing.points,
    cta: d.closing.cta,
  });

  await savePresentation(pres, args.out);
  console.log(`OK: wrote ${args.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
