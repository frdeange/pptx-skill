// recipes/layouts/agenda.js
// content: { title?, items: [ { label, time?, icon? } ] }
const S = require("../lib/style_apply");
const { renderLucide, renderAzure } = require("../lib/icon_render");
const { inferIcon, resolveIconSpec } = require("../lib/icon_keywords");

function cssColor(color) {
  if (!color) return "#000000";
  return color.startsWith("#") ? color : `#${color}`;
}

async function resolveIcon(spec, theme, sizePx = 72) {
  if (spec === null) return null;
  const r = resolveIconSpec(spec);
  if (!r) return null;
  if (r.src === "azure") return await renderAzure(r.name, { sizePx });
  return await renderLucide(r.name, {
    color: cssColor(r.color || theme.colors.primary),
    sizePx,
  });
}

module.exports = async function agenda(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  S.applyTitle(slide, content.title || "Agenda", theme);
  S.addTitleAccentLine(slide, pres, theme, 1.4);

  const m = theme.spacing.margin_in;
  const items = content.items || [];
  const startY = 1.8;
  const rowH = Math.min(0.8, (theme.slide_size.h - startY - m) / Math.max(items.length, 1));

  for (let i = 0; i < items.length; i++) {
    const it = items[i] || {};
    const y = startY + i * rowH;

    slide.addText(String(i + 1).padStart(2, "0"), {
      x: m, y, w: 0.8, h: rowH,
      fontSize: theme.type_scale.section_pt + 4,
      bold: true,
      fontFace: theme.fonts.display || theme.fonts.heading,
      color: theme.colors.accent,
      align: "left", valign: "middle", margin: 0,
    });

    const iconSpec = it.icon === null ? null : (it.icon || inferIcon(it.label));
    const iconUrl = await resolveIcon(iconSpec, theme, 72);
    const iconSize = Math.min(0.35, rowH * 0.62);
    const iconX = m + 0.85;
    const iconY = y + (rowH - iconSize) / 2;
    if (iconUrl) {
      S.applyIcon(slide, iconUrl, iconX, iconY, iconSize);
    }

    const labelX = iconUrl ? m + 1.3 : m + 0.9;
    slide.addText(it.label || "", {
      x: labelX, y, w: theme.slide_size.w - labelX - m - 1.35, h: rowH,
      fontSize: theme.type_scale.section_pt - 2,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "left", valign: "middle", margin: 0,
    });

    if (it.time) {
      slide.addText(it.time, {
        x: theme.slide_size.w - m - 1.2, y, w: 1.2, h: rowH,
        fontSize: theme.type_scale.body_pt,
        fontFace: theme.fonts.body,
        color: theme.colors.subtle_text || theme.colors.foreground,
        align: "right", valign: "middle", margin: 0,
      });
    }
  }

  return slide;
};
