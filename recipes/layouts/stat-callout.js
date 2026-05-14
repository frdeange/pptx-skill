// recipes/layouts/stat-callout.js
// content: { value, label?, sublabel?, source?, icon? }
const S = require("../lib/style_apply");
const { renderLucide, renderAzure } = require("../lib/icon_render");
const { inferIcon, resolveIconSpec } = require("../lib/icon_keywords");

function cssColor(color) {
  if (!color) return "#000000";
  return color.startsWith("#") ? color : `#${color}`;
}

async function resolveIcon(spec, theme, sizePx = 160) {
  if (spec === null) return null;
  const r = resolveIconSpec(spec);
  if (!r) return null;
  if (r.src === "azure") return await renderAzure(r.name, { sizePx });
  return await renderLucide(r.name, {
    color: cssColor(r.color || theme.colors.primary),
    sizePx,
  });
}

module.exports = async function statCallout(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);

  const m = theme.spacing.margin_in;
  const w = theme.slide_size.w - m * 2;
  const valueY = theme.slide_size.h / 2 - 2.4;
  const iconSpec = content.icon === null ? null : (content.icon || inferIcon(content.label));
  const iconUrl = await resolveIcon(iconSpec, theme, 160);
  const iconSize = 1.2;
  const valueX = iconUrl ? m + iconSize + 0.35 : m;
  const valueW = w - (valueX - m);

  if (iconUrl) {
    S.applyIcon(slide, iconUrl, m, valueY + 1.15, iconSize);
  }

  slide.addText(content.value || "", {
    x: valueX, y: valueY, w: valueW, h: 3.6,
    fontSize: theme.type_scale.stat_pt + 24,
    bold: true,
    fontFace: theme.fonts.display || theme.fonts.heading,
    color: theme.colors.primary,
    align: "left", valign: "middle", margin: 0,
  });

  if (content.label) {
    slide.addText(content.label, {
      x: valueX, y: theme.slide_size.h / 2 + 1.3, w: valueW, h: 0.7,
      fontSize: theme.type_scale.section_pt + 2,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
  }

  if (content.sublabel) {
    slide.addText(content.sublabel, {
      x: valueX, y: theme.slide_size.h / 2 + 2.0, w: valueW, h: 1.0,
      fontSize: theme.type_scale.body_pt + 1,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
  }

  if (content.source) {
    slide.addText(`Source: ${content.source}`, {
      x: m, y: theme.slide_size.h - m - 0.35, w, h: 0.3,
      fontSize: theme.type_scale.caption_pt,
      italic: true,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "left", margin: 0,
    });
  }

  return slide;
};
