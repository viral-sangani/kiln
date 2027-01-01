import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { DatabaseSync } from "node:sqlite";
import kiln from "@kilnui/react/package.json" with { type: "json" };
import { studio } from "../server/http.ts";
import { approved, connect, call, controls, example } from "./helpers.mjs";

const boardForm = { kind: "agent", name: "Cedar", screen: "Data", theme: "porcelain" };
const patch = (changes) => ({ action: "patch", changes });
const approval = { action: "snapshot", approve: true, dark: true };

async function checkToolDiscovery(client) {
  const { tools } = await client.listTools();
  assert.equal(tools.length, 12);
  assert.ok(tools.some((t) => t.name === "kiln_explain"));
  assert.ok(!tools.some((t) => /approve|grant|revoke/.test(t.name)));
  for (const name of ["kiln_present", "kiln_publish"]) {
    const tool = tools.find((t) => t.name === name);
    const { columns } = tool.inputSchema.properties.sections.items.properties;
    assert.equal(columns.items.type, "string", name + " must advertise one item schema");
    assert.equal(columns.minItems, 2);
    assert.equal(columns.maxItems, 2);
  }
}

async function fixture(t, settings = {}) {
  mkdirSync(".cache", { recursive: true });
  const dir = mkdtempSync(".cache/studio-");
  let server,
    url,
    cookie = "";
  async function start() {
    server = studio(join(dir, "studio.sqlite"), undefined, true, settings);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    url = "http://127.0.0.1:" + server.address().port;
  }
  function stop() {
    return new Promise((resolve) => server.close(resolve));
  }
  await start();
  const clients = [];
  t.after(async () => {
    for (const c of clients) await c.close();
    await stop();
    rmSync(dir, { force: true, recursive: true });
  });
  async function request(path, data, headers = {}) {
    return fetch(url + path, {
      method: data === undefined ? "GET" : "POST",
      headers: { origin: url, cookie, "Content-Type": "application/json", ...headers },
      body: JSON.stringify(data),
    });
  }
  async function api(path, data, expected = 200) {
    const r = await request("/api/" + path, data);
    const json = await r.json();
    assert.equal(r.status, expected, JSON.stringify(json).slice(0, 140));
    if (r.headers.has("set-cookie")) {
      assert.match(r.headers.get("set-cookie"), /HttpOnly; Path=\/; SameSite=Strict/);
      cookie = r.headers.get("set-cookie").split(";")[0];
    }
    return json;
  }
  const create = (fields = {}) => api("boards", { ...boardForm, ...fields }, 201);
  const change = (p, operation, code) => api("boards/" + p.key, { seq: p.seq, operation }, code);
  const current = async (p) => (await api("workspace")).boards.find((b) => b.key === p.key);
  const grant = async (p) => {
    const { token } = await api("boards/" + p.key + "/grant", { client: "Claude Code" });
    const client = await connect(url, token);
    clients.push(client);
    return { client, token };
  };
  const account = { email: "owner@example.com", name: "Demo Owner", password: randomUUID() };
  await api("register", account);
  return {
    dir,
    get origin() {
      return url;
    },
    account,
    api,
    request,
    create,
    change,
    current,
    grant,
    async restart() {
      await stop();
      await start();
    },
  };
}

test("private board, idempotent eight-up publish, review, reply, locks, pinned approval and restart", async (t) => {
  const { request, api, create, grant, current, change, restart } = await fixture(t);
  let p = await create();
  const { client } = await grant(p);
  const board = p.key;
  await checkToolDiscovery(client);
  const batch = example(board);
  const first = await call(client, "kiln_publish", batch);
  assert.equal(first.total, 8);
  assert.deepEqual(await call(client, "kiln_publish", batch), first);
  await assert.rejects(call(client, "kiln_publish", { ...batch, labels: { Button: "Change" } }), /Batch id/);
  await change(p, patch({ kept: [1] }), 409);
  p = await current(p);
  assert.equal(p.directions.length, 8);
  await assert.rejects(call(client, "kiln_handoff", { board }), /No approved/);
  const thread = {
    at: "mobile",
    comments: [{ id: "1", author: { id: "owner", name: "Sam" }, body: "Leave this row alone", createdAt: "Now" }],
    resolved: false,
  };
  p = await change(
    p,
    patch({ kept: [3], locks: ["Button"], frozen: ["intro"], draftThreads: { intro: thread } }),
  );
  p = await change(p, { action: "request", prompt: "Rework the total" });
  const task = await call(client, "kiln_board", { board });
  assert.equal(task.request.threads.intro.at, "mobile");
  await call(client, "kiln_reply", { board, seq: p.seq, region: "intro", body: "On it" });
  await assert.rejects(
    call(client, "kiln_reply", { board, seq: p.seq, region: "intro", body: "Duplicate" }),
    /Refresh/,
  );
  await call(client, "kiln_request_status", { board, requestId: p.task.id, status: "acknowledged" });
  const revision = {
    board,
    batch: "edited",
    requestId: p.task.id,
    sections: [],
    directions: [{ name: "Option nine", placements: [{ id: "chart" }] }],
  };
  await assert.rejects(call(client, "kiln_publish", revision), /locked placement/);
  revision.directions[0].placements.unshift({ id: "intro" });
  await call(client, "kiln_publish", revision);
  p = await current(p);
  assert.equal(p.task.status, "ready");
  assert.equal(p.task.first, 8);
  assert.equal(p.draftThreads.intro.comments.length, 2);
  p = await change(p, approval);
  const pinned = await call(client, "kiln_handoff", { board });
  assert.equal(pinned.notes[0].region, "intro");
  assert.equal(pinned.theme, "porcelain");
  assert.match(pinned.source, /@kilnui\/react\/porcelain/);
  p = await change(p, patch({ pick: [8] }));
  p = await change(p, { ...approval, approve: false });
  assert.deepEqual(await call(client, "kiln_handoff", { board }), pinned);
  await assert.rejects(call(client, "kiln_handoff", { board, revision: 2 }), /not been approved/);
  p = await change(p, approval);
  assert.equal((await call(client, "kiln_handoff", { board })).revision, 3);
  assert.deepEqual(await call(client, "kiln_handoff", { board, revision: 1 }), pinned);
  const path = "boards/" + board + "/handoff/1";
  const saved = await api(path);
  await client.close();
  await restart();
  assert.deepEqual(await api(path), saved);
  const tag = (await request("/api/workspace")).headers.get("etag");
  assert.equal((await request("/api/workspace", undefined, { "If-None-Match": tag })).status, 304);
});

