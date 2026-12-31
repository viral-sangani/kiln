import { strict as assert } from "node:assert";
import { createHash, randomUUID } from "node:crypto";
import { join } from "node:path";
import { getWorkerBundleDir } from "@cloudflare/build-output-utils";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import config from "../cloudflare.config.ts";

const invite = randomUUID();
const origin = "https://kiln.sidemaxx.ing";
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: join(getWorkerBundleDir(process.cwd()), "worker.mjs"),
    compatibilityDate: config.worker.compatibilityDate,
    compatibilityFlags: config.worker.compatibilityFlags,
    bindings: { STUDIO_INVITE_HASH: createHash("sha256").update(invite).digest("hex") },
    durableObjects: { Studio: { className: "Studio", useSQLite: true } },
  }),
);
let cookie = "";
async function call(path, data, status = 200, headers = {}) {
  const r = await mf.dispatchFetch(origin + "/studio/" + path, {
    method: data ? "POST" : "GET",
    headers: { cookie, origin, "content-type": "application/json", ...headers },
    body: data ? JSON.stringify(data) : undefined,
  });
  const text = await r.text();
  assert.equal(r.status, status, path + " returned " + r.status + " " + text.slice(0, 150));
  if (r.headers.has("set-cookie")) {
    assert.match(r.headers.get("set-cookie"), /^__Host-kiln_studio=.*; Secure/);
    cookie = r.headers.get("set-cookie").split(";")[0];
  }
  return JSON.parse(text);
}
try {
  assert.equal((await call("api/workspace")).invited, true);
  const account = { email: "studio@example.com", password: randomUUID(), name: "Studio Owner" };
  await call("api/register", { ...account, invite: "invalid" }, 403);
  await call("api/register", { ...account, invite });
  await call("api/register", { ...account, email: "second@example.com", invite }, 403);
  const { token, projectId } = await call("api/connections", { client: "T3 Code" }, 201);
  assert.equal((await call("api/workspace")).boards.length, 0);
  const auth = { accept: "application/json, text/event-stream", authorization: "Bearer " + token };
  const list = { jsonrpc: "2.0", id: 10, method: "tools/list", params: {} };
  await call("mcp", list, 401);
  const { tools } = (await call("mcp", list, 200, auth)).result;
  for (const name of ["kiln_present", "kiln_publish"]) {
    const tool = tools.find((tool) => tool.name === name);
    assert.equal(tool.inputSchema.properties.sections.items.properties.columns.items.type, "string");
  }
  const first = {
    jsonrpc: "2.0",
    id: 0,
    method: "tools/call",
    params: {
      name: "kiln_present",
      arguments: {
        screen: "Study",
        theme: "glass",
        batch: "first",
        sections: [{ id: "cta", type: "Controls", title: "Call to action", controls: ["Button"] }],
        directions: Array.from({ length: 8 }, (_, i) => ({
          name: "Variant " + (i + 1),
          placements: [{ id: "cta" }],
          treatments: { Button: i },
        })),
      },
    },
  };
  const shared = (await call("mcp", first, 200, auth)).result.structuredContent;
  const p = { key: shared.board, projectId };
  assert.equal(shared.url, origin + "/studio/#" + p.key);
  assert.equal((await call("mcp", first, 200, auth)).result.structuredContent.url, shared.url);
  assert.equal((await call("api/workspace")).boards.length, 1);
  const rpc = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "kiln_board", arguments: { board: p.key } },
  };
  const response = await call("mcp", rpc, 200, auth);
  assert.equal(response.result.structuredContent.directions.length, 8);
  const live = response.result.structuredContent;
  assert.equal(live.url, origin + "/studio/#" + p.key);
  const access = await call("api/workspace");
  assert.equal("assistant" in access, false);
  await call("api/boards/" + p.key + "/chat", {}, 404);
  const approved = await call("api/boards/" + p.key, {
    seq: live.seq,
    operation: { action: "snapshot", approve: true, dark: true },
  });
  const part = await call("api/boards/" + p.key + "/handoff/1?part=control%3AButton");
  assert.match(part.source, /@kilnui\/react\/glass/);
  assert.ok(part.tokens["--kiln-ink"]);
  const review = await call(
    "mcp",
    {
      ...rpc,
      params: { name: "kiln_wait_for_review", arguments: { board: p.key, after: live.seq, seconds: 0 } },
    },
    200,
    auth,
  );
  assert.equal(review.result.structuredContent.approved, approved.approved);
  const append = {
    ...rpc,
    params: {
      name: "kiln_publish",
      arguments: {
        board: p.key,
        batch: "second",
        sections: [{ id: "heading", type: "Heading", title: "Join the team" }],
        directions: [{ name: "Join", placements: [{ id: "heading" }, { id: "cta" }] }],
      },
    },
  };
  const revision = (await call("mcp", append, 200, auth)).result.structuredContent;
  assert.equal(revision.total, 9);
  assert.equal(revision.url, shared.url);
  await call("api/boards/" + p.key + "/revoke", { id: access.access[p.projectId][0].id });
  await call("mcp", rpc, 401, auth);
  await call("api/logout", {});
  assert.equal((await call("api/workspace")).registration, false);
  await call("api/login", account);
  assert.equal((await call("api/workspace")).boards[0].key, p.key);
  console.log("Cloudflare Studio passed invitation, session, storage, MCP and revocation checks.");
} finally {
  await mf.dispose();
}
