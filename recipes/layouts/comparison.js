// recipes/layouts/comparison.js
// content: { title?, left: { heading, bullets[] }, right: { heading, bullets[] } }
const S = require("../lib/style_apply");

function panel(slide, pres, theme, col, x, y, w, h, accentColor, isAccent) {
  S.applyCard(slide, pres, x, y, w, h, theme, {
    fill: isAccent ? accentColor : (theme.motif_options && theme.motif_options.card_fill) || "FFFFFF",
    border: isAccent ? accentColor : (theme.motif_options && theme.motif_options.card_border) || "E5E5E5",
    shadow: !isAccent,
  });

  const fg = isAccent ? "FFFFFF" : theme.colors.foreground;
  const head = isAccent ? "FFFFFF" : theme.colors.primary;
  const pad = 0.35;

  slide.addText(col.heading || "", {
    x: x + pad, y: y + pad, w: w - pad * 2, h: 0.7,
    fontSize: theme.type_scale.section_pt - 2,
    bold: true,
    fontFace: theme.fonts.heading,
    color: head,
    align: "left", valign: "top", margin: 0,
  });

  if (col.bullets && col.bullets.length) {
    slide.addText(
      col.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
      {
        x: x + pad, y: y + pad + 0.9,
        w: w - pad * 2, h: h - pad * 2 - 0.9,
        fontSize: theme.type_scale.body_pt,
        fontFace: theme.fonts.body,
        color: fg,
        paraSpaceAfter: 6,
        align: "left", valign: "top", margin: 0,
      }
    );
  }
}

module.exports = function comparison(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  if (content.title) {
    S.applyTitle(slide, content.title, theme);
    S.addTitleAccentLine(slide, pres, theme, 1.4);
  }

  const m = theme.spacing.margin_in;
  const gap = theme.spacing.gap_in;
  const colW = (theme.slide_size.w - m * 2 - gap) / 2;
  const y = content.title ? 2.0 : 1.4;
  const h = theme.slide_size.h - y - m - 0.2;

  panel(slide, pres, theme, content.left  || {}, m,             y, colW, h, theme.colors.subtle_text || theme.colors.foreground, false);
  panel(slide, pres, theme, content.right || {}, m + colW + gap, y, colW, h, theme.colors.primary, true);

  return slide;
};
