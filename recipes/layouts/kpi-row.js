// recipes/layouts/kpi-row.js
// content: { title?, stats: [ { value, label, sublabel? } ] } (3-5 entries)
const S = require("../lib/style_apply");

module.exports = function kpiRow(pres, theme, content = {}) {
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

  stats.forEach((st, i) => {
    const x = m + i * (colW + gap);
    slide.addText(st.value || "", {
      x, y, w: colW, h: h * 0.55,
      fontSize: statSize,
      bold: true,
      fontFace: theme.fonts.display || theme.fonts.heading,
      color: theme.colors.primary,
      align: "left", valign: "top", margin: 0,
    });
    slide.addText(st.label || "", {
      x, y: y + h * 0.58, w: colW, h: 0.5,
      fontSize: theme.type_scale.section_pt - 4,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
    if (st.sublabel) {
      slide.addText(st.sublabel, {
        x, y: y + h * 0.58 + 0.55, w: colW, h: h - h * 0.58 - 0.55,
        fontSize: theme.type_scale.caption_pt + 1,
        fontFace: theme.fonts.body,
        color: theme.colors.subtle_text || theme.colors.foreground,
        align: "left", valign: "top", margin: 0,
      });
    }
  });

  return slide;
};
