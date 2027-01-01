import { objects } from "../src/explanation.ts";
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import {
  apply,
  alternative,
  templateIndex,
  direction,
  fallback,
  finalIds,
  isFrozen,
  keyOf,
  namesOf,
  placements,
  sectionsFor,
  type Project,
  type Revision,
} from "../src/model.ts";
import { handoff, sdk, search } from "./source.ts";
import { hash, requireThat, type Store } from "./store.ts";
import { clearHistory, record, restore } from "./history.ts";
import type { Batch, Operation } from "./schema.ts";
import type { Placement, Section } from "../src/Screen";

const catalogSlugs = new Set(search("porcelain", "").map((item) => item.slug));
export const pending = (p: Project) => p.task?.status === "waiting" || p.task?.status === "acknowledged";

export function checkExplanation(before: Project, next: Project) {
  requireThat(next.explanation && next.kind === "explain", "Choose an Explain board.");
  const targets = objects(next.explanation);
  for (const [region, thread] of Object.entries(next.draftThreads)) {
    if (!thread.resolved && thread.comments.some((c) => !c.deleted))
      requireThat(targets.has(region), "Keep the commented object " + region + " or resolve its thread first.");
  }
  if (next.sketch) {
    const nodes = new Set(next.explanation.nodes?.map((n) => n.id));
    for (const id of Object.keys(next.sketch.offsets)) requireThat(nodes.has(id), "Unknown node " + id + ".");
  }
  if (before.explanation) {
    for (const kind of ["nodes", "edges", "charts"] as const) {
      const ids = new Set(next.explanation[kind]?.map((row) => row.id));
      for (const item of before.explanation[kind] ?? [])
        requireThat(!targets.has(item.id) || ids.has(item.id), "Use a fresh ID for a different kind of object.");
    }
  }
}

