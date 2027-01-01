import { edgeLabels, weightedMean } from "./explanation.ts";
import type { Explanation, Sketch } from "../server/schema.ts";
import type { Point } from "./CanvasGeometry";

export type Tone = NonNullable<Explanation["nodes"]>[number]["tone"];
export type Chart = NonNullable<Explanation["charts"]>[number];
export type Box = Point & { width: number; height: number };
export type Anchor = Point & { target: Point };
export const add = (a: Point, b: Point) => ({ x: a.x + b.x, y: a.y + b.y });
export const zero = { x: 0, y: 0 };

// Assign the longest incoming path to each node. Break cycles in input order
// so the same document always opens with the same arrangement.
function layers(doc: Explanation) {
  const remaining = new Set(doc.nodes?.map((n) => n.id));
  const groups: string[][] = [];
  const incoming = new Map(
    [...remaining].map((id) => [id, doc.edges?.filter((e) => e.to === id).map((e) => e.from) ?? []]),
  );
  while (remaining.size) {
    const group = [...remaining].filter((id) => !incoming.get(id)!.some((parent) => remaining.has(parent)));
    if (!group.length) group.push(remaining.values().next().value!);
    groups.push(group);
    for (const id of group) remaining.delete(id);
  }
  return groups;
}

export function splitText(text: string, limit: number) {
  const words = Array.from(text);
  const lines: string[] = [];
  while (words.length) {
    let length = 0,
      end = 0,
      space = 0;
    while (end < words.length && length < limit) {
      const c = words[end];
      length += /[^\u0000-\u00ff]|[MW@]/u.test(c) ? 1.75 : 1;
      end++;
      if (c === " ") space = end;
    }
    if (end < words.length && space > end * 0.55) end = space;
    lines.push(words.splice(0, end).join("").trim());
  }
  return lines;
}

function connector(a: Box, b: Box, vertical: boolean) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const down = vertical ? Math.abs(dy) > a.height : Math.abs(dx) < a.width && Math.abs(dy) > a.height;
  const sx = Math.sign(dx) || 1,
    sy = Math.sign(dy) || 1;
  const x = a.x + (down ? 0 : sx * (a.width / 2 + 8)),
    y = a.y + (down ? sy * (a.height / 2 + 8) : 0);
  const u = b.x - (down ? 0 : sx * (b.width / 2 + 9)),
    v = b.y - (down ? sy * (b.height / 2 + 9) : 0);
  const mx = (x + u) / 2,
    my = (y + v) / 2;
  const path = "M" + x + " " + y + " C" + (down ? [x, my, u, my] : [mx, y, mx, v]).join(" ") + " " + u + " " + v;
  const tip =
    "M" +
    u +
    " " +
    v +
    (down
      ? "m-6 " + -sy * 9 + " l6 " + sy * 9 + " 6 " + -sy * 9
      : "m" + -sx * 9 + " -6 l" + sx * 9 + " 6 " + -sx * 9 + " 6");
  return { path, tip, x: mx, y: my - (!down && Math.abs(dy) < 20 ? 19 : 0) };
}

const format = new Intl.NumberFormat("en", { maximumSignificantDigits: 5 });
export const chartValue = (c: Chart, value: number) => format.format(value) + (c.unit ? " " + c.unit : "");

// Short day labels can fit at phone width. Reserve more space for long units
// and values instead of shrinking every line chart to the desktop layout.
function lineSpacing(c: Chart, vertical: boolean) {
  const lengths = c.points.flatMap((p) => [
    chartValue(c, p.value).length,
    ...splitText(p.label, vertical ? 8 : 12).map((s) => s.length),
  ]);
  return Math.max(vertical ? 64 : 115, Math.max(...lengths) * 9 + 12);
}