test("retired themes reopen in Porcelain without rewriting approved files or historical designs", async (t) => {
  const { dir, create, api, change, current, grant } = await fixture(t);
  await api("boards", { ...boardForm, theme: "raku" }, 400);
  let p = await create({ kind: "buttons" });
  p = await change(p, approval);
  p = await change(p, { action: "request", prompt: "Adjust spacing" });
  const { client } = await grant(p);
  // Simulate a board persisted by an earlier release. The current API rejects retired IDs.
  const db = new DatabaseSync(join(dir, "studio.sqlite"));
  try {
    p.defaultTheme = "terracotta";
    p.design.theme = "raku";
    p.overrides = { 0: "celadon", 1: "glass" };
    p.task.design.theme = "stoneware";
    p.versions[0].design.theme = "enamel";
    db.prepare("UPDATE boards SET doc=? WHERE id=?").run(JSON.stringify(p), p.key);
    db.prepare("UPDATE approvals SET artifact=? WHERE board=?").run(
      JSON.stringify({ theme: "enamel", source: "frozen" }),
      p.key,
    );
  } finally {
    db.close();
  }
  const reopened = await current(p);
  assert.equal(reopened.defaultTheme, "porcelain");
  assert.equal(reopened.design.theme, "porcelain");
  assert.deepEqual(reopened.overrides, { 0: "porcelain", 1: "glass" });
  assert.equal(reopened.task.design.theme, "porcelain");
  assert.equal((await call(client, "kiln_project")).boards[0].theme, "porcelain");
  const saved = await change(reopened, patch({ kept: [0] }));
  assert.equal(saved.versions[0].design.theme, "enamel");
  assert.deepEqual(await api("boards/" + p.key + "/handoff/1"), { theme: "enamel", source: "frozen" });
});

test("a token stays within one project and a session stays within one account", async (t) => {
  const { api, create, grant, request, account } = await fixture(t);
  const p = await create();
  const other = await create({ name: "Other" });
  const { client, token } = await grant(p);
  const { boards, themes } = await call(client, "kiln_project");
  assert.equal(boards.length, 1);
  const exported = Object.keys(kiln.exports)
    .filter((key) => key.endsWith("/theme.json"))
    .map((key) => key.split("/")[1]);
  assert.deepEqual(
    themes.map((t) => t.id),
    exported,
  );
  await assert.rejects(call(client, "kiln_board", { board: other.key }), /not found/);
  await assert.rejects(call(client, "kiln_publish", example(other.key)), /not found/);
  const newBoard = await call(client, "kiln_create_board", { screen: "Billing", theme: "glass" });
  assert.equal(newBoard.project, p.name);
  assert.equal((await call(client, "kiln_project")).boards.length, 2);
  const res = await request(
    "/api/boards/" + p.key,
    { seq: 0, operation: approval },
    { cookie: "", authorization: "Bearer " + token },
  );
  assert.equal(res.status, 401);
  assert.equal((await request("/mcp", {})).status, 401);
  assert.equal(
    (await request("/mcp", {}, { authorization: "Bearer " + token, origin: "https://foreign.example" })).status,
    403,
  );
  assert.equal((await request("/api/boards", boardForm, { origin: "https://foreign.example" })).status, 403);
  const workspace = await api("workspace");
  assert.equal(JSON.stringify(workspace).includes(token), false);
  await api("boards/" + p.key + "/revoke", { id: workspace.access[p.projectId][0].id });
  await assert.rejects(call(client, "kiln_project"));
  await api("logout", {});
  assert.equal((await api("workspace")).user, null);
  await api("login", { email: account.email, password: "wrong" }, 401);
  await api("register", { ...account, email: "someone@example.com" });
  assert.deepEqual((await api("workspace")).boards, []);
  await api("boards/" + p.key + "/grant", { client: "Codex" }, 404);
  await api("boards", { ...boardForm, projectId: p.projectId }, 404);
  await api("boards/" + p.key + "/handoff/1", undefined, 404);
});

