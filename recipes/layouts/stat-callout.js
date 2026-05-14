// recipes/layouts/stat-callout.js
// content: { value, label?, sublabel?, source? }
const S = require("../lib/style_apply");

module.exports = function statCallout(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);

  const m = theme.spacing.margin_in;
  const w = theme.slide_size.w - m * 2;

  // Center the giant number
  slide.addText(content.value || "", {
    x: m, y: theme.slide_size.h / 2 - 2.4, w, h: 3.6,
    fontSize: theme.type_scale.stat_pt + 24,
    bold: true,
    fontFace: theme.fonts.display || theme.fonts.heading,
    color: theme.colors.primary,
    align: "left", valign: "middle", margin: 0,
  });

  if (content.label) {
    slide.addText(content.label, {
      x: m, y: theme.slide_size.h / 2 + 1.3, w, h: 0.7,
      fontSize: theme.type_scale.section_pt + 2,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
  }

  if (content.sublabel) {
    slide.addText(content.sublabel, {
      x: m, y: theme.slide_size.h / 2 + 2.0, w, h: 1.0,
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
