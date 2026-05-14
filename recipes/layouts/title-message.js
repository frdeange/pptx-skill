// recipes/layouts/title-message.js
// content: { eyebrow?, title, subtitle?, footnote? }
const S = require("../lib/style_apply");

module.exports = function titleMessage(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);

  const m = theme.spacing.margin_in;
  const w = theme.slide_size.w - m * 2;

  if (content.eyebrow) {
    slide.addText(content.eyebrow.toUpperCase(), {
      x: m, y: m + 0.1, w, h: 0.4,
      fontSize: theme.type_scale.caption_pt + 1,
      fontFace: theme.fonts.body,
      color: theme.colors.accent,
      bold: true, charSpacing: 6,
      align: "left", margin: 0,
    });
  }

  slide.addText(content.title || "", {
    x: m, y: 2.4, w, h: 2.0,
    fontSize: theme.type_scale.display_pt,
    bold: true,
    fontFace: theme.fonts.display || theme.fonts.heading,
    color: theme.colors.foreground,
    align: "left", valign: "top", margin: 0,
  });

  if (content.subtitle) {
    slide.addText(content.subtitle, {
      x: m, y: 4.7, w, h: 1.4,
      fontSize: theme.type_scale.section_pt - 4,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
  }

  if (content.footnote) {
    slide.addText(content.footnote, {
      x: m, y: theme.slide_size.h - m - 0.4, w, h: 0.3,
      fontSize: theme.type_scale.caption_pt,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "left", margin: 0,
    });
  }

  return slide;
};
