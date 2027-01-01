import { Buffer } from "node:buffer";
import { namesOf, themeFor, type Project } from "../src/model.ts";
import type { Operation } from "./schema.ts";
import type { Store } from "./store.ts";

// Server-owned inverses, kept out of workspace responses. A restore never rewinds
// the sequence, the published source, saved revisions, agent requests or credentials.
const draft = ["pick", "design", "overrides", "variations", "draftThreads", "notes"] as const;
type Field =
  | (typeof draft)[number]
  | "canvas"
  | "sketch"
  | "explanation"
  | "frozen"
  | "locks"
  | "kept"
  | "defaultTheme"
  | "directions"
  | "approved"
  | "finals";
type Entry = { fields: Field[]; values: Partial<Project>; copy?: number };
type History = { undo: Entry[]; redo: Entry[] };

function capture(p: Project, fields: Field[], copy?: number): Entry {
  return { fields, values: Object.fromEntries(fields.map((k) => [k, p[k]])), copy };
}

function read(db: Store, p: Project): History {
  const row = db.db.prepare("SELECT entries FROM canvas_history WHERE board=?").get(p.key);
  return row ? JSON.parse(String(row.entries)) : { undo: [], redo: [] };
}

function write(db: Store, p: Project, h: History) {
  // Limit storage even on a board with large discussion threads. Trim the
  // far ends, never skip an intermediate step to reach an older edit.
  let text = JSON.stringify(h);
  while (h.undo.length + h.redo.length > 50 || Buffer.byteLength(text) > 1024 * 1024) {
    if (h.undo.length >= h.redo.length) h.undo.shift();
    else h.redo.shift();
    text = JSON.stringify(h);
  }
  if (!h.undo.length && !h.redo.length) {
    db.db.prepare("DELETE FROM canvas_history WHERE board=?").run(p.key);
    delete p.history;
    return;
  }
  db.db.prepare("INSERT OR REPLACE INTO canvas_history(board,entries) VALUES(?,?)").run(p.key, text);
  p.history = { undo: !!h.undo.length, redo: !!h.redo.length };
}

// Fresh agent content can reference a copy, add positions or reply inside a
// local comment. Never roll it back along with a previous owner edit.
export function clearHistory(db: Store, p: Project) {
  if (p.history) write(db, p, { undo: [], redo: [] });
}

export function restore(db: Store, p: Project, action: "undo" | "redo") {
  const h = read(db, p);
  const entry = h[action].pop();
  if (!entry) return p;
  h[action === "undo" ? "redo" : "undo"].push(capture(p, entry.fields, entry.copy));
  // A missing field was absent in the original, e.g. the first drag.
  for (const field of entry.fields) delete (p as Partial<Project>)[field];
  Object.assign(p, entry.values);
  write(db, p, h);
  return db.save(p);
}

export function record(db: Store, before: Project, p: Project, op: Operation) {
  const fields = new Set<Field>();
  const includeDraft = () => draft.forEach((k) => fields.add(k));
  let copy: number | undefined;
  if (op.action === "branch") {
    includeDraft();
    fields.add("directions");
    copy = namesOf(before).length;
  } else if (op.action === "moveZone" || (op.action === "snapshot" && op.approve)) {
    fields.add("canvas");
    fields.add("finals");
    fields.add("approved");
  } else if (op.action === "patch") {
    const c = op.changes;
    for (const k of ["canvas", "sketch", "explanation", "frozen", "locks", "kept", "defaultTheme"] as const)
      if (c[k] !== undefined) fields.add(k);
    // Selecting a preview, panning or opening a pin should never spend a step.
    if (
      c.draftThreads ||
      c.defaultTheme ||
      (c.design && (!c.pick || c.design.theme !== themeFor(before, c.design.primary)))
    )
      includeDraft();
  }
  const saved = p.versions.length !== before.versions.length || op.action === "request";
  if (!fields.size && !saved) return;
  const h = read(db, p);
  if (saved) {
    // Copies referenced by a version or a submitted request must remain
    // addressable. The approval itself can still be undone and redone.
    const last = Math.max(...p.pick, p.design.primary, p.design.combined ? p.design.secondary : -1);
    const boundary = h.undo.findLastIndex((e) => e.copy !== undefined && e.copy <= last);
    if (boundary >= 0) h.undo.splice(0, boundary + 1);
  }
  const keys = [...fields];
  const entry = capture(before, keys, copy);
  if (keys.length && JSON.stringify(entry.values) !== JSON.stringify(capture(p, keys).values)) {
    h.undo.push(entry);
    h.redo = [];
  }
  write(db, p, h);
}
