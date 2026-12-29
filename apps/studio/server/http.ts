import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { z } from "zod";
import { Store, requireThat, Problem } from "./store.ts";
import { board, client, mutation } from "./schema.ts";
import { edit, buttonStudy, publish } from "./boards.ts";
import { serveMcp } from "./mcp.ts";

async function json(req: IncomingMessage): Promise<unknown> {
  requireThat(req.headers["content-type"]?.split(";")[0] === "application/json", "Expected JSON.", 415);
  let bytes = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    requireThat(bytes <= 512 * 1024, "Request too large. Submit a smaller batch.", 413);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new Problem(400, "Invalid JSON.");
  }
}
function send(res: ServerResponse, value: unknown, status = 200) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(value));
}
const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".txt": "text/plain",
  ".md": "text/plain",
};
async function staticFile(path: string, res: ServerResponse) {
  if (path === "/") path = "/index.html";
  const type = mime[extname(path)];
  requireThat(
    type && (path === "/index.html" || path === "/third-party-notices.txt" || /^\/assets\/[\w.-]+$/.test(path)),
    "Not found.",
    404,
  );
  const file = await readFile(new URL("../dist" + path, import.meta.url)).catch(() => null);
  requireThat(file, "Not found. Run pnpm studio to build the client.", 404);
  res.writeHead(200, {
    "content-type": type,
    "cache-control": path.startsWith("/assets/") ? "public,max-age=31536000,immutable" : "no-cache",
  });
  res.end(file);
}

export function studio(file: string, origin?: string, registration = true) {
  const publicUrl = origin ? new URL(origin) : null;
  if (publicUrl && (publicUrl.protocol !== "https:" || publicUrl.origin !== origin))
    throw Error("STUDIO_ORIGIN must be an HTTPS origin with no trailing slash.");
  const db = new Store(file);
  const cookieName = publicUrl ? "__Host-kiln_studio" : "kiln_studio";
  const cookie = (value: string, seconds?: number) =>
    cookieName +
    "=" +
    value +
    "; HttpOnly; Path=/; SameSite=Strict" +
    (publicUrl ? "; Secure" : "") +
    (seconds === undefined ? "" : "; Max-Age=" + seconds);
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    try {
      const host = req.headers.host;
      const local = ["localhost:" + req.socket.localPort, "127.0.0.1:" + req.socket.localPort];
      requireThat(host && (publicUrl ? host === publicUrl.host : local.includes(host)), "Unrecognized host.", 403);
      const base = publicUrl?.origin ?? "http://" + host;
      const path = new URL(req.url ?? "/", base).pathname;
      requireThat(!req.headers.origin || req.headers.origin === base, "Unrecognized origin.", 403);
      if (path === "/mcp") {
        const token = req.headers.authorization?.match(/^Bearer (kiln_[\w-]+)$/i)?.[1];
        if (!token) res.setHeader("WWW-Authenticate", "Bearer");
        requireThat(token, "Send a Studio project token.", 401);
        db.authorize(token);
        if (req.method !== "POST") {
          res.setHeader("Allow", "POST");
          return send(res, { error: "Use a Streamable HTTP POST." }, 405);
        }
        await serveMcp(db, token, req, res, await json(req));
        return;
      }
      if (!path.startsWith("/api/")) {
        requireThat(req.method === "GET" || req.method === "HEAD", "Method not allowed.", 405);
        await staticFile(path, res);
        return;
      }
      const post = req.method === "POST";
      requireThat(post || req.method === "GET", "Method not allowed.", 405);
      if (post) requireThat(req.headers.origin === base, "Submit from the Studio origin.", 403);
      const value = post ? await json(req) : undefined;
      const session =
        req.headers.cookie
          ?.split(/;\s*/)
          .find((c) => c.startsWith(cookieName + "="))
          ?.slice(cookieName.length + 1) ?? "";
      if (post && (path === "/api/register" || path === "/api/login")) {
        requireThat(path !== "/api/register" || registration, "Registration is closed.", 403);
        const { token, seconds } = await db.login(
          path === "/api/register",
          value,
          req.socket.remoteAddress ?? "local",
        );
        db.logout(session);
        res.setHeader("Set-Cookie", cookie(token, seconds));
        return send(res, { ok: true });
      }
      if (post && path === "/api/logout") {
        db.logout(session);
        res.setHeader("Set-Cookie", cookie("", 0));
        return send(res, { ok: true });
      }
      const user = db.session(session);
      if (!user && !post && path === "/api/workspace") return send(res, { user: null, registration });
      requireThat(user, "Sign in again to continue.", 401);
      if (!post && path === "/api/workspace") {
        const { data, etag } = db.workspace(user, req.headers["if-none-match"]);
        res.setHeader("ETag", etag);
        if (!data) {
          res.writeHead(304);
          res.end();
          return;
        }
        return send(res, data);
      }
      if (post && path === "/api/boards")
        return send(
          res,
          db.transaction(() => {
            const form = board.parse(value);
            const p = db.create(user.id, form);
            if (form.kind === "buttons") publish(db, p, buttonStudy(p.key));
            return p;
          }),
          201,
        );
      const match = path.match(/^\/api\/boards\/([\w-]+)(?:\/(grant|revoke|handoff)(?:\/(\d+))?)?$/);
      requireThat(match, "Route not found.", 404);
      const [, key, action, id] = match;
      const response = db.transaction(() => {
        const p = db.owned(user.id, key);
        if (!post && action === "handoff" && id) return db.artifact(key, Number(id));
        requireThat(post && !id, "Route not found.", 404);
        if (action === "grant")
          return { token: db.grant(p.projectId, z.strictObject({ client }).parse(value).client) };
        if (action === "revoke") {
          db.revoke(p.projectId, z.strictObject({ id: z.uuid() }).parse(value).id);
          return { ok: true };
        }
        requireThat(!action, "Route not found.", 404);
        const change = mutation.parse(value);
        return edit(db, p, change.seq, change.operation);
      });
      send(res, response);
    } catch (error) {
      if (res.headersSent) {
        res.end();
        return;
      }
      if (error instanceof Problem) {
        send(res, { error: error.message }, error.status);
        return;
      }
      if (error instanceof z.ZodError) {
        const issue = error.issues[0];
        send(res, { error: issue.path.join(".") + " " + issue.message }, 400);
        return;
      }
      console.error(error);
      send(res, { error: "Studio could not complete the request." }, 500);
    }
  });
  server.on("close", () => db.db.close());
  return server;
}