// Only the authenticated browser can enter this path. The agent can append but never replace a design or approve one.
export function edit(db: Store, p: Project, seq: number, op: Operation) {
  requireThat(p.seq === seq, "The board changed in another window. Review the latest version and retry.", 409);
  if (op.action === "undo" || op.action === "redo") return restore(db, p, op.action);
  if (p.kind === "explain") {
    requireThat(
      op.action === "patch" &&
        Object.keys(op.changes).every((k) => ["explanation", "draftThreads", "sketch"].includes(k)),
      "Use the Explain board controls.",
    );
    const next = apply(p, op.changes);
    checkExplanation(p, next);
    record(db, p, next, op);
    return db.save(next);
  }
  const before = p;
  const save = (next: Project) => {
    record(db, before, next, op);
    return db.save(next);
  };
  const names = namesOf(p);
  if (op.action === "patch") {
    requireThat(!op.changes.sketch && !op.changes.explanation, "Choose an Explain board.");
    const next = apply(p, op.changes);
    const d = next.design;
    if (op.changes.canvas)
      requireThat(
        Object.keys(op.changes.canvas).every((key) => names[Number(key)]),
        "Unknown artboard.",
      );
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
    return save(next);
  }
  if (op.action === "branch") {
    requireThat(names[op.index], "Unknown layout.");
    const index = names.length;
    requireThat(index < 96, "Start a new board to explore more designs.");
    const base = alternative(p, op.index);
    const original = direction(p, op.index);
    let name = names[op.index] + " copy";
    for (let suffix = 2; names.includes(name); suffix++) name = names[op.index] + " copy " + suffix;
    p = {
      ...p,
      directions: [...p.directions],
      overrides: { ...p.overrides },
      variations: p.variations && { ...p.variations },
    };
    p.directions.push({
      ...(original ?? { template: templateIndex(p, op.index), placements: [] }),
      parents: [op.index],
      name,
    });
    p.variations ??= Object.fromEntries(names.map((_, i) => [i, p.design.elements]));
    p.variations[index] = base.elements;
    p.overrides[index] = base.theme;
    return save(apply(p, { pick: [index] }));
  }
  if (op.action === "moveZone") {
    requireThat(names[op.index], "Unknown artboard.");
    const finals = { ...finalIds(p) };
    if (Boolean(finals[op.index]) === op.final) return p;
    // Positions are relative to their zone. Let the destination find a free slot.
    p = { ...p, canvas: p.canvas && { ...p.canvas } };
    if (p.canvas) delete p.canvas[op.index];
    if (!op.final) {
      delete finals[op.index];
      p.finals = finals;
      p.approved = Math.max(0, ...Object.values(finals)) || null;
      return save(p);
    }
    if (p.design.primary !== op.index) p = apply(p, { pick: [op.index] });
  }
  if (op.action === "snapshot" || op.action === "moveZone") {
    const approve = op.action === "moveZone" || op.approve;
    requireThat(names.length, "Publish a layout first.");
    const rev: Revision = {
      id: p.versions.length + 1,
      design: p.design,
      threads: p.draftThreads,
      reason: approve ? "Approved" : "Saved",
      sdk,
      dark: op.dark,
      created: Date.now(),
    };
    p = { ...p, versions: [...p.versions, rev] };
    if (approve) {
      p.finals = { ...finalIds(p), [rev.design.primary]: rev.id };
      p.approved = rev.id;
      db.db.prepare("INSERT INTO approvals VALUES(?,?,?)").run(p.key, rev.id, JSON.stringify(handoff(p, rev)));
    }
  } else if (op.action === "request") {
    requireThat(!pending(p), "Cancel the outstanding request first.");
    if (op.layout !== undefined) {
      requireThat(names[op.layout], "Unknown layout.");
      p = apply(p, { pick: [op.layout] });
    }
    if (op.target) {
      const regions = direction(p, p.design.primary)
        ? placements(p).map((x) => x.id)
        : ["Header", "Lead section", "Second section", "Holdings"];
      requireThat(names.length && regions.includes(op.target), "Unknown region.");
      requireThat(!isFrozen(p, op.target), "Unlock this section or its parent group before varying it.");
    }
    p.request = op.prompt;
    p.task = {
      id: randomUUID(),
      status: "waiting",
      design: p.design,
      threads: p.draftThreads,
      prompt: op.prompt,
      locks: p.locks,
      regions: p.frozen,
      references: p.pick,
      target: op.target,
    };
  } else {
    requireThat(p.task, "There is no active request.");
    delete p.task;
  }
  return save(p);
}

// Parents precede their children in the flat wire format. This makes cycles
// impossible and keeps comments and handoffs addressable by one section ID.
export function validateLayout(items: Placement[], library: ReadonlyMap<string, Section>) {
  const seen = new Set<string>();
  const groups = new Map<string, { depth: number; count: number }>();
  for (const item of items) {
    requireThat(!seen.has(item.id), "Each section may appear once per direction.");
    seen.add(item.id);
    const section = library.get(item.id);
    requireThat(section, "Define the missing section " + item.id + ".");
    let depth = 0;
    if (item.parent) {
      const group = groups.get(item.parent);
      requireThat(group, "Place Group " + item.parent + " before its child " + item.id + ".");
      group.count++;
      depth = group.depth;
    }
    if (section.type === "Group") {
      requireThat(depth < 3, "Use at most three nested groups.");
      groups.set(item.id, { depth: depth + 1, count: 0 });
    } else {
      requireThat(
        item.layout === undefined && item.hideTitle === undefined,
        "Only Group accepts layout and hideTitle.",
      );
    }
  }
  for (const [id, group] of groups) {
    requireThat(group.count, "Place at least one child in Group " + id + ".");
    if (items.find((item) => item.id === id)?.layout === "sidebar")
      requireThat(group.count >= 2, "A sidebar layout needs a rail and content in Group " + id + ".");
  }
}

