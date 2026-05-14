// recipes/layouts/azure-architecture.js
// content: Azure architecture diagram with Microsoft Learn-style nodes, groups, and arrows.
const S = require("../lib/style_apply");
const { renderAzure, getAzureServiceLabel } = require("../lib/icon_render");

const DEFAULT_NODE_W = 1.6;
const DEFAULT_ICON_SIZE = 0.7;
const LABEL_H = 0.4;
const SUBTITLE_H = 0.3;
const DEFAULT_EDGE = "737373";
const DEFAULT_GROUP_BORDER = "D2D0CE";
const DEFAULT_GROUP_FILL = "FAFAFA";
const STEP_GREEN = "00A656";

function cleanColor(value, fallback) {
  if (!value) return fallback;
  return String(value).replace(/^#/, "").toUpperCase();
}

function sign(value) {
  if (Math.abs(value) < 0.001) return 0;
  return value > 0 ? 1 : -1;
}

function nodeBox(node) {
  const iconSize = node.iconSize || DEFAULT_ICON_SIZE;
  const w = node.w || DEFAULT_NODE_W;
  const h = iconSize + LABEL_H + SUBTITLE_H;
  return {
    cx: node.x,
    cy: node.y,
    x: node.x - w / 2,
    y: node.y - h / 2,
    w,
    h,
    iconSize,
  };
}

function warnIfOutOfBounds(node, box, theme) {
  const maxW = theme.slide_size.w;
  const maxH = theme.slide_size.h;
  const outside = box.x < 0 || box.y < 0 || box.x + box.w > maxW || box.y + box.h > maxH;
  if (outside) {
    console.warn(
      `[azure-architecture] node "${node.id}" may be outside slide bounds: ` +
      `box=(${box.x.toFixed(2)},${box.y.toFixed(2)},${box.w.toFixed(2)},${box.h.toFixed(2)}) ` +
      `slide=(${maxW},${maxH})`
    );
  }
}

function drawGroup(slide, pres, theme, group) {
  const style = group.style || "dashed";
  const border = cleanColor(group.borderColor, DEFAULT_GROUP_BORDER);
  const line = { color: border, width: 1 };
  if (style === "dashed") line.dashType = "dash";

  drawLine(slide, pres, { x: group.x, y: group.y }, { x: group.x + group.w, y: group.y }, line);
  drawLine(slide, pres, { x: group.x + group.w, y: group.y }, { x: group.x + group.w, y: group.y + group.h }, line);
  drawLine(slide, pres, { x: group.x, y: group.y + group.h }, { x: group.x + group.w, y: group.y + group.h }, line);
  drawLine(slide, pres, { x: group.x, y: group.y }, { x: group.x, y: group.y + group.h }, line);

  const labelW = Math.min(group.w - 0.3, Math.max(1.2, (group.label || "").length * 0.08));
  const x = group.labelPosition === "top-center"
    ? group.x + (group.w - labelW) / 2
    : group.x + 0.15;

  slide.addText(group.label || "", {
    x,
    y: group.y + 0.08,
    w: labelW,
    h: 0.24,
    fontSize: Math.max(8, (theme.type_scale.caption_pt || 10) - 1),
    bold: true,
    fontFace: theme.fonts.heading,
    color: theme.colors.subtle_text || theme.colors.foreground,
    align: group.labelPosition === "top-center" ? "center" : "left",
    valign: "mid",
    margin: 0,
    fit: "shrink",
  });
}

function straightAnchors(from, to) {
  const dx = to.cx - from.cx;
  const dy = to.cy - from.cy;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const sx = sign(dx) || 1;
    return {
      start: { x: from.cx + sx * from.w / 2, y: from.cy },
      end: { x: to.cx - sx * to.w / 2, y: to.cy },
    };
  }
  const sy = sign(dy) || 1;
  return {
    start: { x: from.cx, y: from.cy + sy * from.h / 2 },
    end: { x: to.cx, y: to.cy - sy * to.h / 2 },
  };
}

