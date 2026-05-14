// recipes/layouts/timeline.js
// content: { title?, phases: [ { label, when?, body? } ] }
const S = require("../lib/style_apply");

module.exports = function timeline(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  if (content.title) {
    S.applyTitle(slide, content.title, theme);
    S.addTitleAccentLine(slide, pres, theme, 1.4);
  }

  const m = theme.spacing.margin_in;
  const phases = (content.phases || []).slice(0, 6);
  const n = phases.length || 4;
  const totalW = theme.slide_size.w - m * 2;
  const y = content.title ? 3.4 : 2.6;

  // Horizontal axis line
  slide.addShape(pres.shapes.RECTANGLE, {
    x: m, y, w: totalW, h: 0.04,
    fill: { color: theme.colors.subtle_text || theme.colors.foreground },
    line: { color: theme.colors.subtle_text || theme.colors.foreground, width: 0 },
  });

  const stepW = totalW / n;
  phases.forEach((p, i) => {
    const cx = m + stepW * i + stepW / 2;
    // node
    slide.addShape(pres.shapes.OVAL, {
      x: cx - 0.18, y: y - 0.14, w: 0.36, h: 0.36,
      fill: { color: theme.colors.accent },
      line: { color: theme.colors.accent, width: 0 },
    });
    // when label (above node)
    if (p.when) {
      slide.addText(p.when, {
        x: cx - 1.0, y: y - 0.9, w: 2.0, h: 0.5,
        fontSize: theme.type_scale.caption_pt + 2,
        bold: true,
        fontFace: theme.fonts.heading,
        color: theme.colors.accent,
        align: "center", valign: "bottom", margin: 0,
        charSpacing: 4,
      });
    }
    // label (below node)
    slide.addText(p.label || "", {
      x: cx - 1.0, y: y + 0.35, w: 2.0, h: 0.6,
      fontSize: theme.type_scale.body_pt + 2,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "center", valign: "top", margin: 0,
    });
    if (p.body) {
      slide.addText(p.body, {
        x: cx - 1.1, y: y + 1.0, w: 2.2, h: 1.6,
        fontSize: theme.type_scale.body_pt - 2,
        fontFace: theme.fonts.body,
        color: theme.colors.subtle_text || theme.colors.foreground,
        align: "center", valign: "top", margin: 0,
      });
    }
  });

  return slide;
};
