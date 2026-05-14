// recipes/layouts/kpi-row.js
// content: { title?, stats: [ { value, label, sublabel?, icon? } ] } (3-5 entries)
const S = require("../lib/style_apply");
const { renderLucide, renderAzure } = require("../lib/icon_render");
const { inferIcon, resolveIconSpec } = require("../lib/icon_keywords");

function cssColor(color) {
  if (!color) return "#000000";
  return color.startsWith("#") ? color : `#${color}`;
}

async function resolveIcon(spec, theme, sizePx = 96) {
  if (spec === null) return null;
  const r = resolveIconSpec(spec);
  if (!r) return null;
  if (r.src === "azure") return await renderAzure(r.name, { sizePx });
  return await renderLucide(r.name, {
    color: cssColor(r.color || theme.colors.accent),
    sizePx,
  });
}

module.exports = async function kpiRow(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  if (content.title) {
    S.applyTitle(slide, content.title, theme);
    S.addTitleAccentLine(slide, pres, theme, 1.4);
  }

  const m = theme.spacing.margin_in;
  const gap = theme.spacing.gap_in;
  const stats = (content.stats || []).slice(0, 5);
  const n = stats.length || 3;
  const totalW = theme.slide_size.w - m * 2;
  const colW = (totalW - gap * (n - 1)) / n;
  const y = content.title ? 2.4 : 1.8;
  const h = theme.slide_size.h - y - m - 0.4;

  // Scale stat font down if many columns to avoid overflow
  let statSize = theme.type_scale.stat_pt;
  if (n >= 4) statSize = Math.round(statSize * 0.75);
  if (n >= 5) statSize = Math.round(theme.type_scale.stat_pt * 0.6);

  for (let i = 0; i < stats.length; i++) {
    const st = stats[i] || {};
    const x = m + i * (colW + gap);
    const iconSpec = st.icon === null ? null : (st.icon || inferIcon(st.label));
    const iconUrl = await resolveIcon(iconSpec, theme, 96);
    const iconSize = 0.5;
    const iconY = y + 0.02;
    if (iconUrl) {
      S.applyIcon(slide, iconUrl, x, iconY, iconSize);
    }

    const valueY = iconUrl ? y + 0.68 : y;
    const valueH = Math.min(1.7, h * 0.48);
    slide.addText(st.value || "", {
      x, y: valueY, w: colW, h: valueH,
      fontSize: statSize,
      bold: true,
      fontFace: theme.fonts.display || theme.fonts.heading,
      color: theme.colors.primary,
      align: "left", valign: "top", margin: 0,
    });

    const labelY = valueY + valueH + 0.12;
    slide.addText(st.label || "", {
      x, y: labelY, w: colW, h: 0.5,
      fontSize: theme.type_scale.section_pt - 4,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
    if (st.sublabel) {
      slide.addText(st.sublabel, {
        x, y: labelY + 0.55, w: colW, h: Math.max(0.4, y + h - (labelY + 0.55)),
        fontSize: theme.type_scale.caption_pt + 1,
        fontFace: theme.fonts.body,
        color: theme.colors.subtle_text || theme.colors.foreground,
        align: "left", valign: "top", margin: 0,
      });
    }
  }

  return slide;
};
