// recipes/families/roadmap/build.js
// Quarterly roadmap (4 quarters), timeline-heavy.
const path = require("path");
const fs = require("fs");
const { createPresentation, resolveThemePath, savePresentation } = require("../../lib/pptx_factory");

const titleMessage = require("../../layouts/title-message");
const timeline     = require("../../layouts/timeline");
const threeCards   = require("../../layouts/three-cards");
const twoColumn    = require("../../layouts/two-column");
const summary      = require("../../layouts/summary");

function parseArgs(argv) {
  const out = { theme: "microsoft-fabric", out: "roadmap.pptx", data: null };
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

  // Top-line view: all quarters on a single timeline.
  timeline(pres, theme, {
    title: d.overview.title || "Year at a glance",
    phases: d.overview.phases,
  });

  // Per-quarter deep dive (one slide each)
  for (const q of (d.quarters || [])) {
    await threeCards(pres, theme, {
      title: q.title,
      cards: q.themes,
    });
  }

  // Dependencies and risks
  twoColumn(pres, theme, {
    title: d.risks.title || "Dependencies and risks",
    left:  { heading: "Dependencies", bullets: d.risks.dependencies },
    right: { heading: "Risks",        bullets: d.risks.risks },
  });

  summary(pres, theme, {
    title: d.closing.title || "Commitments",
    points: d.closing.points,
    cta: d.closing.cta,
  });

  await savePresentation(pres, args.out);
  console.log(`OK: wrote ${args.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