test("strict input, diagnostics, cancellation and real catalog pages", async (t) => {
  const { create, grant, change, current } = await fixture(t);
  const p = await create();
  const board = p.key;
  const { client } = await grant(p);
  const info = await call(client, "kiln_board", { board, guide: true });
  const batch = info.example;
  const bad = structuredClone(batch);
  bad.sections[0].html = "<button>Invalid</button>";
  await assert.rejects(call(client, "kiln_publish", bad));
  await change(p, patch({ approved: 99 }), 400);
  await change(p, patch({ design: { ...p.design, theme: "bad" } }), 400);
  await change(p, approval, 400);
  await call(client, "kiln_report_issue", { board, name: "Overview", message: "Missing a row" });
  assert.equal((await current(p)).issues.length, 1);
  await call(client, "kiln_publish", batch);
  const updated = await current(p);
  assert.equal(updated.issues.length, 0);
  const queued = await change(updated, { action: "request", prompt: "Use less contrast" });
  const cancelled = await change(queued, { action: "cancel" });
  await assert.rejects(
    call(client, "kiln_request_status", { board, requestId: queued.task.id, status: "acknowledged" }),
  );
  const next = await change(cancelled, { action: "request", prompt: "Refresh" });
  await call(client, "kiln_request_status", {
    board,
    requestId: next.task.id,
    status: "failed",
    message: "Please clarify.",
  });
  assert.equal((await current(p)).task.status, "failed");
  const { items } = await call(client, "kiln_catalog", {
    theme: "porcelain",
    query: "button",
    layer: "primitive",
  });
  assert.equal(items[0].slug, "button");
  const { markdown } = await call(client, "kiln_catalog", { theme: "porcelain", slug: "button" });
  assert.match(markdown, /@kilnui\/react\/porcelain/);
});

test("all three approved exports compile as independent TSX in a consuming app", async (t) => {
  const { dir, create, grant, change, api, current } = await fixture(t);
  const files = [];
  for (const [kind, theme] of [
    ["folio", "glass"],
    ["coast", "porcelain"],
    ["agent", "glass"],
  ]) {
    let p = await create({ kind, theme });
    if (kind === "agent") {
      const { client } = await grant(p);
      const batch = example(p.key);
      batch.sections[0].title = "</div><script>alert(1)</script> \${value}";
      await call(client, "kiln_publish", batch);
      p = await current(p);
    }
    await change(p, approval);
    const { filename, source } = await api("boards/" + p.key + "/handoff/1");
    assert.ok(!source.includes("../") && !source.includes('from "./'));
    const file = join(dir, filename);
    writeFileSync(file, source);
    files.push(file);
  }
  execFileSync(
    "pnpm",
    [
      "exec",
      "tsc",
      "--ignoreConfig",
      "--noEmit",
      "--skipLibCheck",
      "--strict",
      "--moduleResolution",
      "bundler",
      "--module",
      "ESNext",
      "--target",
      "ES2022",
      "--jsx",
      "react-jsx",
      ...files,
    ],
    { stdio: "inherit" },
  );
});

test("partial publishes, individual themes, locked controls and combined review threads", async (t) => {
  const { create, grant, change, current } = await fixture(t);
  let p = await create();
  const { client } = await grant(p);
  const board = p.key;
  p = await change(p, { action: "request", prompt: "Show eight layouts" });
  const requestId = p.task.id;
  const { directions, sections } = example(board);
  const planned = directions.map((d) => d.name);
  await call(client, "kiln_request_status", { board, requestId, status: "acknowledged", planned });
  const part1 = { board, requestId, batch: "one", sections, directions: directions.slice(0, 3), complete: false };
  await call(client, "kiln_publish", part1);
  p = await current(p);
  assert.equal(p.task.status, "acknowledged");
  assert.equal(p.task.first, 0);
  assert.equal(p.directions.length, 3);
  assert.deepEqual(p.task.planned, planned);
  const part2 = { board, requestId, batch: "two", sections: [], directions: directions.slice(3) };
  await call(client, "kiln_publish", part2);
  assert.equal((await call(client, "kiln_publish", part1)).total, 3);
  p = await current(p);
  assert.equal(p.task.first, 0);
  assert.equal(p.task.status, "ready");
  assert.equal(p.directions.length, 8);
  p = await change(p, patch({ design: { ...p.design, theme: "glass" } }));
  p = await change(p, patch({ pick: [1] }));
  assert.equal(p.design.theme, "porcelain");
  p = await change(p, patch({ pick: [0] }));
  assert.equal(p.design.theme, "glass");
  p = await change(p, patch({ defaultTheme: "glass", locks: ["Button"] }));
  assert.deepEqual(p.overrides, {});
  assert.equal(p.design.theme, "glass");
  const mix = [
    { id: "intro", from: 0 },
    { id: "chart", from: 1 },
  ];
  const design = { ...p.design, combined: true, secondary: 1, mix };
  await change(p, patch({ design: { ...design, mix: [{ id: "missing", from: 0 }] } }), 400);
  const thread = {
    at: "desktop",
    comments: [{ id: "note", author: { id: "owner", name: "Sam" }, body: "Keep this", createdAt: "Now" }],
    resolved: false,
  };
  p = await change(p, patch({ design, draftThreads: { intro: thread, chart: thread } }));
  p = await change(p, { action: "request", prompt: "Try a table" });
  const changeBatch = {
    board,
    requestId: p.task.id,
    batch: "three",
    sections: [],
    directions: [{ name: "Table", placements: [{ id: "plans" }] }],
  };
  await assert.rejects(call(client, "kiln_publish", changeBatch), /locked control/);
  changeBatch.directions[0].placements.unshift({ id: "intro" });
  await call(client, "kiln_publish", changeBatch);
  p = await change(await current(p), patch({ pick: [8] }));
  assert.deepEqual(Object.keys(p.draftThreads), ["intro"]);
  p = await change(p, patch({ pick: [0], design }));
  assert.deepEqual(Object.keys(p.draftThreads), ["intro", "chart"]);
});

