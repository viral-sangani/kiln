import type { Explanation } from "../server/schema.ts";

export function edgeLabels(doc: Explanation) {
  const labels = new Map(doc.edges?.map((e) => [e.id, e.label]));
  for (const c of doc.charts ?? []) {
    const total = c.points.reduce((sum, p) => sum + (p.weight ?? 0), 0);
    for (const p of c.points)
      if (p.edge && total && p.weight !== undefined) {
        const label = labels.get(p.edge);
        labels.set(p.edge, (label ? label + " · " : "") + Math.round((1000 * p.weight) / total) / 10 + "%");
      }
  }
  return labels;
}

/** Stable IDs are shared by drawing objects, chart points, agent input and questions. */
export function objects(doc: Explanation) {
  const labels = new Map<string, string>();
  for (const n of doc.nodes ?? []) labels.set(n.id, n.label);
  const edges = edgeLabels(doc);
  for (const e of doc.edges ?? [])
    labels.set(e.id, edges.get(e.id) ?? labels.get(e.from) + " → " + labels.get(e.to));
  for (const chart of doc.charts ?? []) {
    labels.set(chart.id, chart.title);
    for (const point of chart.points)
      labels.set(point.id, point.label + " · " + point.value + (chart.unit ? " " + chart.unit : ""));
  }
  return labels;
}

export function weightedMean(points: { weight?: number; value: number }[]) {
  const weight = points.reduce((sum, p) => sum + (p.weight ?? 0), 0);
  return weight ? points.reduce((sum, p) => sum + p.value * p.weight!, 0) / weight : undefined;
}

export const sample: Explanation = {
  title: "Why is the second request faster?",
  caption: "Example data",
  nodes: [
    { id: "browser", label: "Browser", icon: "browser", tone: "gold" },
    { id: "cache", label: "Edge cache", icon: "database", tone: "violet" },
    { id: "copy", label: "Serve copy", icon: "bolt", tone: "green" },
    { id: "origin", label: "Fetch origin", icon: "server", tone: "orange" },
  ],
  edges: [
    { id: "request", from: "browser", to: "cache", label: "Request" },
    { id: "hit", from: "cache", to: "copy", label: "Hit", tone: "green" },
    { id: "miss", from: "cache", to: "origin", label: "Miss", tone: "orange" },
  ],
  charts: [
    {
      id: "time",
      type: "bar",
      title: "Response time",
      unit: "ms",
      points: [
        { id: "fast", label: "Cache hit", value: 20, weight: 80, edge: "hit", tone: "green" },
        { id: "slow", label: "Cache miss", value: 400, weight: 20, edge: "miss", tone: "orange" },
      ],
    },
  ],
};
