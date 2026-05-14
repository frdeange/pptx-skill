// recipes/lib/pptx_factory.js
// Higher-level factory that combines theme loading + presentation setup.

const pptxgen = require("pptxgenjs");
const path = require("path");
const { loadTheme, setupPresentation } = require("./style_apply");

function createPresentation({ themePath, title, author, company, layout }) {
  if (!themePath) throw new Error("themePath is required");
  const theme = loadTheme(themePath);
  if (layout) theme.layout = layout;

  const pres = new pptxgen();
  setupPresentation(pres, theme, { title, author, company });
  return { pres, theme };
}

function resolveThemePath(themeId) {
  return path.resolve(__dirname, "..", "..", "themes", `${themeId}.json`);
}

function savePresentation(pres, outputPath) {
  return pres.writeFile({ fileName: outputPath });
}

module.exports = { createPresentation, resolveThemePath, savePresentation };
