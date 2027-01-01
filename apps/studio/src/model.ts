import type { CommentThreadComment } from "@kilnui/react/porcelain";
import type { Design, Piece } from "./Pieces";
import type { Section, Placement } from "./Screen";

import type { Explanation, Sketch } from "../server/schema.ts";
import { sample } from "./explanation.ts";
export type Kind = "folio" | "coast" | "agent" | "explain";
export type Device = "desktop" | "mobile";
export type User = { id: string; name: string; email: string };
export type Access = { id: string; client: string; used: number | null };
export type Thread = {
  anchor?: { x: number; y: number; region: string };
  comments: CommentThreadComment[];
  resolved: boolean;
  at: Device;
};
export type Threads = Record<string, Thread>;
export type Revision = {
  id: number;
  design: Design;
  reason: "Approved" | "Saved";
  threads: Threads;
  dark: boolean;
  sdk: string;
  created: number;
};
export type Direction = {
  // Duplicated starter tiles still render through the original template.
  template?: number;
  treatments?: Partial<Record<Piece, number>>;
  name: string;
  placements: Placement[];
  parents: number[];
  note?: string;
};
export type Request = {
  id: string;
  status: "waiting" | "acknowledged" | "ready" | "failed";
  message?: string;
  first?: number;
  planned?: string[];
  design: Design;
  threads: Threads;
  prompt: string;
  locks: Piece[];
  regions: string[];
  target?: string;
  references?: number[];
};
export type CanvasPosition = { x: number; y: number; group?: string };
export type Project = {
  history?: { undo: boolean; redo: boolean };
  canvas?: Record<string, CanvasPosition>;
  explanation?: Explanation;
  sketch?: Sketch;
  finals?: Record<number, number>;
  key: string;
  projectId: string;
  seq: number;
  name: string;
  screen: string;
  kind: Kind;
  design: Design;
  defaultTheme: string;
  overrides: Record<number, string>;
  variations?: Record<number, Design["elements"]>;
  kept: number[];
  pick: number[];
  draftThreads: Threads;
  notes: Record<string, Threads>;
  versions: Revision[];
  approved: number | null;
  locks: Piece[];
  agent: "T3 Code" | "Claude Code" | "Codex" | "Other MCP client";
  request: string;
  task?: Request;
  sections: Section[];
  directions: Direction[];
  frozen: string[];
  issues: { name: string; message: string }[];
};
export type WorkspaceData = {
  assistant?: string;
  updated: Record<string, number>;
  user: User;
  boards: Project[];
  access: Record<string, Access[]>;
};
export type NewBoard = {
  name: string;
  kind: Kind | "buttons" | "subscriptions";
  explanation?: Explanation;
  theme: string;
  screen: string;
  projectId?: string;
};
export const layouts: Record<Kind, string[]> = {
  folio: [
    "Performance",
    "Holdings",
    "Allocation",
    "Monthly growth",
    "At a glance",
    "Benchmark",
    "Accounts",
    "Digest",
  ],
  coast: ["First light", "Island", "Manifesto", "Panorama", "The journal", "After dark", "Centered", "Diptych"],
  agent: [],
  explain: ["Explanation"],
};
export const namesOf = (p: Project) => [...layouts[p.kind], ...p.directions.map((d) => d.name)];
const original = (p: Project, index: number): Direction | undefined =>
  p.directions[index - layouts[p.kind].length];
export const templateIndex = (p: Project, index: number) => original(p, index)?.template ?? index;
export const templateDesign = (p: Project, d: Design) => {
  const primary = templateIndex(p, d.primary);
  return { ...d, primary, secondary: d.combined ? templateIndex(p, d.secondary) : fallback(p.kind, primary) };
};
export const direction = (p: Project, index: number): Direction | undefined => {
  const item = original(p, index);
  return item?.template === undefined ? item : undefined;
};
export const letter = (i: number): string =>
  (i >= 26 ? letter(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));
export const fallback = (kind: Kind, i: number) =>
  kind === "explain" || i >= layouts[kind].length ? i : kind === "coast" ? 8 : i === 1 ? 0 : 1;
export const keyOf = (d: Design) =>
  d.primary +
  "-" +
  d.secondary +
  (d.combined ? "-combined" : "") +
  (d.mix ?? []).map((x) => "/" + x.from + ":" + x.id).join("");
// Boards saved before the two-zone canvas have one active approval.
export function finalIds(p: Project): Record<number, number> {
  if (p.finals) return p.finals;
  const saved = p.versions.find((v) => v.id === p.approved);
  return saved ? { [saved.design.primary]: saved.id } : {};
}

