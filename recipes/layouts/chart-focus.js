// recipes/layouts/chart-focus.js
// content: { title?, takeaway?, chart: { type, data, opts? } }
//   type: "bar" | "line" | "pie" | "doughnut" (any pptxgenjs chart type)
//   data: pptxgenjs chart-data array
const S = require("../lib/style_apply");

module.exports = function chartFocus(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  if (content.title) {
    S.applyTitle(slide, content.title, theme);
    S.addTitleAccentLine(slide, pres, theme, 1.4);
  }

  const m = theme.spacing.margin_in;
  const y = content.title ? 2.0 : 1.2;

  // Takeaway on the right rail
  const takeawayW = 3.6;
  const chartW = theme.slide_size.w - m * 2 - takeawayW - theme.spacing.gap_in;
  const chartH = theme.slide_size.h - y - m;

  if (content.chart && content.chart.type && content.chart.data) {
    const chartType = pres.charts && pres.charts[content.chart.type.toUpperCase()]
      ? pres.charts[content.chart.type.toUpperCase()]
      : content.chart.type;
    const opts = Object.assign({
      x: m, y, w: chartW, h: chartH,
      chartColors: [
        theme.colors.primary,
        theme.colors.accent,
        theme.colors.secondary,
        theme.colors.support,
      ].filter(Boolean),
      showLegend: true,
      legendPos: "b",
      showCatAxisTitle: false,
      showValAxisTitle: false,
      catAxisLabelFontFace: theme.fonts.body,
      valAxisLabelFontFace: theme.fonts.body,
      catAxisLabelFontSize: theme.type_scale.caption_pt + 1,
      valAxisLabelFontSize: theme.type_scale.caption_pt + 1,
    }, content.chart.opts || {});
    slide.addChart(chartType, content.chart.data, opts);
  } else {
    // placeholder if no chart provided
    slide.addShape(pres.shapes.RECTANGLE, {
      x: m, y, w: chartW, h: chartH,
      fill: { color: theme.colors.muted || "F2F4F7" },
      line: { color: theme.colors.muted || "F2F4F7", width: 0 },
    });
    slide.addText("Chart placeholder", {
      x: m, y: y + chartH / 2 - 0.3, w: chartW, h: 0.6,
      fontSize: theme.type_scale.body_pt,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "center", valign: "middle", margin: 0,
    });
  }

  if (content.takeaway) {
    const tx = m + chartW + theme.spacing.gap_in;
    slide.addText("TAKEAWAY", {
      x: tx, y, w: takeawayW, h: 0.4,
      fontSize: theme.type_scale.caption_pt + 1,
      bold: true, charSpacing: 6,
      fontFace: theme.fonts.body,
      color: theme.colors.accent,
      align: "left", margin: 0,
    });
    slide.addText(content.takeaway, {
      x: tx, y: y + 0.5, w: takeawayW, h: chartH - 0.5,
      fontSize: theme.type_scale.section_pt - 4,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
  }

  return slide;
};
