import { Buffer } from "node:buffer";
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { makeBoard, type NewBoard, type Project, type User, type Access } from "../src/model.ts";
import { knownTheme } from "./source.ts";

// A saved board may outlive its theme. Upgrade the working copy on read, leaving
// the historical revisions and the frozen React handoff exactly as approved.
function readBoard(doc: unknown): Project {
  const board = JSON.parse(String(doc)) as Project;
  const current = (theme: string) => (knownTheme(theme) ? theme : "porcelain");
  board.defaultTheme = current(board.defaultTheme);
  board.design.theme = current(board.design.theme);
  if (board.task) board.task.design.theme = current(board.task.design.theme);
  for (const [index, theme] of Object.entries(board.overrides)) board.overrides[Number(index)] = current(theme);
  return board;
}

export class Problem extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export function requireThat(value: unknown, message: string, status = 400): asserts value {
  if (!value) throw new Problem(status, message);
}
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const random = () => randomBytes(32).toString("base64url");
const passwordHash = (password: string, salt: string, compact: boolean) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      compact
        ? { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
        : { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(512),
  name: z.string().trim().min(2).max(80).optional(),
  remember: z.boolean().optional(),
});
type Owner = User & { salt: string; password: string };
export type Grant = { project: string; owner: string; client: string; id: string };