test("eight different treatments share one layout and the approved TSX keeps the selected treatment", async (t) => {
  const { create, grant, change, current } = await fixture(t);
  let p = await create();
  const { client } = await grant(p);
  const board = p.key;
  await call(client, "kiln_publish", controls(board));
  const starter = await create({ kind: "buttons" });
  assert.equal(starter.directions.length, 8);
  assert.equal(starter.variations[5].Button.choice, 5);
  p = await current(p);
  for (let layout = 0; layout < 8; layout++) {
    const data = await call(client, "kiln_board", { board, layout });
    assert.equal(data.design.elements.Button.label, "Start free");
    assert.equal(data.design.elements.Button.choice, layout);
  }
  p = await change(p, patch({ pick: [5] }));
  p = await change(p, patch({ defaultTheme: "glass", locks: ["Button"] }));
  const batch = controls(board);
  await assert.rejects(
    call(client, "kiln_publish", {
      board,
      batch: "conflict",
      sections: [],
      directions: [{ ...batch.directions[2], name: "Missed lock" }],
    }),
    /locked Button/,
  );
  p = await change(p, patch({ pick: [7] }));
  assert.equal(p.design.elements.Button.choice, 5);
  await change(p, approval);
  const file = await approved(client, board);
  assert.match(file.source, /glass/);
  assert.match(file.source, /"label": "Start free",\s*"choice": 5/);
});

test("T3 review waits for owner changes, respects selection and returns a shareable URL", async (t) => {
  const { create, grant, api, change } = await fixture(t);
  let p = await create({ kind: "subscriptions" });
  const board = p.key;
  assert.equal(p.agent, "T3 Code");
  assert.equal(p.directions.length, 8);
  assert.equal("assistant" in (await api("workspace")), false);
  await api("boards/" + board + "/chat", { text: "Hello", to: "studio", seq: p.seq }, 404);
  const { client } = await grant(p);
  const before = await call(client, "kiln_board", { board, guide: true });
  assert.equal(new URL(before.url).hash, "#" + board);
  assert.match(before.guide, /CatalogExample/);
  const watch = (after, seconds = 0) => call(client, "kiln_wait_for_review", { board, after, seconds });
  assert.equal((await watch(p.seq)).changed, false);
  const waiting = watch(p.seq, 3);
  await new Promise((r) => setTimeout(r, 100));
  const note = {
    at: "desktop",
    resolved: false,
    comments: [{ id: "1", author: { id: "owner", name: "Sam" }, body: "Show a weekly scale.", createdAt: "Now" }],
  };
  p = await change(
    p,
    patch({ pick: [1, 0], draftThreads: { revenue: note, metrics: { ...note, resolved: true } } }),
  );
  const result = await waiting;
  assert.equal(result.changed, true);
  assert.equal(result.seq, p.seq);
  assert.deepEqual(
    result.notes.map((n) => n.region),
    ["revenue"],
  );
  p = await change(p, { action: "request", target: "revenue", prompt: "Change only the trend" });
  const seq = p.seq;
  p = await change(p, patch({ pick: [2] }));
  const changeSet = await watch(seq);
  assert.equal(changeSet.request.target, "revenue");
  assert.deepEqual(changeSet.request.references, [1, 0]);
  assert.equal(changeSet.design.primary, 0);
  assert.equal(changeSet.notes[0].comments[0].body, "Show a weekly scale.");
  await assert.rejects(call(client, "kiln_reply", { board, seq: p.seq, region: "$chat", body: "Hello" }));
  await change(p, { action: "cancel" });
});

