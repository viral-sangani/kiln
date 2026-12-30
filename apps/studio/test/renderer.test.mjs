import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { transformWithOxc } from "vite";
import { edit, publish, validateLayout } from "../server/boards.ts";
import { publishSchema } from "../server/schema.ts";
import { handoff, search } from "../server/source.ts";
import { Store } from "../server/store.ts";
import { alternative, isFrozen } from "../src/model.ts";

const rows = [
  { label: "Revenue", value: "trend" },
  { label: "Subscribers", value: "sales" },
];
const points = [
  { label: "Trials", value: 76 },
  { label: "Converted", value: 38 },
];
const sections = [
  { id: "shell", type: "Group", title: "App" },
  { id: "rail", type: "Sidebar", title: "Oak", rows },
  { id: "body", type: "Group", title: "Content" },
  { id: "navigation", type: "Navigation", title: "Summary", rows },
  { id: "header", type: "PageHeader", title: "Overview", rows },
  { id: "summary", type: "Text", title: "New accounts", description: "The trial ends tomorrow." },
  { id: "trend", type: "FunnelChart", title: "Pipeline", points },
  { id: "sales", type: "RecordsTable", title: "Sales", rows, columns: ["Plan", "Units"] },
  { id: "usage", type: "Gauge", title: "Usage", points },
  { id: "mix", type: "PieChart", title: "Mix", points },
  { id: "recent", type: "Activity", title: "Activity", rows },
  { id: "action", type: "CatalogExample", title: "Button", slug: "button" },
];
const placements = [
  { id: "shell", layout: "sidebar", hideTitle: true, typography: "editorial", density: "compact" },
  { id: "rail", parent: "shell" },
  { id: "body", parent: "shell", layout: "grid", spacing: "wide", hideTitle: true },
  ...sections.slice(3).map(({ id }) => ({ id, parent: "body" })),
];

function fixture(t) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  const db = new Store(sql);
  sql.exec("INSERT INTO users VALUES ('owner', 'User', 'user@example.org', '', '')");
  const { key } = db.create("owner", { kind: "agent", name: "Oak", screen: "Home", theme: "porcelain" });
  const read = () => db.owned("owner", key);
  function submit(batch, content, layout) {
    const args = publishSchema.parse({
      board: key,
      batch,
      sections: content,
      directions: [{ name: batch, placements: layout }],
    });
    return db.transaction(() => publish(db, read(), args));
  }
  return { db, read, submit };
}

test("nested layouts keep the same controls and semantic structure after standalone export", async (t) => {
  const { read, submit } = fixture(t);
  submit("first", sections, placements);
  const board = read();
  const approved = handoff(board, {
    id: 1,
    design: board.design,
    dark: false,
    threads: {},
    sdk: "test",
    reason: "Approved",
    created: 0,
  });
  const { code } = await transformWithOxc(approved.source, "screen.tsx", { jsx: { runtime: "automatic" } });
  mkdirSync(".cache", { recursive: true });
  const dir = mkdtempSync(".cache/screen-");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "screen.mjs");
  writeFileSync(file, code);
  const component = await import(pathToFileURL(file).href);
  const html = renderToStaticMarkup(createElement(component.default));
  assert.deepEqual(
    [...html.matchAll(/data-region="([^"]+)"/g)].map((match) => match[1]),
    sections.map((s) => s.id),
  );
  assert.match(html, /font-serif/);
  assert.match(html, /The trial ends tomorrow/);
  assert.match(html, /aria-label="Summary"/);
  assert.match(html, /data-region="action"[\s\S]*?<button/);
  assert.match(html, /Plan/);
});

test("structured inputs reject orphaned, cyclic, empty or overly deep groups", () => {
  const library = new Map(sections.map((s) => [s.id, s]));
  assert.throws(() => validateLayout([{ id: "rail", parent: "shell" }], library), /before/);
  assert.throws(() => validateLayout([{ id: "shell", parent: "shell" }], library), /before/);
  assert.throws(() => validateLayout([{ id: "shell" }], library), /child/);
  assert.throws(() => validateLayout([{ id: "rail", layout: "grid" }], library), /Only Group/);
  const nested = ["one", "two", "three", "four"];
  for (const id of nested) library.set(id, { id, type: "Group" });
  assert.throws(
    () =>
      validateLayout(
        nested.map((id, i) => ({ id, parent: nested[i - 1] })),
        library,
      ),
    /three/,
  );
});

