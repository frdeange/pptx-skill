// recipes/families/product-keynote/build.js
// Product launch keynote: oversized type, premium-keynote.json default.
// usage: node build.js --theme premium-keynote --out launch.pptx

const path = require("path");
const fs = require("fs");
const { createPresentation, resolveThemePath, savePresentation } = require("../../lib/pptx_factory");

const titleMessage = require("../../layouts/title-message");
const statCallout  = require("../../layouts/stat-callout");
const splitHero    = require("../../layouts/split-hero");
const threeCards   = require("../../layouts/three-cards");
const imageQuote   = require("../../layouts/image-quote");
const summary      = require("../../layouts/summary");

function parseArgs(argv) {
  const out = { theme: "premium-keynote", out: "product-keynote.pptx", data: null };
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

  titleMessage(pres, theme, {
    eyebrow: d.meta && d.meta.eyebrow,
    title: d.cover.title,
    subtitle: d.cover.subtitle,
  });

  // single oversized hero word
  await statCallout(pres, theme, {
    value: d.tease.value,
    label: d.tease.label,
    icon: d.tease.icon,
  });

  splitHero(pres, theme, {
    eyebrow: "Introducing",
    title: d.reveal.title,
    body: d.reveal.body,
    accentBlock: d.reveal.stat || null,
  });

  await threeCards(pres, theme, {
    title: d.features.title,
    cards: d.features.cards,
  });

  if (d.quote) imageQuote(pres, theme, d.quote);

  await statCallout(pres, theme, {
    value: d.bigNumber.value,
    label: d.bigNumber.label,
    sublabel: d.bigNumber.sublabel,
    icon: d.bigNumber.icon,
  });

  summary(pres, theme, {
    title: d.closing.title,
    points: d.closing.points,
    cta: d.closing.cta,
  });

  await savePresentation(pres, args.out);
  console.log(`OK: wrote ${args.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