test("artboard positions and groups persist; branching keeps an independent draft on every starter", async (t) => {
  const { create, change, current, grant } = await fixture(t);
  for (const kind of ["folio", "coast", "buttons", "subscriptions"]) {
    let p = await create({ kind });
    await change(p, patch({ canvas: { 95: { x: 1, y: 2 } } }), 400);
    await change(p, patch({ canvas: { 0: { x: 100001, y: 2 } } }), 400);
    const canvas = { 0: { x: -30, y: 18, group: "Overview" }, 1: { x: 780, y: 18, group: "Overview" } };
    p = await change(p, patch({ canvas }));
    p = await change(p, { action: "branch", index: 1 });
    assert.equal(p.design.primary, 8);
    assert.deepEqual(p.directions.at(-1).parents, [1]);
    assert.deepEqual((await current(p)).canvas, canvas);
    const original = p.variations[1].Button.label;
    p = await change(
      p,
      patch({
        design: { ...p.design, elements: { ...p.design.elements, Button: { label: "Different", choice: 2 } } },
      }),
    );
    assert.equal(p.variations[1].Button.label, original);
    assert.equal(p.variations[8].Button.label, "Different");
    p = await change(p, approval);
    const { client } = await grant(p);
    const file = await call(client, "kiln_handoff", { board: p.key });
    assert.equal(file.decisions.treatments.Button.label, "Different");
    if (kind === "coast" || kind === "folio") assert.equal(p.directions[0].template, 1);
  }
});

test("catalog examples and approved parts stay inside the project", async (t) => {
  const { create, grant, change, current, api } = await fixture(t);
  let p = await create(),
    board = p.key;
  const { client } = await grant(p);
  const example = (slug) => ({
    board,
    batch: "catalog",
    sections: [{ id: "overview", type: "CatalogExample", slug, title: "Overview", controls: ["Button"] }],
    directions: [
      { name: "Report", position: { x: 222, y: -500, group: "Examples" }, placements: [{ id: "overview" }] },
    ],
  });
  await assert.rejects(call(client, "kiln_publish", example("not-a-real-component")), /catalog slug/);
  const result = await call(client, "kiln_publish", example("records-table"));
  assert.equal(new URL(result.url).hash, "#" + board);
  assert.equal((await current(p)).canvas[0].group, "Examples");
  await assert.rejects(call(client, "kiln_handoff", { board, part: "section:overview" }), /approved/);
  p = await change(await current(p), approval);
  for (const part of ["section:overview", "control:Button"]) {
    const path = "boards/" + board + "/handoff/1?part=" + encodeURIComponent(part);
    const file = await api(path);
    let source = "",
      start = 0;
    do {
      const chunk = await call(client, "kiln_handoff", { board, part, start });
      source += chunk.source;
      start = chunk.next;
      assert.ok(!chunk.files);
    } while (start !== null);
    assert.equal(file.source, source);
    assert.ok(!file.files);
    assert.ok(file.tokens);
  }
  await api("boards/" + board + "/handoff/1?part=section:unknown", undefined, 404);
  await assert.rejects(call(client, "kiln_handoff", { board, part: "section:unknown" }), /Unknown approved part/);
});

function presentation() {
  const { board, ...batch } = example("");
  return { ...batch, screen: "Weekly report" };
}

test("an HTTP client can discover the first review and append a validated two-column table", async (t) => {
  const { api, current, origin } = await fixture(t);
  const { token } = await api("connections", { client: "T3 Code" }, 201);
  const client = await connect(origin, token);
  t.after(() => client.close());
  await checkToolDiscovery(client);
  const { boards, example } = await call(client, "kiln_project", { guide: true });
  assert.deepEqual(boards, []);
  const { board } = await call(client, "kiln_present", example);
  const table = {
    ...example.sections[1],
    id: "stock-table",
    type: "RecordsTable",
    columns: ["Item", "In stock"],
  };
  const append = {
    board,
    batch: "table",
    sections: [table],
    directions: [{ name: "Records", placements: [{ id: table.id }] }],
  };
  for (const columns of [["Item"], ["Item", "In stock", "Extra"], ["Item", ""], ["Item", 4]]) {
    await assert.rejects(call(client, "kiln_publish", { ...append, sections: [{ ...table, columns }] }));
  }
  const result = await call(client, "kiln_publish", append);
  assert.equal(result.total, example.directions.length + 1);
  assert.deepEqual((await current({ key: board })).sections.at(-1).columns, table.columns);
});

