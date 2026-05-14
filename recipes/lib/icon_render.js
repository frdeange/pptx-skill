// recipes/lib/icon_render.js
// Rasterizes SVG icons (Lucide line icons + Azure service icons) to PNG data URLs
// suitable for `slide.addImage({ data: ... })` in PptxGenJS.
//
// Two sources:
//   - "lucide": Lucide icon set (line icons; supports recoloring via currentColor).
//   - "azure":  Curated Microsoft Azure service icons in assets/azure-icons/.
//
// Usage:
//   const { renderLucide, renderAzure, renderAll } = require("./icon_render");
//   const dataUrl = await renderLucide("rocket", { color: "#0078D4", sizePx: 64 });
//   const azureUrl = await renderAzure("cosmos-db", { sizePx: 96 });
//   const cache = await renderAll([{ src: "lucide", name: "rocket", color: "#fff" }, ...]);

const fs = require("fs");
const path = require("path");

let sharp = null;
let lucide = null;
function lazySharp() {
  if (!sharp) sharp = require("sharp");
  return sharp;
}
function lazyLucide() {
  if (!lucide) lucide = require("lucide");
  return lucide;
}

const cache = new Map();

function _key(src, name, color, sizePx) {
  return `${src}|${name}|${color || ""}|${sizePx}`;
}

const ICON_ROOT = path.resolve(__dirname, "..", "..", "assets", "azure-icons");
let _manifest = null;
function loadManifest() {
  if (_manifest) return _manifest;
  const p = path.join(ICON_ROOT, "manifest.json");
  if (!fs.existsSync(p)) return { services: {}, aliases: {} };
  _manifest = JSON.parse(fs.readFileSync(p, "utf-8"));
  return _manifest;
}

function resolveAzureName(name) {
  const m = loadManifest();
  if (m.services && m.services[name]) return name;
  if (m.aliases && m.aliases[name]) return m.aliases[name];
  return null;
}

function lucideToSvg(iconName) {
  const lib = lazyLucide();
  // Lucide v1.x stores icons as arrays of [tag, attrs] tuples for the inner
  // path/circle/etc. elements; we need to wrap them in our own <svg> root.
  const pascal = toPascalCase(iconName);
  const paths = lib.icons && (lib.icons[pascal] || lib.icons[iconName]);
  if (!paths || !Array.isArray(paths)) return null;

  let inner = "";
  for (const node of paths) {
    if (!Array.isArray(node) || node.length < 2) continue;
    const [tag, attrs] = node;
    let attrStr = "";
    if (attrs && typeof attrs === "object") {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== null && v !== undefined) attrStr += ` ${k}="${String(v)}"`;
      }
    }
    inner += `<${tag}${attrStr} />`;
  }
  if (!inner) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
}

function toPascalCase(s) {
  return s.split(/[-_ ]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
}

async function renderSvgBuffer(svgString, sizePx) {
  const sh = lazySharp();
  const buf = await sh(Buffer.from(svgString), { density: 300 })
    .resize(sizePx, sizePx, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  return "data:image/png;base64," + buf.toString("base64");
}

async function renderLucide(name, { color = "#000000", sizePx = 64 } = {}) {
  const k = _key("lucide", name, color, sizePx);
  if (cache.has(k)) return cache.get(k);

  let svg = lucideToSvg(name);
  if (!svg) {
    // Fallback: a simple circle if the icon isn't found
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" fill="${color}"/></svg>`;
  } else {
    // Apply target color to the Lucide stroke (which defaults to currentColor).
    svg = svg.replace(/stroke="currentColor"/g, `stroke="${color}"`)
             .replace(/currentColor/g, color);
  }
  const dataUrl = await renderSvgBuffer(svg, sizePx);
  cache.set(k, dataUrl);
  return dataUrl;
}

async function renderAzure(name, { sizePx = 96 } = {}) {
  const resolved = resolveAzureName(name);
  if (!resolved) {
    throw new Error(`Azure icon not found: "${name}". Check assets/azure-icons/manifest.json for available services.`);
  }
  const k = _key("azure", resolved, "", sizePx);
  if (cache.has(k)) return cache.get(k);

  const svgPath = path.join(ICON_ROOT, `${resolved}.svg`);
  if (!fs.existsSync(svgPath)) {
    throw new Error(`Azure icon SVG missing on disk: ${svgPath}. Re-run scripts/azure/download_icons.ps1.`);
  }
  const svg = fs.readFileSync(svgPath, "utf-8");
  const dataUrl = await renderSvgBuffer(svg, sizePx);
  cache.set(k, dataUrl);
  return dataUrl;
}

/**
 * Batch render. specs is an array of { id?, src: "lucide"|"azure", name, color?, sizePx? }.
 * Returns an object keyed by spec.id (or name) -> data URL.
 */
async function renderAll(specs) {
  const out = {};
  for (const s of specs) {
    const id = s.id || `${s.src}:${s.name}`;
    if (s.src === "azure") {
      out[id] = await renderAzure(s.name, { sizePx: s.sizePx || 96 });
    } else {
      out[id] = await renderLucide(s.name, { color: s.color, sizePx: s.sizePx || 64 });
    }
  }
  return out;
}

function listAzureServices() {
  const m = loadManifest();
  return Object.keys(m.services || {}).sort();
}

function getAzureServiceLabel(name) {
  const m = loadManifest();
  const resolved = (m.aliases && m.aliases[name]) || name;
  return m.services && m.services[resolved] ? m.services[resolved].label : resolved;
}

module.exports = {
  renderLucide,
  renderAzure,
  renderAll,
  resolveAzureName,
  listAzureServices,
  getAzureServiceLabel,
  loadManifest,
};
