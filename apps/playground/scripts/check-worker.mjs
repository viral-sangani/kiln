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
  const p = await call("api/boards", { name: "Samples", kind: "buttons", theme: "enamel", screen: "Study" }, 201);
  assert.equal(p.directions.length, 8);
  const { token } = await call("api/boards/" + p.key + "/grant", { client: "Claude Code" });
  const rpc = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "kiln_board", arguments: { board: p.key } },
  };
  const auth = { accept: "application/json, text/event-stream", authorization: "Bearer " + token };
  const response = await call("mcp", rpc, 200, auth);
  assert.equal(response.result.structuredContent.directions.length, 8);
  const access = await call("api/workspace");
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
