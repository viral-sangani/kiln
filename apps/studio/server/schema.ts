import { z } from "zod";
import { knownTheme } from "./source.ts";
import type { CommentThreadComment } from "@kilnui/react/porcelain";

export const id = z
  .string()
  .regex(/^[a-z][a-z0-9-]{0,47}$/)
  .refine((v) => v !== "constructor", "Choose a different id");
const label = z.string().trim().min(1).max(100);
const text = z.string().trim().min(1).max(1600);
export const theme = z.string().refine(knownTheme, "Use a theme id returned by kiln_board");
export const index = z.int().min(0).max(95);
const indices = z
  .array(index)
  .max(96)
  .refine((a) => new Set(a).size === a.length, "Remove duplicate indices");
const piece = z.enum(["Button", "Input", "Badge"]);
const choice = z.strictObject({ label: z.string().trim().min(1).max(64), choice: z.int().min(0).max(7) });
export const elements = z.strictObject({ Button: choice, Input: choice, Badge: choice });
export const client = z.enum(["T3 Code", "Claude Code", "Codex", "Other MCP client"]);
const tone = z.enum(["blue", "green", "violet", "orange", "gold"]).optional();
const object = { id, tone };
const node = z.strictObject({
  ...object,
  label: label.max(48),
  icon: z
    .enum([
      "browser",
      "server",
      "database",
      "bolt",
      "cloud",
      "person",
      "file",
      "box",
      "code",
      "mail",
      "lock",
      "cpu",
    ])
    .optional(),
});
const edge = z.strictObject({ ...object, from: id, to: id, label: label.max(36).optional() });
const point = z.strictObject({
  ...object,
  label: label.max(40),
  value: z.number().min(-1e12).max(1e12),
  edge: id.optional().describe("Show the point's share of chart weight on this diagram edge."),
  weight: z
    .number()
    .min(0)
    .max(1e12)
    .optional()
    .describe("Supply weights for every point to show a weighted average."),
});
export const explanation = z
  .strictObject({
    title: label,
    caption: label.optional(),
    nodes: z.array(node).min(1).max(40).optional(),
    edges: z.array(edge).max(72).optional(),
    charts: z
      .array(
        z.strictObject({
          id,
          title: label,
          type: z.enum(["bar", "line"]),
          unit: label.max(12).optional(),
          points: z.array(point).min(1).max(32),
        }),
      )
      .min(1)
      .max(6)
      .optional(),
  })
  .superRefine((doc, ctx) => {
    const problem = (message: string) => ctx.addIssue({ code: "custom", message });
    if (!doc.nodes && !doc.charts) problem("Supply nodes, charts or both.");
    const nodes = new Set(doc.nodes?.map((n) => n.id));
    const seen = new Set<string>();
    for (const item of [
      ...(doc.nodes ?? []),
      ...(doc.edges ?? []),
      ...(doc.charts ?? []).flatMap((c) => [c, ...c.points]),
    ]) {
      if (seen.has(item.id)) problem("Duplicate object id " + item.id);
      seen.add(item.id);
    }
    for (const e of doc.edges ?? []) {
      if (!nodes.has(e.from) || !nodes.has(e.to) || e.from === e.to)
        problem("Connect two different nodes for " + e.id);
    }
    const links = new Set<string>();
    for (const chart of doc.charts ?? []) {
      for (const p of chart.points)
        if (p.edge) {
          if (links.has(p.edge) || p.weight === undefined || !doc.edges?.some((e) => e.id === p.edge))
            problem("Link a weighted point to a unique, existing edge.");
          links.add(p.edge);
        }
      if (chart.type === "line" && chart.points.length < 2) problem("A line needs at least two points.");
      if (
        chart.points.some((p) => p.weight !== undefined) &&
        (chart.points.some((p) => p.weight === undefined) || !chart.points.some((p) => p.weight))
      )
        problem("Supply all weights and at least one positive weight.");
    }
  });
export type Explanation = z.infer<typeof explanation>;
const coord = z.number().min(-100000).max(100000);
const sketch = z.strictObject({
  offsets: z.record(id, z.strictObject({ x: coord, y: coord })),
  strokes: z.array(z.array(z.array(coord).length(2)).min(1).max(800)).max(100),
  vertical: z.boolean(),
});
export type Sketch = z.infer<typeof sketch>;

