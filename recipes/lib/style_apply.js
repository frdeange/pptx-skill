// recipes/lib/style_apply.js
// Helpers that translate a theme JSON into PptxGenJS option objects.
// Every recipe and family builder should go through these helpers so a single
// `theme.json` swap changes the look of the whole deck without rewriting code.

const fs = require("fs");
const path = require("path");

function loadTheme(themePath) {
  const abs = path.isAbsolute(themePath)
    ? themePath
    : path.resolve(process.cwd(), themePath);
  const raw = fs.readFileSync(abs, "utf-8");
  const theme = JSON.parse(raw);
  validateTheme(theme);
  return theme;
}

function validateTheme(t) {
  const required = ["id", "name", "slide_size", "colors", "fonts", "type_scale", "spacing"];
  for (const k of required) {
    if (!(k in t)) throw new Error(`theme missing key: ${k}`);
  }
  if (!t.colors.background || !t.colors.foreground) {
    throw new Error(`theme.colors must define background and foreground`);
  }
}

function setupPresentation(pres, theme, meta = {}) {
  pres.layout = theme.layout || "LAYOUT_WIDE";
  if (meta.title)   pres.title = meta.title;
  if (meta.author)  pres.author = meta.author;
  if (meta.company) pres.company = meta.company;
}

function newSlide(pres, theme, opts = {}) {
  const slide = pres.addSlide();
  slide.background = { color: opts.background || theme.colors.background };
  return slide;
}

function applyDisplay(slide, text, theme, overrides = {}) {
  const margin = theme.spacing.margin_in;
  slide.addText(text, {
    x: margin, y: theme.slide_size.h / 2 - 1.0,
    w: theme.slide_size.w - margin * 2, h: 2.0,
    fontSize: theme.type_scale.display_pt,
    bold: true,
    fontFace: theme.fonts.display || theme.fonts.heading,
    color: theme.colors.foreground,
    align: "left", valign: "middle", margin: 0,
    ...overrides,
  });
}

function applyTitle(slide, text, theme, overrides = {}) {
  const margin = theme.spacing.margin_in;
  slide.addText(text, {
    x: margin, y: margin, w: theme.slide_size.w - margin * 2, h: 0.9,
    fontSize: theme.type_scale.title_pt,
    bold: true,
    fontFace: theme.fonts.heading,
    color: theme.colors.foreground,
    align: "left", valign: "top", margin: 0,
    ...overrides,
  });
}

function applySectionHeader(slide, text, theme, overrides = {}) {
  slide.addText(text, {
    fontSize: theme.type_scale.section_pt,
    bold: true,
    fontFace: theme.fonts.heading,
    color: theme.colors.primary,
    align: "left", valign: "top", margin: 0,
    ...overrides,
  });
}

function applyBody(slide, text, theme, overrides = {}) {
  slide.addText(text, {
    fontSize: theme.type_scale.body_pt,
    fontFace: theme.fonts.body,
    color: theme.colors.foreground,
    align: "left", valign: "top", margin: 0,
    paraSpaceAfter: 6,
    ...overrides,
  });
}

function applyCaption(slide, text, theme, overrides = {}) {
  slide.addText(text, {
    fontSize: theme.type_scale.caption_pt,
    fontFace: theme.fonts.body,
    color: theme.colors.subtle_text || theme.colors.foreground,
    align: "left", valign: "top", margin: 0,
    ...overrides,
  });
}

