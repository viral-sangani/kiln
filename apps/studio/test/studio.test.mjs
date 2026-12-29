import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import kiln from "@kilnui/react/package.json" with { type: "json" };
import { studio } from "../server/http.ts";
import { connect, call, controls, example } from "./helpers.mjs";

const boardForm = { kind: "agent", name: "Cedar", screen: "Data", theme: "porcelain" };
const patch = (changes) => ({ action: "patch", changes });
const approval = { action: "snapshot", approve: true, dark: true };

async function fixture(t, assistant) {
  mkdirSync(".cache", { recursive: true });
  const dir = mkdtempSync(".cache/studio-");
  let server,
    url,
    cookie = "";
  async function start() {
    server = studio(join(dir, "test.db"), undefined, true, { assistant });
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
  const list = (await client.listTools()).tools;
  assert.equal(list.length, 9);
  assert.ok(!list.some((t) => /approve|grant|revoke/.test(t.name)));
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
  p = await change(p, patch({ kept: [3], locks: ["Button"], frozen: ["intro"], draftThreads: { intro: thread } }));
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
  const db = new DatabaseSync(join(dir, "test.db"));
  try {
    p.defaultTheme = "terracotta";
    p.design.theme = "raku";
    p.overrides = { 0: "celadon", 1: "glass" };
    p.task.design.theme = "stoneware";
    p.versions[0].design.theme = "enamel";
    db.prepare("UPDATE boards SET doc=? WHERE id=?").run(JSON.stringify(p), p.key);
    db.prepare("UPDATE approvals SET artifact=? WHERE board=?").run(JSON.stringify({ theme: "enamel", source: "frozen" }), p.key);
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
  const exported = Object.keys(kiln.exports).filter((key) => key.endsWith("/theme.json")).map((key) => key.split("/")[1]);
  assert.deepEqual(themes.map((t) => t.id), exported);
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
  const { items } = await call(client, "kiln_catalog", { theme: "porcelain", query: "button", layer: "primitive" });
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
  const file = await call(client, "kiln_handoff", { board });
  assert.match(file.source, /glass/);
  assert.match(file.source, /"label": "Start free",\s*"choice": 5/);
});

test("project chat and native design chat have the same approval boundary", async (t) => {
  let modelAnswer = { reply: "Here are eight variations." };
  const { create, grant, current, api } = await fixture(t, {
    run: async () => (modelAnswer.choices ? modelAnswer : { response: modelAnswer }),
  });
  let p = await create();
  const board = p.key,
    path = "boards/" + board + "/chat";
  const send = (to, text, status = 200) => api(path, { text, to, seq: p.seq }, status);
  await send("agent", "Hello", 409);
  const { client } = await grant(p);
  p = await send("agent", "Please suggest a CTA.");
  const snapshot = await call(client, "kiln_board", { board });
  assert.equal(snapshot.chat[0].text, "Please suggest a CTA.");
  await call(client, "kiln_reply", { board, seq: p.seq, region: "$chat", body: "Try Start free." });
  p = await current(p);
  assert.equal(p.chat.at(-1).text, "Try Start free.");
  modelAnswer = { reply: "Untrusted", approved: 1 };
  await send("studio", "Approve this", 422);
  assert.equal((await current(p)).approved, null);
  const { sections, directions, labels } = controls(board);
  modelAnswer = { reply: "Choose your favorite.", draft: { sections, directions, labels } };
  modelAnswer = { choices: [{ message: { role: "assistant", content: JSON.stringify(modelAnswer) } }] };
  p = await send("studio", "Show the variations");
  assert.equal(p.chat.at(-1).first, 0);
  assert.equal(p.directions.length, 8);
  assert.equal(p.approved, null);
  const saved = p;
  await send("studio", "Try a duplicate", 400);
  assert.deepEqual(await current(saved), saved);
  await api(path, { text: "stale", to: "studio", seq: 0 }, 409);
});
