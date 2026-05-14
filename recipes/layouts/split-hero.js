// recipes/layouts/split-hero.js
// content: { eyebrow?, title, body?, accentBlock?: { label, value } }
// 60/40 split: text on left, visual block on right.
const S = require("../lib/style_apply");

module.exports = function splitHero(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);

  const m = theme.spacing.margin_in;
  const leftW = (theme.slide_size.w - m * 2) * 0.6;
  const rightX = m + leftW + theme.spacing.gap_in;
  const rightW = theme.slide_size.w - rightX - m;
  const y = m + 0.3;

  if (content.eyebrow) {
    slide.addText(content.eyebrow.toUpperCase(), {
      x: m, y, w: leftW, h: 0.4,
      fontSize: theme.type_scale.caption_pt + 1,
      bold: true, charSpacing: 6,
      fontFace: theme.fonts.body,
      color: theme.colors.accent,
      align: "left", margin: 0,
    });
  }

  slide.addText(content.title || "", {
    x: m, y: y + 0.7, w: leftW, h: 3.2,
    fontSize: theme.type_scale.display_pt - 8,
    bold: true,
    fontFace: theme.fonts.display || theme.fonts.heading,
    color: theme.colors.foreground,
    align: "left", valign: "top", margin: 0,
  });

  if (content.body) {
    slide.addText(content.body, {
      x: m, y: y + 4.0, w: leftW, h: theme.slide_size.h - y - 4.0 - m,
      fontSize: theme.type_scale.body_pt + 1,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
  }

  // Right block: an accent value card
  S.applyCard(slide, pres, rightX, y, rightW, theme.slide_size.h - y - m, theme, {
    fill: theme.colors.primary,
    border: theme.colors.primary,
  });

  if (content.accentBlock) {
    slide.addText(content.accentBlock.value || "", {
      x: rightX + 0.3, y: y + 0.4, w: rightW - 0.6, h: 3.0,
      fontSize: theme.type_scale.stat_pt - 8,
      bold: true,
      fontFace: theme.fonts.display || theme.fonts.heading,
      color: theme.colors.background,
      align: "left", valign: "top", margin: 0,
    });
    slide.addText(content.accentBlock.label || "", {
      x: rightX + 0.3, y: y + 3.6, w: rightW - 0.6, h: 1.6,
      fontSize: theme.type_scale.body_pt + 2,
      fontFace: theme.fonts.heading,
      color: theme.colors.background,
      align: "left", valign: "top", margin: 0,
    });
  }

  return slide;
};