test("a frozen group preserves descendants and their order, and a frozen child preserves inherited styling", (t) => {
  const { db, read, submit } = fixture(t);
  submit("first", sections, placements);
  const freeze = (id) => {
    const p = read();
    edit(db, p, p.seq, { action: "patch", changes: { frozen: [id] } });
  };
  freeze("body");
  const current = read();
  assert.ok(isFrozen(current, "sales"));
  assert.ok(!isFrozen(current, "rail"));
  assert.throws(
    () => edit(db, current, current.seq, { action: "request", prompt: "Eight variants", target: "sales" }),
    /Unlock/,
  );
  assert.throws(() => submit("removed", [], placements.slice(0, -1)), /locked/);
  assert.throws(
    () => submit("reordered", [], [...placements.slice(0, -2), ...placements.slice(-2).reverse()]),
    /locked/,
  );
  freeze("sales");
  assert.throws(
    () => submit("different", [], [{ ...placements[0], typography: "mono" }, ...placements.slice(1)]),
    /locked/,
  );
  submit("sibling", [], placements.slice(0, -1));
  assert.equal(read().directions.length, 2);
});

test("each public SDK example is an accepted catalog slug", (t) => {
  const { read, submit } = fixture(t);
  const items = search("porcelain", "");
  const catalog = items.map(({ slug, name }, i) => ({ id: "example-" + i, title: name, type: "CatalogExample", slug }));
  for (let start = 0; start < catalog.length; start += 16) {
    const batch = catalog.slice(start, start + 16);
    submit(
      "examples-" + start,
      batch,
      batch.map(({ id }) => ({ id })),
    );
  }
  assert.deepEqual(read().sections, catalog);
});

test("requests preserve control labels and treatments even if the owner later changes their selection", (t) => {
  const { db, read, submit } = fixture(t);
  const action = { id: "cta", type: "Controls", title: "Action", controls: ["Button"] };
  submit("first", [action, sections[5]], [{ id: "cta" }, { id: "summary" }]);
  submit("second", [], [{ id: "summary" }, { id: "cta" }]);
  const change = (operation) => {
    const p = read();
    edit(db, p, p.seq, operation);
  };
  change({ action: "patch", changes: { locks: ["Button"] } });
  change({ action: "request", prompt: "Explore variations" });
  const { task, key } = read();
  change({ action: "patch", changes: { locks: [], pick: [1] } });
  const d = read().design;
  const design = { ...d, elements: { ...d.elements, Button: { choice: 4, label: "Apply" } } };
  change({ action: "patch", changes: { design } });
  function revise(placements, treatments) {
    const input = publishSchema.parse({
      board: key,
      batch: "reply",
      requestId: task.id,
      sections: [],
      directions: [{ name: "Reply", placements, treatments }],
    });
    return db.transaction(() => publish(db, read(), input));
  }
  assert.throws(() => revise([{ id: "summary" }]), /locked control/);
  assert.throws(() => revise([{ id: "cta" }], { Button: 4 }), /locked Button treatment/);
  change({ action: "patch", changes: { locks: ["Button"] } });
  assert.throws(() => revise([{ id: "cta" }]), /locked Button changed/);
  change({ action: "patch", changes: { locks: [] } });
  revise([{ id: "cta" }]);
  const result = read();
  assert.deepEqual(alternative(result, 2).elements.Button, task.design.elements.Button);
  assert.deepEqual(alternative(result, 1).elements.Button, design.elements.Button);
});

test("catalog references, chart ranges, fields and grouping options are validated before saving", (t) => {
  const { read, submit } = fixture(t);
  const attempt = (data) => () => submit("first", [{ id: "a", title: "Test", ...data }], [{ id: "a" }]);
  assert.throws(attempt({ type: "CatalogExample", slug: "not-in-the-catalog" }), /catalog/);
  assert.throws(attempt({ type: "CatalogExample", slug: "button", props: { style: "black" } }));
  assert.throws(attempt({ type: "PieChart", points: [...points, { label: "Loss", value: -1 }] }), /nonnegative/);
  assert.throws(attempt({ type: "Gauge", points: [{ label: "%", value: 102 }] }), /percent/);
  assert.throws(attempt({ type: "Sidebar" }), /rows/);
  assert.throws(() => submit("font", [sections[5]], [{ id: "summary", typography: "arbitrary" }]));
  assert.equal(read().seq, 0);
});
