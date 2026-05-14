// recipes/layouts/three-cards.js
// content: { title?, eyebrow?, cards: [ { title, body, icon? } ] }
const S = require("../lib/style_apply");

module.exports = function threeCards(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  if (content.title) {
    S.applyTitle(slide, content.title, theme);
    S.addTitleAccentLine(slide, pres, theme, 1.4);
  }

  const m = theme.spacing.margin_in;
  const gap = theme.spacing.gap_in;
  const cards = (content.cards || []).slice(0, 3);
  const n = cards.length || 3;
  const totalW = theme.slide_size.w - m * 2;
  const cardW = (totalW - gap * (n - 1)) / n;
  const y = content.title ? 2.0 : 1.4;
  const cardH = theme.slide_size.h - y - m - 0.4;

  cards.forEach((c, i) => {
    const x = m + i * (cardW + gap);
    S.applyCard(slide, pres, x, y, cardW, cardH, theme);

    const pad = 0.3;
    slide.addText(c.title || "", {
      x: x + pad, y: y + pad, w: cardW - pad * 2, h: 0.7,
      fontSize: theme.type_scale.section_pt - 2,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.primary,
      align: "left", valign: "top", margin: 0,
    });

    slide.addText(c.body || "", {
      x: x + pad, y: y + pad + 0.8,
      w: cardW - pad * 2, h: cardH - pad * 2 - 0.8,
      fontSize: theme.type_scale.body_pt,
      fontFace: theme.fonts.body,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
      paraSpaceAfter: 4,
    });
  });

  return slide;
};
