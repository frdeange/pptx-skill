// recipes/families/azure-solution/build.js
// End-to-end Azure solution architecture deck.
const path = require("path");
const fs = require("fs");
const { createPresentation, resolveThemePath, savePresentation } = require("../../lib/pptx_factory");
const S = require("../../lib/style_apply");

const titleMessage      = require("../../layouts/title-message");
const splitHero         = require("../../layouts/split-hero");
const twoColumn         = require("../../layouts/two-column");
const azureArchitecture = require("../../layouts/azure-architecture");
const threeCards        = require("../../layouts/three-cards");
const processFlow       = require("../../layouts/process-flow");
const kpiRow            = require("../../layouts/kpi-row");
const summary           = require("../../layouts/summary");

function parseArgs(argv) {
  const out = { theme: "microsoft-architecture", out: "azure-solution.pptx", data: null };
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

async function withUnfilledCards(fn) {
  const originalApplyCard = S.applyCard;
  S.applyCard = function unfilledCard(slide, pres, x, y, w, h, cardTheme, opts = {}) {
    const border = opts.border || (cardTheme.motif_options && cardTheme.motif_options.card_border) || "E5E5E5";
    const line = { color: border, width: 1 };
    slide.addShape(pres.shapes.LINE, { x, y, w, h: 0, line });
    slide.addShape(pres.shapes.LINE, { x: x + w, y, w: 0, h, line });
    slide.addShape(pres.shapes.LINE, { x, y: y + h, w, h: 0, line });
    slide.addShape(pres.shapes.LINE, { x, y, w: 0, h, line });
  };
  try {
    return await fn();
  } finally {
    S.applyCard = originalApplyCard;
  }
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
    footnote: d.cover.footnote,
  });

  splitHero(pres, theme, d.problem);
  twoColumn(pres, theme, d.overview);
  await azureArchitecture(pres, theme, d.architecture);

  await withUnfilledCards(async () => {
    await threeCards(pres, theme, d.components);
    await processFlow(pres, theme, d.dataFlow);
  });
  await kpiRow(pres, theme, d.operations);
  summary(pres, theme, d.closing);

  await savePresentation(pres, args.out);
  console.log(`OK: wrote ${args.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