type Value = string | number | null;
export interface Database {
  exec(sql: string): void;
  prepare(sql: string): {
    run(...args: Value[]): { changes: number | bigint };
    get(...args: Value[]): Record<string, unknown> | undefined;
    all(...args: Value[]): Record<string, unknown>[];
  };
  transactionSync?<T>(fn: () => T): T;
}
export class Store {
  db: Database;
  busy = 0;
  constructor(db: Database) {
    this.db = db;
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT, email TEXT UNIQUE, salt TEXT, password TEXT);
      CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, owner TEXT REFERENCES users, expires INTEGER);
      CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, owner TEXT REFERENCES users, name TEXT);
      CREATE TABLE IF NOT EXISTS boards (id TEXT PRIMARY KEY, project TEXT REFERENCES projects, seq INTEGER, doc TEXT, updated INTEGER);
      CREATE TABLE IF NOT EXISTS canvas_history (board TEXT PRIMARY KEY REFERENCES boards, entries TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS grants (id TEXT PRIMARY KEY, project TEXT REFERENCES projects, hash TEXT UNIQUE, client TEXT, used INTEGER);
      CREATE TABLE IF NOT EXISTS approvals (board TEXT REFERENCES boards, revision INTEGER, artifact TEXT, PRIMARY KEY(board,revision));
      CREATE TABLE IF NOT EXISTS batches (board TEXT REFERENCES boards, batch TEXT, hash TEXT, response TEXT, PRIMARY KEY(board,batch));
      CREATE TABLE IF NOT EXISTS presentations (project TEXT REFERENCES projects, batch TEXT, board TEXT REFERENCES boards, screen TEXT, theme TEXT, PRIMARY KEY(project,batch));
      CREATE TABLE IF NOT EXISTS invitations (digest TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, start INTEGER, count INTEGER);
    `);
  }
  transaction<T>(fn: () => T): T {
    if (this.db.transactionSync) return this.db.transactionSync(fn);
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const value = fn();
      this.db.exec("COMMIT");
      return value;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
  async login(register: boolean, input: unknown, ip: string, invitation?: string) {
    const { email, password, name, remember } = credentials.parse(input);
    if (register)
      requireThat(name && password.length >= 12, "Use a name and a password of at least 12 characters.");
    const now = Date.now();
    this.db.prepare("DELETE FROM attempts WHERE start<?").run(now - 900000);
    for (const [key, limit] of [
      [hash(email), 12],
      [hash("ip" + ip), 75],
    ] as const) {
      const row = this.db
        .prepare(
          "INSERT INTO attempts VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
        )
        .get(key, now)!;
      requireThat(Number(row.count) <= limit, "Too many attempts. Try again in 15 minutes.", 429);
    }
    requireThat(this.busy < (this.db.transactionSync ? 1 : 4), "Sign-in is busy. Try again shortly.", 429);
    const account = this.db.prepare("SELECT * FROM users WHERE email=?").get(email) as Owner | undefined;
    // Workers share a bounded isolate. Use the lower-memory scrypt profile there.
    const salt = account?.salt ?? (this.db.transactionSync ? "s3:" : "") + random();
    this.busy++;
    let key: Buffer;
    try {
      key = await passwordHash(password, salt, salt.startsWith("s3:"));
    } finally {
      this.busy--;
    }
    const user = account?.id ?? randomUUID();
    if (register) {
      this.transaction(() => {
        if (invitation)
          requireThat(
            this.db.prepare("INSERT OR IGNORE INTO invitations VALUES(?)").run(invitation).changes,
            "That invitation has already been used.",
            403,
          );
        const result = this.db
          .prepare("INSERT OR IGNORE INTO users VALUES(?,?,?,?,?)")
          .run(user, name!, email, salt, key.toString("hex"));
        requireThat(result.changes, "Could not create this account. Try signing in.", 409);
      });
    } else
      requireThat(
        account && timingSafeEqual(Buffer.from(account.password, "hex"), key),
        "Incorrect email or password.",
        401,
      );
    this.db.prepare("DELETE FROM attempts WHERE key=?").run(hash(email));
    this.db.prepare("DELETE FROM sessions WHERE expires<=?").run(now);
    const token = random(),
      seconds = remember ? 30 * 86400 : 86400;
    this.db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(hash(token), user, now + seconds * 1000);
    return { token, seconds: remember ? seconds : undefined };
  }
  session(token: string) {
    return this.db
      .prepare(
        "SELECT id,name,email FROM users JOIN sessions ON users.id=sessions.owner WHERE hash=? AND expires>?",
      )
      .get(hash(token), Date.now()) as User | undefined;
  }
  logout(token: string) {
    this.db.prepare("DELETE FROM sessions WHERE hash=?").run(hash(token));
  }
  create(user: string, form: NewBoard) {
    const key = randomUUID();
    if (form.projectId) {
      const parent = this.db
        .prepare("SELECT name FROM projects WHERE id=? AND owner=?")
        .get(form.projectId, user);
      requireThat(parent, "Project not found.", 404);
      form = { ...form, name: String(parent.name) };
    } else this.db.prepare("INSERT INTO projects VALUES(?,?,?)").run(key, user, form.name);
    const p = makeBoard(key, form);
    this.db.prepare("INSERT INTO boards VALUES(?,?,0,?,?)").run(key, p.projectId, JSON.stringify(p), Date.now());
    return p;
  }
  owned(owner: string, id: string) {
    const data = this.db
      .prepare(
        "SELECT doc FROM boards JOIN projects ON boards.project=projects.id WHERE boards.id=? AND projects.owner=?",
      )
      .get(id, owner);
    requireThat(data, "Board not found.", 404);
    return readBoard(data.doc);
  }
  list(project: string) {
    return this.db
      .prepare("SELECT id,doc FROM boards WHERE project=? ORDER BY updated DESC")
      .all(project)
      .map((row) => readBoard(row.doc));
  }
  workspace(user: User, tag?: string) {
    const rows = this.db
      .prepare(
        "SELECT boards.id,seq,updated FROM boards JOIN projects ON projects.id=boards.project WHERE owner=? ORDER BY updated DESC",
      )
      .all(user.id);
    const grants = this.db
      .prepare(
        "SELECT grants.id,project,client,used FROM grants JOIN projects ON projects.id=grants.project WHERE owner=?",
      )
      .all(user.id);
    const etag = '"' + hash(JSON.stringify([user.id, rows, grants])) + '"';
    if (etag === tag) return { etag };
    const access: Record<string, Access[]> = {};
    for (const g of grants)
      (access[String(g.project)] ??= []).push({
        id: String(g.id),
        client: String(g.client),
        used: g.used === null ? null : Number(g.used),
      });
    const boards = rows.map((r) => this.owned(user.id, String(r.id)));
    const updated = Object.fromEntries(rows.map((row) => [String(row.id), Number(row.updated)]));
    return { etag, data: { user, boards, access, updated } };
  }
  save(p: Project) {
    const seq = p.seq++;
    const doc = JSON.stringify(p);
    requireThat(
      Buffer.byteLength(doc) <= 5 * 1024 * 1024,
      "Board is full. Start another board in this project.",
      413,
    );
    const result = this.db
      .prepare("UPDATE boards SET seq=?,doc=?,updated=? WHERE id=? AND seq=?")
      .run(p.seq, doc, Date.now(), p.key, seq);
    requireThat(result.changes, "Board changed. Refresh and retry.", 409);
    return p;
  }
  grant(project: string, client: string) {
    const token = "kiln_" + random();
    this.db.prepare("INSERT INTO grants VALUES(?,?,?,?,NULL)").run(randomUUID(), project, hash(token), client);
    return token;
  }
  revoke(project: string, id: string) {
    this.db.prepare("DELETE FROM grants WHERE project=? AND id=?").run(project, id);
  }
  authorize(token: string) {
    const g = this.db
      .prepare(
        "SELECT grants.id,project,owner,client FROM grants JOIN projects ON projects.id=grants.project WHERE hash=?",
      )
      .get(hash(token)) as Grant | undefined;
    requireThat(g, "Provide a valid Studio project token.", 401);
    this.db
      .prepare("UPDATE grants SET used=? WHERE id=? AND (used IS NULL OR used<?)")
      .run(Date.now(), g.id, Date.now() - 10000);
    return g;
  }
  artifact(board: string, revision: number) {
    const row = this.db
      .prepare("SELECT artifact FROM approvals WHERE board=? AND revision=?")
      .get(board, revision);
    requireThat(row, "That revision has not been approved.", 404);
    return JSON.parse(String(row.artifact));
  }
}
