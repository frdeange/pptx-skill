// recipes/layouts/process-flow.js
// content: { title?, steps: [ { label, body? } ] }
const S = require("../lib/style_apply");

module.exports = function processFlow(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  if (content.title) {
    S.applyTitle(slide, content.title, theme);
    S.addTitleAccentLine(slide, pres, theme, 1.4);
  }

  const m = theme.spacing.margin_in;
  const steps = (content.steps || []).slice(0, 5);
  const n = steps.length || 4;
  const gap = 0.25;
  const arrowW = 0.5;
  const totalW = theme.slide_size.w - m * 2;
  const stepW = (totalW - arrowW * (n - 1) - gap * (n - 1)) / n;
  const y = content.title ? 2.6 : 2.0;
  const h = 2.0;

  steps.forEach((s, i) => {
    const x = m + i * (stepW + arrowW + gap);
    S.applyCard(slide, pres, x, y, stepW, h, theme);
    slide.addText(String(i + 1), {
      x: x + 0.2, y: y + 0.15, w: 0.6, h: 0.5,
      fontSize: theme.type_scale.section_pt,
      bold: true,
      fontFace: theme.fonts.display || theme.fonts.heading,
      color: theme.colors.accent,
      align: "left", valign: "top", margin: 0,
    });
    slide.addText(s.label || "", {
      x: x + 0.2, y: y + 0.7, w: stepW - 0.4, h: 0.6,
      fontSize: theme.type_scale.body_pt + 2,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
    if (s.body) {
      slide.addText(s.body, {
        x: x + 0.2, y: y + 1.3, w: stepW - 0.4, h: h - 1.35,
        fontSize: theme.type_scale.body_pt - 2,
        fontFace: theme.fonts.body,
        color: theme.colors.subtle_text || theme.colors.foreground,
        align: "left", valign: "top", margin: 0,
      });
    }

    if (i < n - 1) {
      const ax = x + stepW + gap / 2;
      slide.addShape(pres.shapes.RIGHT_TRIANGLE, {
        x: ax, y: y + h / 2 - 0.15, w: arrowW, h: 0.3,
        fill: { color: theme.colors.accent },
        line: { color: theme.colors.accent, width: 0 },
        rotate: 90,
      });
    }
  });

  return slide;
};
