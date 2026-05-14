// recipes/families/pitch-deck/build.js
// 10-slide startup / project pitch.
// usage: node recipes/families/pitch-deck/build.js --theme microsoft-azure --out out.pptx [--data data.json]

const path = require("path");
const fs = require("fs");
const { createPresentation, resolveThemePath, savePresentation } = require("../../lib/pptx_factory");

const titleMessage = require("../../layouts/title-message");
const twoColumn    = require("../../layouts/two-column");
const threeCards   = require("../../layouts/three-cards");
const kpiRow       = require("../../layouts/kpi-row");
const timeline     = require("../../layouts/timeline");
const statCallout  = require("../../layouts/stat-callout");
const splitHero    = require("../../layouts/split-hero");
const summary      = require("../../layouts/summary");

function parseArgs(argv) {
  const out = { theme: "microsoft-azure", out: "pitch-deck.pptx", data: null };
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
  const abs = path.isAbsolute(p) ? p : path.resolve(process.cwd(), p);
  return JSON.parse(fs.readFileSync(abs, "utf-8"));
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

  // 1. Cover
  titleMessage(pres, theme, {
    eyebrow: d.meta && d.meta.eyebrow,
    title: d.cover.title,
    subtitle: d.cover.subtitle,
    footnote: d.meta && d.meta.author,
  });

  // 2. Problem
  splitHero(pres, theme, {
    eyebrow: "The problem",
    title: d.problem.title,
    body: d.problem.body,
    accentBlock: d.problem.stat ? { value: d.problem.stat.value, label: d.problem.stat.label } : null,
  });

  // 3. Solution
  twoColumn(pres, theme, {
    title: d.solution.title || "Our solution",
    left:  { heading: "What it is",  bullets: d.solution.what },
    right: { heading: "Why it works", bullets: d.solution.why },
  });

  // 4. Market
  await statCallout(pres, theme, {
    value: d.market.value,
    label: d.market.label,
    sublabel: d.market.sublabel,
    source: d.market.source,
    icon: d.market.icon,
  });

  // 5. Product (three pillars)
  await threeCards(pres, theme, {
    title: d.product.title || "Product",
    cards: d.product.pillars,
  });

  // 6. Traction (KPIs)
  await kpiRow(pres, theme, {
    title: d.traction.title || "Traction",
    stats: d.traction.stats,
  });

  // 7. Business model
  twoColumn(pres, theme, {
    title: d.business.title || "Business model",
    left:  { heading: "How we earn",   bullets: d.business.earn },
    right: { heading: "Unit economics", bullets: d.business.economics },
  });

  // 8. Roadmap
  timeline(pres, theme, {
    title: d.roadmap.title || "Roadmap",
    phases: d.roadmap.phases,
  });

  // 9. Ask
  splitHero(pres, theme, {
    eyebrow: "The ask",
    title: d.ask.title,
    body: d.ask.body,
    accentBlock: d.ask.stat ? { value: d.ask.stat.value, label: d.ask.stat.label } : null,
  });

  // 10. Closing
  summary(pres, theme, {
    title: d.closing.title || "Why now",
    points: d.closing.points,
    cta: d.closing.cta,
  });

  await savePresentation(pres, args.out);
  console.log(`OK: wrote ${args.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