test("an agent can present to an empty account and retry safely across restarts", async (t) => {
  const { api, dir, request } = await fixture(t);
  const connectLocal = async (folder) => {
    const client = new Client({ name: "T3 Code", version: "1" });
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [resolve("server/local-agent.ts"), resolve(folder), "http://localhost:5174/studio/"],
        env: { STUDIO_DATA: resolve(dir) },
      }),
    );
    t.after(() => client.close());
    return client;
  };
  const data = presentation();
  const client = await connectLocal(dir);
  await checkToolDiscovery(client);
  assert.ok((await call(client, "kiln_project", { guide: true })).example.screen);
  assert.deepEqual((await call(client, "kiln_project")).boards, []);
  await assert.rejects(
    call(client, "kiln_present", { ...data, directions: [{ name: "Missing", placements: [{ id: "unknown" }] }] }),
  );
  assert.deepEqual((await api("workspace")).access, {});
  const first = await call(client, "kiln_present", data);
  assert.equal(first.url, "http://localhost:5174/studio/#" + first.board);
  const inbox = await api("workspace");
  assert.equal(inbox.boards.length, 1);
  assert.equal(inbox.boards[0].directions.length, 8);
  assert.equal(inbox.boards[0].design.theme, "porcelain");
  const again = await connectLocal(dir);
  assert.deepEqual(await call(again, "kiln_present", data), first);
  await assert.rejects(call(again, "kiln_present", { ...data, screen: "Different review" }), /Batch/);
  await assert.rejects(call(again, "kiln_present", { ...data, labels: { Button: "Retry" } }), /Batch/);
  const second = await call(again, "kiln_present", { ...data, batch: "next", theme: "glass" });
  assert.notEqual(first.board, second.board);
  assert.equal((await api("workspace")).boards.length, 2);
  const another = await connectLocal(".");
  assert.equal((await call(another, "kiln_project")).boards.length, 0);
  await assert.rejects(call(another, "kiln_board", { board: first.board }));
  await call(another, "kiln_present", data);
  await assert.rejects(call(another, "kiln_board", { board: first.board }));
  await api("boards/" + first.board + "/revoke", { id: inbox.access[inbox.boards[0].projectId][0].id });
  await assert.rejects(call(again, "kiln_project"), /revoked/);
  const reopened = await connectLocal(dir);
  await assert.rejects(call(reopened, "kiln_present", { ...data, batch: "later" }), /revoked/);
  await api("logout", {});
  assert.equal((await request("/api/boards/" + first.board + "/handoff/1")).status, 401);
  await api("register", { email: "second@sample.test", name: "Another user", password: randomUUID() });
  const unbound = await connectLocal("src");
  await assert.rejects(call(unbound, "kiln_present", data), /Multiple Studio accounts/);
  assert.deepEqual((await api("workspace")).boards, []);
});

test("pairing an HTTP agent requires the owner's session, with no project form", async (t) => {
  const { api, request } = await fixture(t);
  assert.equal((await request("/api/connections", { client: "T3 Code" }, { cookie: "" })).status, 401);
  const { token, projectId } = await api("connections", { client: "T3 Code" }, 201);
  const workspace = await api("workspace");
  assert.deepEqual(workspace.boards, []);
  const grant = workspace.access[projectId][0];
  assert.equal(grant.client, "T3 Code");
  assert.ok(token.startsWith("kiln_"));
  await api("connections/revoke", { id: grant.id });
  assert.deepEqual((await api("workspace")).access, {});
  await api("connections/revoke", { id: grant.id }, 404);
});

test("only the owner moves designs to Final, with independent retrievable approvals", async (t) => {
  const { create, api, change, grant, current } = await fixture(t);
  let p = await create({ kind: "buttons" });
  const { client } = await grant(p);
  const board = p.key;
  const zone = (index, final = true) => ({ action: "moveZone", index, final, dark: true });
  const start = (await api("workspace")).updated[board];
  assert.ok(start > 0);
  await change(p, zone(95), 400);
  await change(p, patch({ finals: { 0: 99 } }), 400);
  const pin = {
    at: "mobile",
    anchor: { region: "cta", x: 0.32, y: 0.91 },
    resolved: false,
    comments: [{ id: "1", author: { id: "me", name: "Sam" }, body: "Add a calendar", createdAt: "Now" }],
  };
  await change(p, patch({ draftThreads: { cta: { ...pin, anchor: { ...pin.anchor, x: 1.1 } } } }), 400);
  p = await change(p, patch({ draftThreads: { cta: pin }, canvas: { 0: { x: 22, y: 33 }, 1: { x: 12, y: 8 } } }));
  p = await change(p, zone(0));
  const file = await approved(client, board);
  assert.deepEqual(file.notes[0].anchor, pin.anchor);
  assert.equal(p.canvas[0], undefined);
  assert.deepEqual(p.canvas[1], { x: 12, y: 8 });
  assert.equal((await change(p, zone(0))).versions.length, 1);
  p = await change(p, zone(1));
  assert.deepEqual((await call(client, "kiln_board", { board })).finals, { 0: 1, 1: 2 });
  assert.equal((await approved(client, board)).revision, 2);
  p = await change(p, zone(1, false));
  assert.deepEqual(await approved(client, board), file);
  p = await change(p, zone(0, false));
  assert.equal((await current(p)).approved, null);
  await assert.rejects(approved(client, board), /approved/);
  const stored = await api("boards/" + board + "/handoff/1");
  assert.equal(stored.source, file.source);
  assert.ok((await api("workspace")).updated[board] >= start);
});

