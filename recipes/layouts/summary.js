// recipes/layouts/summary.js
// content: { title?, points: [string], cta?: { label, detail? } }
const S = require("../lib/style_apply");

module.exports = function summary(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  S.applyTitle(slide, content.title || "Summary", theme);
  S.addTitleAccentLine(slide, pres, theme, 1.4);

  const m = theme.spacing.margin_in;
  const points = (content.points || []).slice(0, 6);
  const y = 1.9;
  const h = theme.slide_size.h - y - m - (content.cta ? 1.4 : 0.0);

  slide.addText(
    points.map((p) => ({ text: p, options: { bullet: { type: "number" }, breakLine: true } })),
    {
      x: m, y, w: theme.slide_size.w - m * 2, h,
      fontSize: theme.type_scale.body_pt + 2,
      fontFace: theme.fonts.body,
      color: theme.colors.foreground,
      paraSpaceAfter: 8,
      align: "left", valign: "top", margin: 0,
    }
  );

  if (content.cta) {
    const cy = theme.slide_size.h - m - 1.1;
    S.applyCard(slide, pres, m, cy, theme.slide_size.w - m * 2, 1.0, theme, {
      fill: theme.colors.primary,
      border: theme.colors.primary,
      shadow: false,
    });
    slide.addText(content.cta.label || "Next step", {
      x: m + 0.3, y: cy + 0.15, w: 4.0, h: 0.7,
      fontSize: theme.type_scale.section_pt - 2,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.background,
      align: "left", valign: "middle", margin: 0,
    });
    if (content.cta.detail) {
      slide.addText(content.cta.detail, {
        x: m + 4.4, y: cy + 0.2, w: theme.slide_size.w - m * 2 - 4.6, h: 0.7,
        fontSize: theme.type_scale.body_pt,
        fontFace: theme.fonts.body,
        color: theme.colors.background,
        align: "left", valign: "middle", margin: 0,
      });
    }
  }

  return slide;
};
