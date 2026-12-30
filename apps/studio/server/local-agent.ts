// Local only. The OS account running the agent owns this private Studio data
// directory. Neither the account nor the workspace can be selected by a tool call.
import { randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { studioTools } from "./mcp.ts";
import { hash, requireThat, Store, type Grant } from "./store.ts";

const workspace = realpathSync(process.argv[2] || process.cwd());
const projectName = (process.argv[4]?.trim() || basename(workspace) || "Local").slice(0, 100);
const base = new URL(process.argv[3] || "http://127.0.0.1:4174/");
if (
  base.protocol !== "http:" ||
  !["localhost", "127.0.0.1"].includes(base.hostname) ||
  !["/", "/studio/"].includes(base.pathname) ||
  base.username ||
  base.password ||
  base.search ||
  base.hash
)
  throw Error("Choose the local Studio root URL.");
const dir = process.env.STUDIO_DATA ?? join(homedir(), ".kiln", "studio");
process.umask(0o077);
const sql = new DatabaseSync(join(dir, "studio.sqlite"));
sql.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;");
const db = new Store(sql);
// Keep a tombstone when access is revoked. Restarting an agent cannot silently
// restore access or grant itself a different project.
sql.exec("CREATE TABLE IF NOT EXISTS local_agents (workspace TEXT PRIMARY KEY, grant_id TEXT UNIQUE)");
const key = hash(workspace);
function scope(create = false): Grant | undefined {
  const existing = sql.prepare("SELECT grant_id FROM local_agents WHERE workspace=?").get(key);
  if (!existing) {
    if (!create) return;
    const users = sql.prepare("SELECT id FROM users LIMIT 2").all();
    requireThat(users.length, "Sign in to local Studio once before publishing.");
    requireThat(users.length === 1, "Multiple Studio accounts on this Mac. Use a scoped HTTP connection.");
    const project = randomUUID();
    const id = randomUUID();
    // The caller holds a write transaction including the actual publication.
    sql.prepare("INSERT INTO projects VALUES(?,?,?)").run(project, users[0].id, projectName);
    // No bearer token can address this grant. It only works over local stdio.
    sql.prepare("INSERT INTO grants VALUES(?,?,?,'T3 Code',NULL)").run(id, project, "local:" + id);
    sql.prepare("INSERT INTO local_agents VALUES(?,?)").run(key, id);
    return scope();
  }
  const grant = sql
    .prepare(
      "SELECT grants.id,project,owner,client FROM grants JOIN projects ON projects.id=grants.project WHERE grants.id=? AND grants.hash=?",
    )
    .get(existing.grant_id, "local:" + existing.grant_id) as Grant | undefined;
  requireThat(grant, "Local access revoked. Use a new scoped connection.", 403);
  sql
    .prepare("UPDATE grants SET used=? WHERE id=? AND (used IS NULL OR used<?)")
    .run(Date.now(), grant.id, Date.now() - 10000);
  return grant;
}

const server = studioTools(db, scope, base);
server.server.onclose = () => sql.close();
await server.connect(new StdioServerTransport());