test("canvas history survives reload, skips selection and discards redo on a new edit", async (t) => {
  const { create, current, change, restart } = await fixture(t);
  let p = await create({ kind: "folio" });
  const other = await create({ kind: "folio" });
  const origin = p;
  const moved = { 0: { x: 32, y: 50, group: "Together" }, 1: { x: 720, y: 50, group: "Together" } };
  p = await change(p, patch({ canvas: moved }));
  p = await change(p, patch({ pick: [1] }));
  await change(origin, { action: "undo" }, 409);
  await restart();
  p = await current(p);
  assert.deepEqual(p.history, { undo: true, redo: false });
  p = await change(p, { action: "undo" });
  assert.equal(p.canvas, undefined);
  assert.deepEqual(p.pick, [1]);
  assert.deepEqual(p.history, { undo: false, redo: true });
  assert.equal((await change(other, { action: "redo" })).seq, other.seq);
  p = await change(p, { action: "redo" });
  assert.deepEqual(p.canvas, moved);
  p = await change(p, patch({ canvas: {} }));
  p = await change(p, { action: "undo" });
  assert.deepEqual(p.canvas, moved);
  p = await change(p, patch({ canvas: { 0: { x: 5, y: 0 } } }));
  assert.equal(p.history.redo, false);
  assert.equal((await change(p, { action: "redo" })).seq, p.seq);
  for (let x = 0; x < 52; x++) p = await change(p, patch({ canvas: { 0: { x, y: 1 } } }));
  for (let i = 0; i < 50; i++) p = await change(p, { action: "undo" });
  assert.equal(p.history.undo, false);
  assert.equal(p.canvas[0].x, 1);
});

test("undo and redo move between Review and Final without replacing an immutable approval", async (t) => {
  const { create, change, api } = await fixture(t);
  let p = await create({ kind: "folio" });
  const move = { action: "moveZone", index: 0, final: true, dark: false };
  const canvas = { 0: { x: 50, y: 90 } };
  p = await change(p, patch({ canvas }));
  p = await change(p, move);
  const latest = () => api("boards/" + p.key + "/handoff/1");
  const saved = await latest();
  p = await change(p, { action: "undo" });
  assert.equal(p.approved, null);
  assert.deepEqual(p.canvas, canvas);
  assert.deepEqual(await latest(), saved);
  p = await change(p, { action: "redo" });
  assert.deepEqual(p.finals, { 0: 1 });
  assert.equal(p.versions.length, 1);
  p = await change(p, { ...move, index: 1 });
  p = await change(p, { ...move, final: false });
  p = await change(p, { action: "undo" });
  assert.deepEqual(p.finals, { 0: 1, 1: 2 });
  p = await change(p, { action: "undo" });
  assert.deepEqual(p.finals, { 0: 1 });
  assert.equal(p.approved, 1);
  assert.equal(p.versions.length, 2);
  assert.deepEqual(await latest(), saved);
});

test("undo covers duplicates, theme and comments, without erasing new agent output", async (t) => {
  const { create, change, grant, current } = await fixture(t);
  let p = await create();
  const { client } = await grant(p);
  const board = p.key;
  await call(client, "kiln_publish", example(board));
  p = await current(p);
  p = await change(p, { action: "branch", index: 0 });
  assert.equal(p.directions.length, 9);
  p = await change(p, { action: "undo" });
  assert.equal(p.directions.length, 8);
  assert.deepEqual(p.pick, [0]);
  p = await change(p, { action: "redo" });
  assert.deepEqual(p.pick, [8]);
  p = await change(p, patch({ pick: [8], design: { ...p.design, theme: "glass" } }));
  p = await change(p, { action: "undo" });
  assert.equal(p.design.theme, "porcelain");
  p = await change(p, { action: "redo" });
  assert.equal(p.design.theme, "glass");
  const intro = {
    at: "desktop",
    resolved: false,
    comments: [{ id: "mine", author: { id: "owner", name: "Sam" }, body: "Shorter", createdAt: "Now" }],
  };
  p = await change(p, patch({ draftThreads: { intro } }));
  p = await change(p, { action: "undo" });
  assert.deepEqual(p.draftThreads, {});
  p = await change(p, { action: "redo" });
  assert.deepEqual(p.draftThreads.intro, intro);
  await call(client, "kiln_reply", { board, seq: p.seq, region: "intro", body: "On it" });
  p = await change(await current(p), { action: "undo" });
  assert.equal(p.draftThreads.intro.comments.length, 2);
  p = await change(p, { action: "branch", index: 1 });
  await call(client, "kiln_publish", {
    board,
    batch: "more",
    sections: [],
    directions: [{ name: "One more", placements: [{ id: "intro" }] }],
  });
  p = await change(await current(p), { action: "undo" });
  assert.equal(p.directions.length, 11);
  assert.equal(p.directions.at(-1).name, "One more");
});

