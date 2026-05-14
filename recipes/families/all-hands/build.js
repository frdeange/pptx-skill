// recipes/families/all-hands/build.js
// Internal all-hands: warm, informal, team highlights + milestones.
const path = require("path");
const fs = require("fs");
const { createPresentation, resolveThemePath, savePresentation } = require("../../lib/pptx_factory");

const titleMessage = require("../../layouts/title-message");
const agenda       = require("../../layouts/agenda");
const kpiRow       = require("../../layouts/kpi-row");
const threeCards   = require("../../layouts/three-cards");
const timeline     = require("../../layouts/timeline");
const splitHero    = require("../../layouts/split-hero");
const summary      = require("../../layouts/summary");

function parseArgs(argv) {
  const out = { theme: "microsoft-collaboration", out: "all-hands.pptx", data: null };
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

  await agenda(pres, theme, { title: "What we'll cover", items: d.agenda });

  await kpiRow(pres, theme, { title: d.kpis.title || "By the numbers", stats: d.kpis.stats });

  await threeCards(pres, theme, { title: d.shoutouts.title || "Shout-outs", cards: d.shoutouts.cards });

  timeline(pres, theme, { title: d.milestones.title || "What shipped", phases: d.milestones.phases });

  splitHero(pres, theme, {
    eyebrow: "What's next",
    title: d.next.title,
    body: d.next.body,
    accentBlock: d.next.stat || null,
  });

  summary(pres, theme, {
    title: d.closing.title || "Asks of you",
    points: d.closing.points,
    cta: d.closing.cta,
  });

  await savePresentation(pres, args.out);
  console.log(`OK: wrote ${args.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