export const themeFor = (p: Project, index: number) => p.overrides[index] ?? p.defaultTheme;
// Templates share one treatment by default. A board with an explicit agent treatment
// keeps a separate set for each layout. A user lock always takes precedence.
export function alternative(p: Project, index: number): Design {
  const elements = { ...(p.variations?.[index] ?? p.design.elements) };
  for (const slot of p.locks) elements[slot] = p.design.elements[slot];
  return {
    ...p.design,
    elements,
    theme: themeFor(p, index),
    combined: false,
    mix: undefined,
    primary: index,
    secondary: fallback(p.kind, index),
  };
}
export function placements(p: Project, d = p.design) {
  const lead = direction(p, d.primary)?.placements ?? [];
  if (!d.combined || !lead.length) return lead;
  if (d.mix?.length)
    return d.mix.flatMap((x) => direction(p, x.from)?.placements.filter((s) => s.id === x.id) ?? []);
  const rest = direction(p, d.secondary)?.placements ?? [];
  return [lead[0], ...rest.filter((s) => s.id !== lead[0].id)];
}
export function sectionsFor(p: Project, d = p.design) {
  return placements(p, d).map((s) => ({ ...p.sections.find((x) => x.id === s.id)!, ...s }));
}
// A section inherits its group's lock. Mixed drafts can contain a child on its
// own, so only follow parents actually present in the current layout.
export function isFrozen(p: Project, id: string) {
  const frozen = new Set<string>();
  for (const item of placements(p)) {
    if (p.frozen.includes(item.id) || (item.parent && frozen.has(item.parent))) frozen.add(item.id);
  }
  return frozen.has(id);
}
export function titleOf(p: Project, d = p.design) {
  const names = namesOf(p);
  const { primary: a, secondary: b } = d;
  if (!names.length) return p.screen;
  return d.combined
    ? letter(a) + " + " + letter(b) + " · " + names[a] + " and " + names[b]
    : letter(a) + " · " + names[a];
}
export function makeBoard(key: string, values: NewBoard): Project {
  const { name, theme, screen } = values;
  const kind = values.kind === "buttons" || values.kind === "subscriptions" ? "agent" : values.kind;
  const finance = kind === "folio",
    custom = kind === "agent";
  return {
    defaultTheme: theme,
    overrides: {},
    key,
    projectId: values.projectId ?? key,
    seq: 0,
    name,
    kind,
    screen,
    ...(kind === "explain" ? { explanation: values.explanation ?? sample } : {}),
    design: {
      project: name,
      primary: 0,
      secondary: fallback(kind, 0),
      theme,
      elements: {
        Button: { label: custom ? "Continue" : finance ? "Statement" : "View dates", choice: 1 },
        Input: { label: custom ? "Search" : finance ? "Find an asset" : "Search the guide", choice: 0 },
        Badge: { label: custom ? "New" : finance ? "Personal" : "June 2027", choice: 0 },
      },
    },
    kept: [],
    pick: custom ? [] : [0],
    draftThreads: {},
    notes: {},
    versions: [],
    approved: null,
    locks: [],
    agent: "T3 Code",
    request: "",
    sections: [],
    directions: [],
    frozen: [],
    issues: [],
  };
}
export type Changes = Partial<
  Pick<
    Project,
    | "canvas"
    | "explanation"
    | "sketch"
    | "defaultTheme"
    | "pick"
    | "kept"
    | "design"
    | "draftThreads"
    | "locks"
    | "agent"
    | "request"
    | "frozen"
  >
>;
export function apply(p: Project, patch: Changes): Project {
  const next = { ...p, ...patch };
  if (patch.pick?.length && !patch.design) {
    next.design = alternative(p, patch.pick.at(-1)!);
  }
  if (p.variations && patch.design && !patch.design.combined) {
    next.variations = { ...p.variations, [patch.design.primary]: patch.design.elements };
  }
  if (patch.defaultTheme) {
    next.overrides = {};
    next.design = { ...next.design, theme: patch.defaultTheme };
  } else if (patch.design && !patch.design.combined && patch.design.theme !== themeFor(p, patch.design.primary)) {
    next.overrides = { ...p.overrides, [patch.design.primary]: patch.design.theme };
  }
  if (keyOf(next.design) !== keyOf(p.design)) {
    next.notes = { ...p.notes, [keyOf(p.design)]: p.draftThreads };
    next.draftThreads = patch.draftThreads ?? next.notes[keyOf(next.design)] ?? {};
  }
  return next;
}
