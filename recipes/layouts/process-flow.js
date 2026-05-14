// recipes/layouts/process-flow.js
// content: { title?, steps: [ { label, body?, icon? } ] }
const S = require("../lib/style_apply");
const { renderLucide, renderAzure } = require("../lib/icon_render");
const { inferIcon, resolveIconSpec } = require("../lib/icon_keywords");

function cssColor(color) {
  if (!color) return "#000000";
  return color.startsWith("#") ? color : `#${color}`;
}

async function resolveIcon(spec, theme, sizePx = 96) {
  if (spec === null) return null;
  const r = resolveIconSpec(spec);
  if (!r) return null;
  if (r.src === "azure") return await renderAzure(r.name, { sizePx });
  return await renderLucide(r.name, {
    color: cssColor(r.color || theme.colors.accent),
    sizePx,
  });
}

module.exports = async function processFlow(pres, theme, content = {}) {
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

  for (let i = 0; i < steps.length; i++) {
    const s = steps[i] || {};
    const x = m + i * (stepW + arrowW + gap);
    S.applyCard(slide, pres, x, y, stepW, h, theme);

    const iconSpec = s.icon === null ? null : (s.icon || inferIcon(s.label));
    const iconUrl = await resolveIcon(iconSpec, theme, 96);
    const iconSize = 0.5;
    if (iconUrl) {
      S.applyIcon(slide, iconUrl, x + 0.22, y + 0.22, iconSize);
    }

    const badgeSize = 0.36;
    const badgeX = x + stepW - badgeSize - 0.18;
    const badgeY = y + 0.18;
    const badgeTextColor = theme.modes && theme.modes.dark ? theme.colors.foreground : theme.colors.background;
    slide.addShape(pres.shapes.OVAL, {
      x: badgeX, y: badgeY, w: badgeSize, h: badgeSize,
      fill: { color: theme.colors.accent },
      line: { color: theme.colors.accent, width: 0 },
    });
    slide.addText(String(i + 1), {
      x: badgeX, y: badgeY + 0.01, w: badgeSize, h: badgeSize,
      fontSize: theme.type_scale.caption_pt + 1,
      bold: true,
      fontFace: theme.fonts.display || theme.fonts.heading,
      color: badgeTextColor,
      align: "center", valign: "middle", margin: 0,
    });

    const labelY = iconUrl ? y + 0.82 : y + 0.55;
    slide.addText(s.label || "", {
      x: x + 0.2, y: labelY, w: stepW - 0.4, h: 0.48,
      fontSize: theme.type_scale.body_pt + 2,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
    });
    if (s.body) {
      const bodyY = labelY + 0.52;
      slide.addText(s.body, {
        x: x + 0.2, y: bodyY, w: stepW - 0.4, h: Math.max(0.4, y + h - 0.2 - bodyY),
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
  }

  return slide;
};
