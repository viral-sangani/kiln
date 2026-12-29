import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import {
  apply,
  direction,
  fallback,
  keyOf,
  namesOf,
  placements,
  sectionsFor,
  type Project,
  type Revision,
} from "../src/model.ts";
import { handoff, sdk } from "./source.ts";
import { hash, requireThat, type Store } from "./store.ts";
import type { Batch, Operation } from "./schema.ts";

export const pending = (p: Project) => p.task?.status === "waiting" || p.task?.status === "acknowledged";

// Only the authenticated browser can enter this path. The agent can append but never replace a design or approve one.
export function edit(db: Store, p: Project, seq: number, op: Operation) {
  requireThat(p.seq === seq, "The board changed in another window. Review the latest version and retry.", 409);
  const names = namesOf(p);
  if (op.action === "patch") {
    const next = apply(p, op.changes);
    const d = next.design;
    requireThat(d.project === p.name && [...next.pick, ...next.kept].every((n) => names[n]), "Unknown layout.");
    if (d.mix)
      requireThat(
        d.combined &&
          new Set(d.mix.map((x) => x.id)).size === d.mix.length &&
          d.mix.every(
            (x) =>
              [d.primary, d.secondary].includes(x.from) &&
              direction(p, x.from)?.placements.some((s) => s.id === x.id),
          ),
        "Choose unique sections from the two selected directions.",
      );
    if (names.length) {
      requireThat(names[d.primary] && next.pick.includes(d.primary), "Choose a layout on this board.");
      const custom = !!direction(p, d.primary);
      if (d.combined)
        requireThat(
          names[d.secondary] && !!direction(p, d.secondary) === custom && d.secondary !== d.primary,
          "Choose two compatible layouts.",
        );
      else requireThat(d.secondary === fallback(p.kind, d.primary), "Invalid secondary section.");
    } else requireThat(!d.primary && !d.secondary && !d.combined, "Publish a layout first.");
    for (const slot of p.locks)
      requireThat(
        isDeepStrictEqual(d.elements[slot], p.design.elements[slot]),
        "Unlock " + slot + " before changing it.",
      );
    requireThat(
      next.frozen.every((id) => p.sections.some((s) => s.id === id)),
      "Unknown locked section.",
    );
    return db.save(next);
  }
  if (op.action === "snapshot") {
    requireThat(names.length, "Publish a layout first.");
    const rev: Revision = {
      id: p.versions.length + 1,
      design: p.design,
      threads: p.draftThreads,
      reason: op.approve ? "Approved" : "Saved",
      sdk,
      dark: op.dark,
      created: Date.now(),
    };
    p.versions.push(rev);
    if (op.approve) {
      p.approved = rev.id;
      db.db.prepare("INSERT INTO approvals VALUES(?,?,?)").run(p.key, rev.id, JSON.stringify(handoff(p, rev)));
    }
  } else if (op.action === "request") {
    requireThat(!pending(p), "Cancel the outstanding request first.");
    p.request = op.prompt;
    p.task = {
      id: randomUUID(),
      status: "waiting",
      design: p.design,
      threads: p.draftThreads,
      prompt: op.prompt,
      locks: p.locks,
      regions: p.frozen,
    };
  } else {
    requireThat(p.task, "There is no active request.");
    delete p.task;
  }
  return db.save(p);
}

