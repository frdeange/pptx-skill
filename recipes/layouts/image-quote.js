// recipes/layouts/image-quote.js
// content: { quote, attribution?, role?, imagePath? }
const S = require("../lib/style_apply");

module.exports = function imageQuote(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);

  const m = theme.spacing.margin_in;
  const hasImage = !!content.imagePath;
  const textX = hasImage ? theme.slide_size.w / 2 + 0.2 : m;
  const textW = hasImage ? theme.slide_size.w - textX - m : theme.slide_size.w - m * 2;

  if (hasImage) {
    slide.addImage({
      path: content.imagePath,
      x: 0, y: 0, w: theme.slide_size.w / 2, h: theme.slide_size.h,
    });
  }

  // Big leading mark
  slide.addText("\u201C", {
    x: textX, y: m + 0.2, w: 1.2, h: 1.4,
    fontSize: theme.type_scale.display_pt + 24,
    fontFace: theme.fonts.display || theme.fonts.heading,
    color: theme.colors.accent,
    align: "left", valign: "top", margin: 0,
  });

  slide.addText(content.quote || "", {
    x: textX, y: m + 1.4, w: textW, h: 3.6,
    fontSize: theme.type_scale.section_pt + 6,
    italic: true,
    fontFace: theme.fonts.heading,
    color: theme.colors.foreground,
    align: "left", valign: "top", margin: 0,
    paraSpaceAfter: 4,
  });

  if (content.attribution) {
    slide.addText(content.attribution, {
      x: textX, y: theme.slide_size.h - m - 1.0, w: textW, h: 0.5,
      fontSize: theme.type_scale.body_pt + 1,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.primary,
      align: "left", margin: 0,
    });
  }
  if (content.role) {
    slide.addText(content.role, {
      x: textX, y: theme.slide_size.h - m - 0.5, w: textW, h: 0.4,
      fontSize: theme.type_scale.caption_pt + 1,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "left", margin: 0,
    });
  }

  return slide;
};
