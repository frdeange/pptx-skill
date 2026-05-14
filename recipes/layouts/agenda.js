// recipes/layouts/agenda.js
// content: { title?, items: [ { label, time? } ] }
const S = require("../lib/style_apply");

module.exports = function agenda(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  S.applyTitle(slide, content.title || "Agenda", theme);
  S.addTitleAccentLine(slide, pres, theme, 1.4);

  const m = theme.spacing.margin_in;
  const items = content.items || [];
  const startY = 1.8;
  const rowH = Math.min(0.8, (theme.slide_size.h - startY - m) / Math.max(items.length, 1));

  items.forEach((it, i) => {
    const y = startY + i * rowH;

    slide.addText(String(i + 1).padStart(2, "0"), {
      x: m, y, w: 0.8, h: rowH,
      fontSize: theme.type_scale.section_pt + 4,
      bold: true,
      fontFace: theme.fonts.display || theme.fonts.heading,
      color: theme.colors.accent,
      align: "left", valign: "middle", margin: 0,
    });

    slide.addText(it.label || "", {
      x: m + 0.9, y, w: theme.slide_size.w - m * 2 - 2.0, h: rowH,
      fontSize: theme.type_scale.section_pt - 2,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "left", valign: "middle", margin: 0,
    });

    if (it.time) {
      slide.addText(it.time, {
        x: theme.slide_size.w - m - 1.2, y, w: 1.2, h: rowH,
        fontSize: theme.type_scale.body_pt,
        fontFace: theme.fonts.body,
        color: theme.colors.subtle_text || theme.colors.foreground,
        align: "right", valign: "middle", margin: 0,
      });
    }
  });

  return slide;
};
