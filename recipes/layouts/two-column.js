// recipes/layouts/two-column.js
// content: { title, left: { heading?, body|bullets[] }, right: { heading?, body|bullets[] } }
const S = require("../lib/style_apply");

function addColumn(slide, theme, col, x, y, w, h) {
  let yy = y;
  if (col.heading) {
    slide.addText(col.heading, {
      x, y: yy, w, h: 0.5,
      fontSize: theme.type_scale.section_pt,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.primary,
      align: "left", valign: "top", margin: 0,
    });
    yy += 0.6;
  }

  if (col.bullets && col.bullets.length) {
    slide.addText(
      col.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
      {
        x, y: yy, w, h: h - (yy - y),
        fontSize: theme.type_scale.body_pt,
        fontFace: theme.fonts.body,
        color: theme.colors.foreground,
        paraSpaceAfter: 6,
        align: "left", valign: "top", margin: 0,
      }
    );
  } else if (col.body) {
    slide.addText(col.body, {
      x, y: yy, w, h: h - (yy - y),
      fontSize: theme.type_scale.body_pt,
      fontFace: theme.fonts.body,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
  }
}

module.exports = function twoColumn(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  S.applyTitle(slide, content.title || "", theme);
  S.addTitleAccentLine(slide, pres, theme, 1.4);

  const m = theme.spacing.margin_in;
  const gap = theme.spacing.gap_in;
  const colW = (theme.slide_size.w - m * 2 - gap) / 2;
  const y = 1.8;
  const h = theme.slide_size.h - y - m;

  addColumn(slide, theme, content.left  || {}, m,             y, colW, h);
  addColumn(slide, theme, content.right || {}, m + colW + gap, y, colW, h);

  return slide;
};