test("explain publishes and revises stable targets, preserves pinned conversations and restricts scope", async (t) => {
  const { create, grant, change, current, restart } = await fixture(t);
  const parent = await create();
  const { client } = await grant(parent);
  const { explainExample } = await call(client, "kiln_project", { guide: true });
  const publish = (data) => call(client, "kiln_explain", data);
  const receipt = await publish(explainExample);
  const { board } = receipt;
  assert.deepEqual(await publish(explainExample), receipt);
  await assert.rejects(publish({ ...explainExample, screen: "Different" }), /Batch/);
  assert.equal((await call(client, "kiln_project")).boards.length, 2);
  const get = () => call(client, "kiln_board", { board, guide: true });
  const initial = await get();
  assert.equal(initial.kind, "explain");
  assert.equal(initial.explanation.nodes.length, 4);
  const other = await grant(await create());
  await assert.rejects(call(other.client, "kiln_board", { board }), /not found/i);
  await assert.rejects(call(other.client, "kiln_explain", initial.example), /not found/i);
  await assert.rejects(publish({ ...initial.example, board: parent.key }), /Explain board/);
  await assert.rejects(call(client, "kiln_publish", example(board)), /kiln_explain/);
  const p = await current({ key: board });
  await change(p, approval, 400);
  await change(p, patch({ sketch: { vertical: true, offsets: { unknown: { x: 0, y: 2 } }, strokes: [] } }), 400);
  const comments = [
    {
      id: "question",
      body: "Where does the time go?",
      author: { id: "owner", name: "Sam" },
      createdAt: "Now",
    },
  ];
  const a = await change(
    p,
    patch({
      sketch: { vertical: false, offsets: { browser: { x: 10, y: 7 }, cache: { x: 12, y: 6 } }, strokes: [] },
      draftThreads: { slow: { comments, resolved: false, at: "desktop" } },
    }),
  );
  const event = await call(client, "kiln_wait_for_review", { board, after: p.seq, seconds: 0 });
  const q = event.questions[0];
  assert.equal(q.target, "slow");
  assert.equal(q.commentId, "question");
  await assert.rejects(publish(initial.example), /latest seq/);
  const next = {
    ...initial.example,
    seq: a.seq,
    explanation: { ...initial.explanation, caption: "Changed" },
  };
  await assert.rejects(
    publish({ ...next, explanation: { ...next.explanation, charts: undefined } }),
    /commented object/,
  );
  const updated = await publish(next);
  assert.deepEqual(await publish(next), updated);
  assert.equal((await get()).threads.slow.comments.length, 1);
  const payload = {
    board,
    region: q.region,
    designKey: q.designKey,
    commentId: q.commentId,
    seq: updated.seq,
    body: "The origin takes 380 ms.",
  };
  await call(client, "kiln_reply", payload);
  const replied = await get();
  assert.deepEqual(replied.review.questions, []);
  assert.equal(replied.threads.slow.comments[1].body, payload.body);
  const revision = structuredClone(replied.explanation);
  revision.nodes = revision.nodes.filter((n) => n.id !== "browser");
  revision.edges = revision.edges.filter((e) => e.from !== "browser");
  await publish({ board, batch: "simplify", seq: replied.seq, explanation: revision });
  assert.deepEqual((await get()).sketch.offsets, { cache: { x: 12, y: 6 } });
  await assert.rejects(call(client, "kiln_reply", { ...payload, seq: replied.seq }), /Refresh/);
  await restart();
  const saved = await current(p);
  assert.equal(saved.explanation.caption, "Changed");
  assert.equal(saved.draftThreads.slow.comments.length, 2);
});

test("assistant answers only the targeted question, discards stale responses and keeps failures retryable", async (t) => {
  let run;
  const { create, grant, change, current, api } = await fixture(t, {
    assistant: { name: "Test AI", run: (messages) => run(messages) },
  });
  const p = await create({ kind: "explain" });
  const { client } = await grant(p);
  const { user } = await api("workspace");
  const author = { id: user.id, name: user.name };
  const entry = (id, body) => ({ id, body, author, createdAt: "Now" });
  const one = { at: "mobile", resolved: false, comments: [entry("q1", "What is a hit?")] };
  const turn = await change(
    p,
    patch({
      draftThreads: { fast: one, miss: { ...one, comments: [entry("side", "Private other thread")] } },
    }),
  );
  const ask = (commentId, status = 200) =>
    api("boards/" + p.key + "/answer", { layout: 0, region: "fast", commentId }, status);
  const wait = Promise.withResolvers(),
    started = Promise.withResolvers();
  run = (messages) => {
    started.resolve(messages);
    return wait.promise;
  };
  const pending = ask("q1", 409);
  const sent = await started.promise;
  assert.ok(!JSON.stringify(sent).includes("Private other thread"));
  assert.match(sent[1].content, /Cache hit/);
  assert.match(sent[1].content, /− 400 ms = -380 ms/);
  assert.match(sent[1].content, /96 ms/);
  await call(client, "kiln_reply", { board: p.key, seq: turn.seq, region: "fast", body: "A saved copy." });
  wait.resolve("Late answer");
  await pending;
  const reply = await current(p);
  assert.equal(reply.draftThreads.fast.comments.length, 2);
  await ask("q1", 409);
  reply.draftThreads.fast.comments.push(entry("q2", "And a miss?"));
  await change(reply, patch({ draftThreads: reply.draftThreads }));
  run = () => Promise.reject(Error("provider message with sensitive details"));
  const failure = await ask("q2", 502);
  assert.ok(!failure.error.includes("sensitive"));
  run = async (messages) => {
    assert.deepEqual(
      messages.slice(-3).map((m) => m.content),
      ["What is a hit?", "A saved copy.", "And a miss?"],
    );
    return "A trip to the origin.";
  };
  await ask("q2");
  await ask("q2", 409);
  const saved = await current(p);
  assert.equal(saved.draftThreads.fast.comments.at(-1).author.name, "Test AI");
  assert.equal(saved.draftThreads.fast.comments.length, 4);
  assert.equal(saved.draftThreads.miss.comments.length, 1);
});
