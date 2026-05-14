// recipes/families/conference-talk/build.js
// Minimal, oversized type, talk-style. Premium-keynote default.
const path = require("path");
const fs = require("fs");
const { createPresentation, resolveThemePath, savePresentation } = require("../../lib/pptx_factory");

const titleMessage = require("../../layouts/title-message");
const statCallout  = require("../../layouts/stat-callout");
const splitHero    = require("../../layouts/split-hero");
const imageQuote   = require("../../layouts/image-quote");
const summary      = require("../../layouts/summary");

function parseArgs(argv) {
  const out = { theme: "premium-keynote", out: "talk.pptx", data: null };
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

  // 4–6 single-idea slides
  for (const b of (d.beats || [])) {
    if (b.kind === "stat") {
      await statCallout(pres, theme, b);
    } else if (b.kind === "quote") {
      imageQuote(pres, theme, b);
    } else {
      splitHero(pres, theme, {
        eyebrow: b.eyebrow,
        title: b.title,
        body: b.body,
        accentBlock: b.accentBlock || null,
      });
    }
  }

  summary(pres, theme, {
    title: d.closing.title || "Take this away",
    points: d.closing.points,
    cta: d.closing.cta,
  });

  await savePresentation(pres, args.out);
  console.log(`OK: wrote ${args.out}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
