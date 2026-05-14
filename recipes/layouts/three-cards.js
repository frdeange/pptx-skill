// recipes/layouts/three-cards.js
// content: { title?, eyebrow?, cards: [ { title, body, icon? } ] }
const S = require("../lib/style_apply");
const { renderLucide, renderAzure } = require("../lib/icon_render");
const { inferIcon, resolveIconSpec } = require("../lib/icon_keywords");

function cssColor(color) {
  if (!color) return "#000000";
  return color.startsWith("#") ? color : `#${color}`;
}

async function resolveIcon(spec, theme, sizePx = 128) {
  if (spec === null) return null;
  const r = resolveIconSpec(spec);
  if (!r) return null;
  if (r.src === "azure") return await renderAzure(r.name, { sizePx });
  return await renderLucide(r.name, {
    color: cssColor(r.color || theme.colors.primary),
    sizePx,
  });
}

module.exports = async function threeCards(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);
  if (content.title) {
    S.applyTitle(slide, content.title, theme);
    S.addTitleAccentLine(slide, pres, theme, 1.4);
  }

  const m = theme.spacing.margin_in;
  const gap = theme.spacing.gap_in;
  const cards = (content.cards || []).slice(0, 3);
  const n = cards.length || 3;
  const totalW = theme.slide_size.w - m * 2;
  const cardW = (totalW - gap * (n - 1)) / n;
  const y = content.title ? 2.0 : 1.4;
  const cardH = theme.slide_size.h - y - m - 0.4;

  for (let i = 0; i < cards.length; i++) {
    const c = cards[i] || {};
    const x = m + i * (cardW + gap);
    S.applyCard(slide, pres, x, y, cardW, cardH, theme);

    const pad = 0.3;
    const iconSpec = c.icon === null ? null : (c.icon || inferIcon(c.title));
    const iconUrl = await resolveIcon(iconSpec, theme, 128);
    const iconSize = 0.7;
    if (iconUrl) {
      S.applyIconChip(slide, pres, iconUrl, x + pad, y - 0.45, iconSize, theme);
    }

    const titleY = y + pad;
    slide.addText(c.title || "", {
      x: x + pad, y: titleY, w: cardW - pad * 2, h: 0.7,
      fontSize: theme.type_scale.section_pt - 2,
      bold: true,
      fontFace: theme.fonts.heading,
      color: theme.colors.primary,
      align: "left", valign: "top", margin: 0,
    });

    const bodyY = titleY + 0.8;
    slide.addText(c.body || "", {
      x: x + pad, y: bodyY,
      w: cardW - pad * 2, h: Math.max(0.6, y + cardH - pad - bodyY),
      fontSize: theme.type_scale.body_pt,
      fontFace: theme.fonts.body,
      color: theme.colors.foreground,
      align: "left", valign: "top", margin: 0,
      paraSpaceAfter: 4,
    });
  }

  return slide;
};