export function arrange(doc: Explanation, sketch: Sketch) {
  const { vertical } = sketch;
  const layersOf = layers(doc);
  const count = layersOf.length,
    across = Math.max(1, ...layersOf.map((g) => g.length));
  const nodes = new Map<string, Box>(),
    anchors = new Map<string, Anchor>();
  const height = Math.max(
    100,
    ...(doc.nodes ?? []).map((n) => splitText(n.label, 17).length * 19 + (n.icon ? 71 : 32)),
  );
  const pitch = height + (vertical ? 108 : 52);
  const min = vertical ? 432 : 900;
  const width = Math.max(
    min,
    vertical ? across * 206 + 18 : count * 174 + Math.max(0, count - 1) * 148 + 70,
    ...(doc.charts ?? []).map((c) =>
      c.type === "line" ? c.points.length * lineSpacing(c, vertical) + (vertical ? 30 : 82) : 0,
    ),
  );
  const flowHeight = count ? (vertical ? (count - 1) * pitch + height + 80 : across * pitch + 24) : 0;
  const graphWidth = vertical ? width : Math.max(min, count * 174 + (count - 1) * 148 + 70);
  const margin = (width - graphWidth) / 2;
  for (const [i, group] of layersOf.entries())
    for (const [j, id] of group.entries()) {
      const center = vertical
        ? { x: width / 2 + (j - (group.length - 1) / 2) * 206, y: 40 + height / 2 + i * pitch }
        : {
            x: margin + (count === 1 ? graphWidth / 2 : 124 + (i * (graphWidth - 248)) / (count - 1)),
            y: flowHeight / 2 + (j - (group.length - 1) / 2) * pitch,
          };
      const box = { ...add(center, sketch.offsets[id] ?? zero), width: 174, height };
      nodes.set(id, box);
      anchors.set(id, { x: box.x + 80, y: box.y - height / 2 + 6, target: { x: box.x, y: box.y } });
    }
  const links = edgeLabels(doc);
  const edges = (doc.edges ?? []).map((edge) => {
    const label = links.get(edge.id);
    const line = connector(nodes.get(edge.from)!, nodes.get(edge.to)!, vertical);
    const labels = splitText(label ?? "", 16);
    anchors.set(edge.id, {
      x: line.x + Math.min(62, (label?.length ?? 0) * 4),
      y: line.y - 15 - Math.max(0, labels.length - 1) * 10,
      target: line,
    });
    return { ...edge, ...line, label, labels };
  });
  let bottom = flowHeight;
  const charts = (doc.charts ?? []).map((c) => {
    const y = bottom + 37;
    const lo = Math.min(0, ...c.points.map((p) => p.value)),
      hi = Math.max(0, ...c.points.map((p) => p.value));
    const span = hi - lo || 1;
    const scale = (v: number) => (v - lo) / span;
    const line = c.type === "line",
      tall = vertical ? 186 : 201;
    const narrow = width < 600;
    const header = splitText(c.title, narrow ? 24 : 58);
    const top = y + (header.length - 1) * 21 + (narrow && c.points.some((p) => p.weight) ? 22 : 0);
    const start = narrow ? 142 : 218,
      end = width - (narrow ? 86 : 102);
    const plot = top + 84;
    const inset = line ? Math.max(vertical ? 48 : 76, lineSpacing(c, vertical) / 2 + 10) : 0;
    const base = line ? plot + (1 - scale(0)) * tall : start + scale(0) * (end - start);
    anchors.set(c.id, { x: 27, y: y - 17, target: { x: width / 2, y } });
    let row = top + 21;
    const points = c.points.map((point, i) => {
      const lines = splitText(point.label, line ? (vertical ? 8 : 12) : narrow ? 12 : 19);
      const h = Math.max(43, lines.length * 18 + 16);
      const x = line
        ? inset + (i * (width - 2 * inset)) / (c.points.length - 1)
        : start + scale(point.value) * (end - start);
      const py = line ? plot + (1 - scale(point.value)) * tall : row + h / 2;
      anchors.set(point.id, { x: line ? x : x - 3, y: line ? py - 53 : py - 14, target: { x, y: py } });
      if (!line) row += h;
      return { ...point, x, y: py, lines, h };
    });
    const labelY = plot + tall + 34;
    bottom = line ? labelY + 20 + (Math.max(...points.map((p) => p.lines.length)) - 1) * 18 : row + 25;
    const mean = weightedMean(c.points);
    return { ...c, base, start, end, y, points, mean, bottom, labelY };
  });
  const bbox = { left: 0, top: 0, right: width, bottom };
  const include = (x: number, y: number, r: number) => {
    bbox.left = Math.min(bbox.left, x - r);
    bbox.top = Math.min(bbox.top, y - r);
    bbox.right = Math.max(bbox.right, x + r);
    bbox.bottom = Math.max(bbox.bottom, y + r);
  };
  for (const [id, b] of nodes) if (sketch.offsets[id]) include(b.x, b.y, Math.max(height / 2, 87) + 24);
  for (const stroke of sketch.strokes) for (const [x, y] of stroke) include(x, y, 8);
  return { width, bottom, nodes, edges, charts, anchors, bbox };
}
export type Arrangement = ReturnType<typeof arrange>;