export function publish(db: Store, p: Project, input: Batch) {
  requireThat(p.kind !== "explain", "Use kiln_explain for explanations.");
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
    requireThat(
      pending(p) && input.requestId === p.task?.id,
      "Check kiln_board and include the current requestId.",
    );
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
    if (s.type === "CatalogExample")
      requireThat(s.slug && catalogSlugs.has(s.slug), "Choose a catalog slug from kiln_catalog.");
    else requireThat(s.slug === undefined, "Only CatalogExample accepts a slug.");
    requireThat(!library.has(s.id), "Section " + s.id + " already exists. Reuse it or assign a new ID.");
    requireThat(
      input.directions.some((d) => d.placements.some((x) => x.id === s.id)),
      "Unused section " + s.id + ".",
    );
    if (s.columns) requireThat(s.type === "RecordsTable", "Only RecordsTable accepts columns.");
    if (s.type.endsWith("Chart") || ["Progress", "Gauge", "KpiRow"].includes(s.type))
      requireThat(s.points?.length, "Supply points for " + s.id + ".");
    if (s.type === "Controls") requireThat(s.controls?.length, "Supply controls for " + s.id + ".");
    if (s.type.endsWith("Chart")) requireThat(s.points!.length >= 2, "Charts need at least two points.");
    if (s.type === "PieChart" || s.type === "FunnelChart")
      requireThat(
        s.points!.every((point) => point.value >= 0),
        "Use nonnegative values in " + s.id + ".",
      );
    if (s.type === "Progress" || s.type === "Gauge")
      requireThat(
        s.points!.every((x) => x.value >= 0 && x.value <= 100),
        "Use percentages from 0 to 100.",
      );
    if (
      [
        "List",
        "Table",
        "Settings",
        "Checklist",
        "FaqSection",
        "Form",
        "Activity",
        "RecordsTable",
        "Navigation",
        "Sidebar",
      ].includes(s.type)
    )
      requireThat(s.rows?.length, "Supply rows for " + s.id + ".");
    requireThat(new Set(s.controls).size === (s.controls?.length ?? 0), "Duplicate control in " + s.id + ".");
    library.set(s.id, s);
  }
  const request = input.requestId ? p.task : undefined;
  const locked = placements(p, request?.design ?? p.design);
  const protectedIds = new Set([...p.frozen, ...(request?.regions ?? [])]);
  // A group lock protects the entire nested arrangement. Locking an individual
  // child also preserves inherited styling, while its siblings stay editable.
  for (const item of locked) if (item.parent && protectedIds.has(item.parent)) protectedIds.add(item.id);
  const protectedGroups = [...protectedIds].filter(
    (id) => library.get(id)?.type === "Group" && locked.some((x) => x.id === id),
  );
  for (const item of [...locked].reverse())
    if (item.parent && protectedIds.has(item.id)) protectedIds.add(item.parent);
  // A user may switch layouts and edit an unlocked control while an agent is
  // working. A reply still owes the user the label and style they locked in
  // the original brief. Preserve any new locks as well.
  const lockedSlots = new Set([...p.locks, ...(request?.locks ?? [])]);
  const baseElements = { ...p.design.elements };
  if (request) {
    for (const slot of request.locks) {
      requireThat(
        !p.locks.includes(slot) || isDeepStrictEqual(baseElements[slot], request.design.elements[slot]),
        "The locked " + slot + " changed. Cancel the request and submit a new one.",
      );
      baseElements[slot] = request.design.elements[slot];
    }
  }
  const names = new Set(namesOf(p));
  if (!p.variations && (request?.locks.length || input.directions.some((d) => d.treatments)))
    p.variations = Object.fromEntries(namesOf(p).map((_, i) => [i, p.design.elements]));
  for (const d of input.directions) {
    requireThat(!names.has(d.name), "Give each direction a unique name. Already used " + d.name + ".");
    names.add(d.name);
    requireThat(
      (d.parents ?? []).every((i) => i < start),
      "Reference existing parent indices from kiln_board.",
    );
    validateLayout(d.placements, library);
    for (const group of protectedGroups)
      requireThat(
        isDeepStrictEqual(
          locked.filter((item) => item.parent === group),
          d.placements.filter((item) => item.parent === group),
        ),
        "Preserve the children and order of locked Group " + group + ".",
      );
    for (const id of protectedIds) {
      const match = d.placements.find((x) => x.id === id);
      const original = locked.find((x) => x.id === id);
      requireThat(
        match && (!original || isDeepStrictEqual(match, original)),
        "Preserve the locked placement " + id + " exactly.",
      );
    }
    for (const slot of lockedSlots)
      requireThat(
        d.placements.some((x) => library.get(x.id)?.controls?.includes(slot)),
        "Include locked control " + slot + ".",
      );
    if (p.variations) {
      const elements = { ...baseElements };
      for (const slot of Object.keys(d.treatments ?? {}) as (keyof typeof elements)[]) {
        const choice = d.treatments![slot]!;
        requireThat(
          d.placements.some((x) => library.get(x.id)?.controls?.includes(slot)),
          "Include the control " + slot + " for its treatment.",
        );
        requireThat(
          !lockedSlots.has(slot) || elements[slot].choice === choice,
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
    const { position, ...layout } = d;
    if (position) (p.canvas ??= {})[names.size - 1] = position;
    p.directions.push({
      ...layout,
      parents: d.parents ?? (input.requestId && start ? [p.task!.design.primary] : []),
    });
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
        Object.entries(comments).filter(
          ([id, t]) => !t.resolved && d.placements.some((x) => x.id === (t.anchor?.region ?? id)),
        ),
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
  clearHistory(db, p);
  db.save(p);
  const result = {
    board: p.key,
    added: input.directions.map((d, i) => ({ index: start + i, name: d.name })),
    total: start + input.directions.length,
  };
  db.db.prepare("INSERT INTO batches VALUES(?,?,?,?)").run(p.key, input.batch, digest, JSON.stringify(result));
  return result;
}

// A question can arrive on a different artboard while a review is pending.
export function openQuestions(p: Project) {
  const current = keyOf(p.design);
  return Object.entries({ ...p.notes, [current]: p.draftThreads }).flatMap(([designKey, threads]) =>
    Object.entries(threads).flatMap(([region, t]) => {
      const last = t.comments.at(-1);
      return last && !last.deleted && !last.author.id.startsWith("agent-") && !t.resolved
        ? [{ designKey, region, commentId: last.id, target: t.anchor?.region ?? region, question: last.body }]
        : [];
    }),
  );
}

// The owner can move on while an agent is still working on the requested layout.
export function feedback(p: Project) {
  const active = pending(p) ? p.task : undefined;
  const design = active?.design ?? p.design;
  const key = keyOf(design);
  const threads = key === keyOf(p.design) ? p.draftThreads : (p.notes[key] ?? active?.threads ?? {});
  return {
    seq: p.seq,
    questions: openQuestions(p),
    approved: p.approved,
    finals: finalIds(p),
    selected: p.pick,
    design,
    request: active && {
      id: active.id,
      status: active.status,
      prompt: active.prompt,
      references: active.references,
      target: active.target,
      locks: active.locks,
      frozen: active.regions,
    },
    notes: Object.entries(threads)
      .filter(([, t]) => !t.resolved && t.comments.length)
      .map(([region, thread]) => ({ region, ...thread })),
  };
}

export function context(p: Project) {
  return {
    board: p.key,
    seq: p.seq,
    project: p.name,
    screen: p.screen,
    kind: p.kind,
    explanation: p.explanation,
    sketch: p.sketch,
    sdk,
    defaultTheme: p.defaultTheme,
    overrides: p.overrides,
    design: p.design,
    kept: p.kept,
    picks: p.pick,
    canvas: p.canvas,
    review: feedback(p),
    locks: p.locks,
    frozen: p.frozen,
    request: p.task,
    threads: p.draftThreads,
    approved: p.approved,
    finals: finalIds(p),
    issues: p.issues,
    directions: namesOf(p).map((name, index) => ({
      index,
      name,
      ...direction(p, index),
      ...(templateIndex(p, index) === index ? {} : { template: templateIndex(p, index) }),
    })),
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
    directions: ["Ink", "Arrow", "Raised", "Signal", "Metal", "Outline", "Compact", "Text"].map(
      (name, Button) => ({
        name,
        placements: [{ id: "cta" }],
        treatments: { Button },
      }),
    ),
  };
}