export const board = z.strictObject({
  name: label,
  kind: z.enum(["agent", "folio", "coast", "buttons", "subscriptions", "explain"]),
  screen: label,
  theme,
  projectId: z.uuid().optional(),
  explanation: explanation.optional(),
});
const comment = (depth: number): z.ZodType<CommentThreadComment> =>
  z.strictObject({
    id: label,
    author: z.strictObject({ id: label, name: label }),
    body: z.string().max(12000),
    createdAt: label,
    deleted: z.boolean().optional(),
    edited: z.boolean().optional(),
    reactions: z
      .array(z.strictObject({ id: label, users: z.array(label).max(32) }))
      .max(48)
      .optional(),
    replies: depth
      ? z
          .array(comment(depth - 1))
          .max(100)
          .optional()
      : z.array(z.never()).length(0).optional(),
  });
const safeKey = z
  .string()
  .min(1)
  .max(80)
  .refine((k) => !Object.hasOwn(Object.prototype, k));
const threads = z.record(
  safeKey,
  z.strictObject({
    at: z.enum(["desktop", "mobile"]),
    anchor: z
      .strictObject({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), region: safeKey })
      .optional(),
    resolved: z.boolean(),
    comments: z.array(comment(10)).max(100),
  }),
);
const design = z.strictObject({
  project: label,
  theme,
  primary: index,
  secondary: index,
  combined: z.boolean().optional(),
  mix: z
    .array(z.strictObject({ id, from: index }))
    .min(1)
    .max(16)
    .optional(),
  elements,
});
const position = z.strictObject({
  x: z.number().min(-100000).max(100000),
  y: z.number().min(-100000).max(100000),
  group: z.string().trim().min(1).max(60).optional(),
});
export const changes = z
  .strictObject({
    design,
    defaultTheme: theme,
    pick: indices.refine((a) => a.length > 0 && a.length <= 2),
    kept: indices,
    canvas: z.record(z.string().regex(/^(?:[0-9]|[1-8][0-9]|9[0-5])$/), position),
    draftThreads: threads,
    sketch,
    explanation,
    locks: z.array(piece).max(3),
    agent: client,
    request: z.string().max(4000),
    frozen: z.array(id).max(20),
  })
  .partial();
