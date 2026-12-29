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
export const client = z.enum(["Claude Code", "Codex", "Other MCP client"]);
export const board = z.strictObject({
  name: label,
  kind: z.enum(["agent", "folio", "coast", "buttons"]),
  screen: label,
  theme,
  projectId: z.uuid().optional(),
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
export const changes = z
  .strictObject({
    design,
    defaultTheme: theme,
    pick: indices.refine((a) => a.length > 0 && a.length <= 2),
    kept: indices,
    draftThreads: threads,
    locks: z.array(piece).max(3),
    agent: client,
    request: z.string().max(4000),
    frozen: z.array(id).max(20),
  })
  .partial();
export const operation = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("patch"), changes }),
  z.strictObject({ action: z.literal("snapshot"), dark: z.boolean(), approve: z.boolean() }),
  z.strictObject({ action: z.literal("request"), prompt: z.string().trim().max(4000) }),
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
  ]),
  title: label,
  description: text.optional(),
  rows: z
    .array(z.strictObject({ label, value: z.string().max(800) }))
    .min(1)
    .max(30)
    .optional()
    .describe("List/Table label + value, FAQ question + answer or form label + placeholder"),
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
    .describe("Numbers for charts, KPI row or progress percentages"),
  controls: z.array(piece).max(3).optional().describe("Editable element slots, each at most once in this section"),
  actionMessage: text.optional(),
});
export const layout = z.strictObject({
  name: z.string().trim().min(1).max(60),
  placements: z
    .array(
      z.strictObject({
        id,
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