function orthoSegments(from, to) {
  const dx = to.cx - from.cx;
  const dy = to.cy - from.cy;
  const sx = sign(dx) || 1;
  const sy = sign(dy) || 1;

  if (Math.abs(dy) < 0.08 || Math.abs(dx) < 0.08) {
    const { start, end } = straightAnchors(from, to);
    return { points: [start, end], labelPoint: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 } };
  }

  if (Math.abs(dx) >= Math.abs(dy)) {
    const start = { x: from.cx + sx * from.w / 2, y: from.cy };
    const end = { x: to.cx, y: to.cy - sy * to.h / 2 };
    const elbow = { x: end.x, y: start.y };
    return { points: [start, elbow, end], labelPoint: elbow };
  }

  const start = { x: from.cx, y: from.cy + sy * from.h / 2 };
  const end = { x: to.cx - sx * to.w / 2, y: to.cy };
  const elbow = { x: start.x, y: end.y };
  return { points: [start, elbow, end], labelPoint: elbow };
}

function drawLine(slide, pres, start, end, lineOpts) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;

  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  const w = Math.max(Math.abs(dx), 0.005);
  const h = Math.max(Math.abs(dy), 0.005);

  // PowerPoint requires positive cx/cy on shapes; encode direction with flipH/flipV.
  // Without flip, OOXML LINE goes from top-left to bottom-right of its bbox.
  const desiredDxSign = dx >= 0 ? 1 : -1;
  const desiredDySign = dy >= 0 ? 1 : -1;
  const flipH = desiredDxSign < 0;
  const flipV = desiredDySign < 0;

  slide.addShape(pres.shapes.LINE, {
    x,
    y,
    w,
    h,
    flipH,
    flipV,
    line: lineOpts,
  });
}

function drawEdge(slide, pres, theme, edge, boxes) {
  const from = boxes.get(edge.from);
  const to = boxes.get(edge.to);
  if (!from || !to) {
    console.warn(`[azure-architecture] edge references missing node: ${edge.from} -> ${edge.to}`);
    return;
  }

  const color = cleanColor(edge.color, theme.colors.support || DEFAULT_EDGE);
  const arrow = edge.arrow || "->";
  const routing = edge.routing || "straight";
  const dashed = arrow === "-->";
  const bidirectional = arrow === "<->";
  const baseLine = { color, width: 0.9 };
  if (dashed) baseLine.dashType = "dash";

  let points;
  let labelPoint;
  if (routing === "ortho") {
    const routed = orthoSegments(from, to);
    points = routed.points;
    labelPoint = routed.labelPoint;
  } else {
    const { start, end } = straightAnchors(from, to);
    points = [start, end];
    labelPoint = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  }

  const segments = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (Math.abs(b.x - a.x) >= 0.01 || Math.abs(b.y - a.y) >= 0.01) segments.push([a, b]);
  }

  segments.forEach(([a, b], idx) => {
    const line = { ...baseLine };
    if (bidirectional && idx === 0) line.beginArrowType = "triangle";
    if (idx === segments.length - 1) line.endArrowType = "triangle";
    drawLine(slide, pres, a, b, line);
  });

  if (edge.label) {
    slide.addText(edge.label, {
      x: labelPoint.x - 0.65,
      y: labelPoint.y - 0.13,
      w: 1.3,
      h: 0.26,
      fontSize: 8,
      fontFace: theme.fonts.body,
      color,
      align: "center",
      valign: "mid",
      margin: 0.02,
      fill: { color: theme.colors.background || "FFFFFF", transparency: 8 },
    });
  }
}