export const operation = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("patch"), changes }),
  z.strictObject({ action: z.literal("snapshot"), dark: z.boolean(), approve: z.boolean() }),
  z.strictObject({ action: z.literal("branch"), index }),
  z.strictObject({ action: z.literal("undo") }),
  z.strictObject({ action: z.literal("redo") }),
  z.strictObject({ action: z.literal("moveZone"), index, final: z.boolean(), dark: z.boolean() }),
  z.strictObject({
    action: z.literal("request"),
    prompt: z.string().trim().min(1).max(4000),
    layout: index.optional(),
    target: z.string().min(1).max(80).optional(),
  }),
  z.strictObject({ action: z.literal("cancel") }),
]);
export const mutation = z.strictObject({ seq: z.int().nonnegative(), operation });
export const section = z.strictObject({
  id: id.describe("Permanent region ID, for example revenue-trend. Reuse existing IDs by reference only."),
  type: z.enum([
    "Controls",
    "Heading",
    "HeroSection",
    "Card",
    "KpiRow",
    "LineChart",
    "BarChart",
    "List",
    "Checklist",
    "Settings",
    "Progress",
    "FaqSection",
    "Form",
    "Table",
    "EmptyState",
    "Group",
    "Navigation",
    "Sidebar",
    "PageHeader",
    "RecordsTable",
    "Activity",
    "PieChart",
    "Gauge",
    "FunnelChart",
    "Text",
    "CatalogExample",
  ]),
  title: label,
  description: text.optional(),
  slug: z
    .string()
    .trim()
    .max(96)
    .regex(/^[a-z0-9-]+$/)
    .optional()
    .describe("CatalogExample only. Use a Kiln catalog slug, for example records-table."),
  // A tuple emits an array of schemas in "items", which some MCP clients
  // reject for the entire tool. Advertise one item type and an exact length.
  columns: z
    .array(label)
    .length(2)
    .transform(([name, value]): [string, string] => [name, value])
    .optional()
    .describe("Optional label and value column titles for RecordsTable."),
  rows: z
    .array(z.strictObject({ label, value: z.string().max(800) }))
    .min(1)
    .max(30)
    .optional()
    .describe(
      "List, Table, RecordsTable and Activity use label + value. Navigation and Sidebar use label + target section ID. FAQs use question + answer, forms use label + placeholder.",
    ),
  points: z
    .array(
      z.strictObject({
        label,
        value: z.number().min(-1e14).max(1e14),
        delta: z.number().min(-1e6).max(1e6).optional(),
      }),
    )
    .min(1)
    .max(60)
    .optional()
    .describe(
      "Numbers for charts and KPIs. Gauge and Progress take percentages from 0 to 100. PieChart and FunnelChart take nonnegative values.",
    ),
  controls: z
    .array(piece)
    .max(3)
    .optional()
    .describe("Editable element slots, each at most once in this section"),
  actionMessage: text.optional(),
});
export const layout = z.strictObject({
  position: position
    .optional()
    .describe(
      "Optional initial canvas location for this new direction, in desktop pixels. Frames are 672 x 465. Omit for auto-placement.",
    ),
  name: z.string().trim().min(1).max(60),
  placements: z
    .array(
      z.strictObject({
        id,
        parent: id
          .optional()
          .describe("Nest in a Group already placed in this direction. Up to three ancestor groups."),
        layout: z
          .enum(["grid", "stack", "split", "sidebar"])
          .optional()
          .describe(
            "Group only. Grid respects child widths, stack uses full rows, split uses pairs, sidebar places the first child beside the remaining stack.",
          ),
        hideTitle: z
          .boolean()
          .optional()
          .describe("Group only. Give a structural group an accessible name without a visible heading."),
        density: z
          .enum(["compact", "regular", "relaxed"])
          .optional()
          .describe("Padding and control size. Inherited by children."),
        spacing: z
          .enum(["tight", "normal", "wide"])
          .optional()
          .describe("Space between items. Inherited by children."),
        typography: z
          .enum(["compact", "body", "display", "editorial", "mono"])
          .optional()
          .describe("Type treatment, inherited by children."),
        width: z.enum(["full", "half", "third", "wide"]).optional(),
        surface: z.enum(["plain", "tint", "panel"]).optional(),
        align: z.enum(["center", "start"]).optional(),
      }),
    )
    .min(1)
    .max(16),
  treatments: z
    .strictObject({
      Button: z
        .int()
        .min(0)
        .max(7)
        .describe("0 Ink, 1 Arrow, 2 Raised, 3 Signal, 4 Metal, 5 Outline, 6 Compact, 7 Text"),
      Badge: z
        .int()
        .min(0)
        .max(7)
        .describe("0 Dot, 1 Quiet, 2 Marked, 3 Solid, 4 Compact, 5 Verified, 6 Featured, 7 Minimal"),
      Input: z
        .int()
        .min(0)
        .max(7)
        .describe("0 Search, 1 Plain, 2 Filled, 3 Clearable, 4 Contact, 5 Location, 6 Large, 7 Shortcut"),
    })
    .partial()
    .optional()
    .describe("Vary rendered controls independently of layout and theme."),
  parents: indices.optional().describe("Zero-based indices of originals used"),
  note: text.optional(),
});
export const publish = {
  board: z.uuid(),
  batch: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,70}$/)
    .describe("Unique retry key. Reuse only for identical payloads."),
  sections: z
    .array(section)
    .max(64)
    .describe("New immutable content shared by ID across directions. Pass [] to reuse existing sections."),
  directions: z.array(layout).min(1).max(8),
  complete: z
    .boolean()
    .optional()
    .describe("For a request with multiple batches, send false until the final batch (default true)."),
  requestId: z
    .uuid()
    .optional()
    .describe("Include for a revision. The board must still have the same active request."),
  labels: z
    .strictObject({ Button: label.max(32), Badge: label.max(32), Input: label.max(32) })
    .partial()
    .optional()
    .describe("Initial labels for a blank board only."),
};
export const publishSchema = z.strictObject(publish);
export type Batch = z.infer<typeof publishSchema>;
export type Operation = z.infer<typeof operation>;