export function publish(db: Store, p: Project, input: Batch) {
  const digest = hash(JSON.stringify(input));
  const existing = db.db
    .prepare("SELECT hash,response FROM batches WHERE board=? AND batch=?")
    .get(p.key, input.batch);
  if (existing) {
    requireThat(existing.hash === digest, "Batch id already used for different content. Choose a new batch id.");
    return JSON.parse(String(existing.response));
  }
  const start = namesOf(p).length;
  requireThat(
    input.complete !== false || input.requestId,
    "For a multi-batch request provide requestId. Otherwise omit complete.",
  );
  if (input.requestId || pending(p))
    requireThat(pending(p) && input.requestId === p.task?.id, "Check kiln_board and include the current requestId.");
  requireThat(start + input.directions.length <= 96, "Start a new board to explore more designs.");
  if (input.labels) {
    requireThat(!start, "The owner controls labels after the first publish.");
    for (const slot of Object.keys(input.labels) as (keyof typeof input.labels)[]) {
      requireThat(!p.locks.includes(slot), "Cannot change a locked " + slot + ".");
      p.design.elements[slot].label = input.labels[slot]!;
    }
  }
  const library = new Map(p.sections.map((s) => [s.id, s]));
  for (const s of input.sections) {
    requireThat(!library.has(s.id), "Section " + s.id + " already exists. Reuse it or assign a new ID.");
    requireThat(
      input.directions.some((d) => d.placements.some((x) => x.id === s.id)),
      "Unused section " + s.id + ".",
    );
    if (["LineChart", "BarChart", "Progress", "KpiRow"].includes(s.type))
      requireThat(s.points?.length, "Supply points for " + s.id + ".");
    if (s.type === "Controls") requireThat(s.controls?.length, "Supply controls for " + s.id + ".");
    if (s.type.endsWith("Chart")) requireThat(s.points!.length >= 2, "Charts need at least two points.");
    if (s.type === "Progress")
      requireThat(
        s.points!.every((x) => x.value >= 0 && x.value <= 100),
        "Use percentages from 0 to 100.",
      );
    if (["List", "Table", "Settings", "Checklist", "FaqSection", "Form"].includes(s.type))
      requireThat(s.rows?.length, "Supply rows for " + s.id + ".");
    requireThat(new Set(s.controls).size === (s.controls?.length ?? 0), "Duplicate control in " + s.id + ".");
    library.set(s.id, s);
  }
  const locked = placements(p, p.task && input.requestId ? p.task.design : p.design);
  const protectedIds = new Set([...p.frozen, ...(input.requestId ? (p.task?.regions ?? []) : [])]);
  const names = new Set(namesOf(p));
  if (!p.variations && input.directions.some((d) => d.treatments))
    p.variations = Object.fromEntries(namesOf(p).map((_, i) => [i, p.design.elements]));
  for (const d of input.directions) {
    requireThat(!names.has(d.name), "Give each direction a unique name. Already used " + d.name + ".");
    names.add(d.name);
    requireThat(
      (d.parents ?? []).every((i) => i < start),
      "Reference existing parent indices from kiln_board.",
    );
    requireThat(
      new Set(d.placements.map((x) => x.id)).size === d.placements.length,
      "Each section may appear once per direction.",
    );
    for (const x of d.placements) requireThat(library.has(x.id), "Define the missing section " + x.id + ".");
    for (const id of protectedIds) {
      const match = d.placements.find((x) => x.id === id);
      const original = locked.find((x) => x.id === id);
      requireThat(
        match && (!original || isDeepStrictEqual(match, original)),
        "Preserve the locked placement " + id + " exactly.",
      );
    }
    for (const slot of p.locks)
      requireThat(
        d.placements.some((x) => library.get(x.id)?.controls?.includes(slot)),
        "Include locked control " + slot + ".",
      );
    if (p.variations) {
      const elements = { ...p.design.elements };
      for (const slot of Object.keys(d.treatments ?? {}) as (keyof typeof elements)[]) {
        const choice = d.treatments![slot]!;
        requireThat(
          d.placements.some((x) => library.get(x.id)?.controls?.includes(slot)),
          "Include the control " + slot + " for its treatment.",
        );
        requireThat(
          !p.locks.includes(slot) || elements[slot].choice === choice,
          "Preserve the locked " + slot + " treatment.",
        );
        elements[slot] = { ...elements[slot], choice };
      }
      p.variations[names.size - 1] = elements;
    }
    requireThat(
      !p.directions.some(
        (prev) =>
          isDeepStrictEqual(prev.placements, d.placements) &&
          isDeepStrictEqual(prev.treatments ?? {}, d.treatments ?? {}),
      ),
      "Change the arrangement of " + d.name + ". An identical direction exists.",
    );
    p.directions.push({ ...d, parents: d.parents ?? (input.requestId && start ? [p.task!.design.primary] : []) });
  }
  p.sections.push(...input.sections);
  if (!start) {
    p.pick = [0];
    if (p.variations) p.design = { ...p.design, elements: p.variations[0] };
  }
  p.issues = p.issues.filter((issue) => !input.directions.some((d) => d.name === issue.name));
  if (input.requestId && p.task) {
    const original = keyOf(p.task.design);
    const comments = original === keyOf(p.design) ? p.draftThreads : (p.notes[original] ?? p.task.threads);
    // Carry notes only to the same stable region. Removed regions remain on the original.
    for (const [offset, d] of input.directions.entries()) {
      const primary = start + offset;
      const linked = Object.fromEntries(
        Object.entries(comments).filter(([id, t]) => !t.resolved && d.placements.some((x) => x.id === id)),
      );
      if (!start && !offset) p.draftThreads = linked;
      else p.notes[keyOf({ ...p.design, primary, secondary: primary, combined: false, mix: undefined })] = linked;
    }
    p.task = {
      ...p.task,
      status: input.complete === false ? "acknowledged" : "ready",
      first: p.task.first ?? start,
      message: input.directions[0].note,
    };
  }
  db.save(p);
  const result = {
    board: p.key,
    added: input.directions.map((d, i) => ({ index: start + i, name: d.name })),
    total: start + input.directions.length,
  };
  db.db.prepare("INSERT INTO batches VALUES(?,?,?,?)").run(p.key, input.batch, digest, JSON.stringify(result));
  return result;
}

export function context(p: Project) {
  return {
    board: p.key,
    seq: p.seq,
    project: p.name,
    screen: p.screen,
    sdk,
    defaultTheme: p.defaultTheme,
    overrides: p.overrides,
    design: p.design,
    kept: p.kept,
    picks: p.pick,
    chat: p.chat?.slice(-12),
    locks: p.locks,
    frozen: p.frozen,
    request: p.task,
    threads: p.draftThreads,
    approved: p.approved,
    issues: p.issues,
    directions: namesOf(p).map((name, index) => ({ index, name, ...direction(p, index) })),
    activeSections: sectionsFor(p),
    availableSections: p.sections.map(({ id, title, type }) => ({ id, title, type })),
  };
}

export function buttonStudy(board: string): Batch {
  return {
    board,
    batch: "button-study",
    sections: [{ id: "cta", type: "Controls", title: "Main call to action", controls: ["Button"] }],
    labels: { Button: "Start free" },
    directions: ["Ink", "Arrow", "Raised", "Signal", "Metal", "Outline", "Compact", "Text"].map((name, Button) => ({
      name,
      placements: [{ id: "cta" }],
      treatments: { Button },
    })),
  };
}