function drawNode(slide, pres, theme, node, box, iconData) {
  const iconSize = box.iconSize;
  const iconX = node.x - iconSize / 2;
  const iconY = box.y;
  const label = node.label || getAzureServiceLabel(node.service);

  slide.addImage({ data: iconData, x: iconX, y: iconY, w: iconSize, h: iconSize });

  if (node.step !== undefined && node.step !== null) {
    const d = 0.32;
    const bx = iconX + iconSize - d * 0.65;
    const by = iconY - d * 0.15;
    slide.addShape(pres.shapes.OVAL, {
      x: bx,
      y: by,
      w: d,
      h: d,
      fill: { color: STEP_GREEN },
      line: { color: STEP_GREEN, width: 0 },
    });
    slide.addText(String(node.step), {
      x: bx,
      y: by + 0.01,
      w: d,
      h: d,
      fontSize: 8.5,
      bold: true,
      fontFace: theme.fonts.heading,
      color: "FFFFFF",
      align: "center",
      valign: "mid",
      margin: 0,
      fit: "shrink",
    });
  }

  slide.addText(label, {
    x: box.x,
    y: iconY + iconSize + 0.06,
    w: box.w,
    h: LABEL_H - 0.04,
    fontSize: 12,
    bold: true,
    fontFace: theme.fonts.heading,
    color: theme.colors.foreground,
    align: "center",
    valign: "top",
    margin: 0,
    fit: "shrink",
  });

  if (node.subtitle) {
    slide.addText(node.subtitle, {
      x: box.x - 0.05,
      y: iconY + iconSize + LABEL_H,
      w: box.w + 0.1,
      h: SUBTITLE_H,
      fontSize: 8.2,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || "605E5C",
      align: "center",
      valign: "top",
      margin: 0,
      fit: "shrink",
    });
  }
}

function drawFooter(slide, theme, footer = {}) {
  const m = theme.spacing.margin_in || 0.5;
  const y = theme.slide_size.h - m + 0.05;
  const leftText = footer.showAzureLogo ? (footer.leftText || "Microsoft Azure") : footer.leftText;
  if (leftText || footer.showAzureLogo) {
    slide.addText(leftText || "Microsoft Azure", {
      x: m,
      y,
      w: 2.2,
      h: 0.22,
      fontSize: 9,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || "605E5C",
      align: "left",
      margin: 0,
    });
  }

  if (footer.rightText) {
    slide.addText(footer.rightText, {
      x: theme.slide_size.w - m - 3.2,
      y,
      w: 3.2,
      h: 0.22,
      fontSize: 9,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || "605E5C",
      align: "right",
      margin: 0,
    });
  }
}

module.exports = async function azureArchitecture(pres, theme, content = {}) {
  const slide = S.newSlide(pres, theme);
  S.applyMotif(slide, pres, theme);

  if (content.title) {
    S.applyTitle(slide, content.title, theme, { fontSize: Math.min(theme.type_scale.title_pt || 28, 28) });
  }
  if (content.subtitle) {
    slide.addText(content.subtitle, {
      x: theme.spacing.margin_in,
      y: (theme.spacing.margin_in || 0.5) + 0.72,
      w: theme.slide_size.w - (theme.spacing.margin_in || 0.5) * 2,
      h: 0.3,
      fontSize: theme.type_scale.caption_pt + 1,
      fontFace: theme.fonts.body,
      color: theme.colors.subtle_text || theme.colors.foreground,
      align: "left",
      margin: 0,
    });
  }

  const nodes = content.nodes || [];
  const services = new Set(nodes.map((n) => n.service).filter(Boolean));
  const icons = new Map();
  for (const service of services) {
    icons.set(service, await renderAzure(service, { sizePx: 144 }));
  }

  for (const group of content.groups || []) drawGroup(slide, pres, theme, group);

  const boxes = new Map();
  for (const node of nodes) {
    const box = nodeBox(node);
    boxes.set(node.id, box);
    warnIfOutOfBounds(node, box, theme);
  }

  for (const edge of content.edges || []) drawEdge(slide, pres, theme, edge, boxes);

  for (const node of nodes) {
    const iconData = icons.get(node.service);
    drawNode(slide, pres, theme, node, boxes.get(node.id), iconData);
  }

  if (content.footer) drawFooter(slide, theme, content.footer);

  return slide;
};