function applyStat(slide, valueText, labelText, theme, layout = {}) {
  const { x = 0.5, y = 1.0, w = 4.0, h = 2.5 } = layout;
  slide.addText(valueText, {
    x, y, w, h: h * 0.7,
    fontSize: theme.type_scale.stat_pt,
    bold: true,
    fontFace: theme.fonts.display || theme.fonts.heading,
    color: theme.colors.primary,
    align: "left", valign: "top", margin: 0,
  });
  if (labelText) {
    slide.addText(labelText, {
      x, y: y + h * 0.72, w, h: h * 0.25,
      fontSize: theme.type_scale.caption_pt + 2,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
  }
}

function applyCard(slide, pres, x, y, w, h, theme, opts = {}) {
  const fill = opts.fill || (theme.motif_options && theme.motif_options.card_fill) || "FFFFFF";
  const border = opts.border || (theme.motif_options && theme.motif_options.card_border) || "E5E5E5";
  const radius = opts.radius != null ? opts.radius : theme.spacing.card_radius_in;
  const shape = radius > 0 ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE;
  const shapeOpts = {
    x, y, w, h,
    fill: { color: fill },
    line: { color: border, width: 1 },
  };
  if (radius > 0) shapeOpts.rectRadius = radius;
  if (opts.shadow !== false) {
    const op = (theme.motif_options && theme.motif_options.card_shadow_opacity) || 0.10;
    shapeOpts.shadow = {
      type: "outer", color: "000000", opacity: op,
      blur: 6, offset: 2, angle: 135,
    };
  }
  slide.addShape(shape, shapeOpts);
}

function applyMotif(slide, pres, theme) {
  if (!theme.motif) return;
  switch (theme.motif) {
    case "section-stripe":
    case "clean-divider": {
      const color = (theme.motif_options && theme.motif_options.divider_color) || theme.colors.accent;
      const h = (theme.motif_options && theme.motif_options.divider_height_in) || 0.05;
      slide.addShape(pres.shapes.RECTANGLE, {
        x: 0, y: 0, w: theme.slide_size.w, h,
        fill: { color }, line: { color, width: 0 },
      });
      break;
    }
    case "kpi-band": {
      const color = (theme.motif_options && theme.motif_options.band_color) || theme.colors.primary;
      slide.addShape(pres.shapes.RECTANGLE, {
        x: 0, y: 0, w: theme.slide_size.w, h: 0.25,
        fill: { color }, line: { color, width: 0 },
      });
      break;
    }
    case "side-label": {
      const color = (theme.motif_options && theme.motif_options.side_label_color) || theme.colors.accent;
      slide.addShape(pres.shapes.RECTANGLE, {
        x: 0, y: 0, w: 0.18, h: theme.slide_size.h,
        fill: { color }, line: { color, width: 0 },
      });
      break;
    }
    case "gradient-orb": {
      const orb = (theme.motif_options && theme.motif_options.orb_color) || theme.colors.primary;
      const opacity = (theme.motif_options && theme.motif_options.orb_opacity) || 0.15;
      slide.addShape(pres.shapes.OVAL, {
        x: theme.slide_size.w - 3.0,
        y: theme.slide_size.h - 3.0,
        w: 4.5, h: 4.5,
        fill: { color: orb, transparency: Math.round((1 - opacity) * 100) },
        line: { color: orb, width: 0 },
      });
      break;
    }
    case "fluent-cards":
    case "bold-callout":
    case "soft-cards":
      // Applied at recipe level (cards/callouts per content block).
      break;
    default:
      break;
  }
}

function addTitleAccentLine(slide, pres, theme, y = 1.2) {
  const color =
    (theme.motif_options && theme.motif_options.section_accent_line) ||
    theme.colors.accent;
  if (!color) return;
  slide.addShape(pres.shapes.RECTANGLE, {
    x: theme.spacing.margin_in, y, w: 0.6, h: 0.06,
    fill: { color }, line: { color, width: 0 },
  });
}

/**
 * Add a pre-rendered icon (data URL or path) to a slide.
 * Use the icon_render module to obtain the data URL asynchronously, then
 * pass it here. This keeps layouts free of any async dependency in the
 * shape API itself.
 *
 *   const { renderLucide } = require("../lib/icon_render");
 *   const url = await renderLucide("rocket", { color: theme.colors.primary });
 *   S.applyIcon(slide, url, x, y, 0.6);
 */
function applyIcon(slide, iconData, x, y, sizeIn = 0.6, opts = {}) {
  if (!iconData) return;
  slide.addImage({
    data: iconData.startsWith && iconData.startsWith("data:") ? iconData : undefined,
    path: iconData.startsWith && iconData.startsWith("data:") ? undefined : iconData,
    x, y, w: sizeIn, h: sizeIn,
    ...opts,
  });
}

/**
 * Draw a colored circle behind an icon (the "icon in chip" motif used in
 * the Microsoft Learn architecture style and in many corporate decks).
 */
function applyIconChip(slide, pres, iconData, x, y, sizeIn, theme, opts = {}) {
  const chipFill = opts.chipFill || theme.colors.background;
  const chipBorder = opts.chipBorder || (theme.motif_options && theme.motif_options.card_border) || "E5E5E5";
  slide.addShape(pres.shapes.OVAL, {
    x, y, w: sizeIn, h: sizeIn,
    fill: { color: chipFill }, line: { color: chipBorder, width: 1 },
  });
  if (iconData) {
    const pad = sizeIn * 0.18;
    applyIcon(slide, iconData, x + pad, y + pad, sizeIn - pad * 2);
  }
}

module.exports = {
  loadTheme,
  setupPresentation,
  newSlide,
  applyDisplay,
  applyTitle,
  applySectionHeader,
  applyBody,
  applyCaption,
  applyStat,
  applyCard,
  applyMotif,
  addTitleAccentLine,
  applyIcon,
  applyIconChip,
};
