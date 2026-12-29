import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Readable } from "node:stream";
import { Store, requireThat } from "./store.ts";
import { failure, handle, type Options } from "./api.ts";

const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".txt": "text/plain",
  ".md": "text/plain",
};
async function staticFile(path: string, res: ServerResponse, mounted: boolean) {
  if (path === "/") path = "/index.html";
  const type = mime[extname(path)];
  requireThat(
    type && (path === "/index.html" || path === "/third-party-notices.txt" || /^\/assets\/[\w.-]+$/.test(path)),
    "Not found.",
    404,
  );
  const file = await readFile(new URL((mounted ? "../.cache/hosted" : "../dist") + path, import.meta.url)).catch(
    () => null,
  );
  requireThat(file, "Not found. Run pnpm studio to build the client.", 404);
  res.writeHead(200, {
    "content-type": type,
    "cache-control": path.startsWith("/assets/") ? "public,max-age=31536000,immutable" : "no-cache",
  });
  res.end(file);
}

export function studio(
  file: string,
  origin?: string,
  registration = true,
  settings: Pick<Options, "assistant" | "inviteDigest"> = {},
) {
  const { serve, close } = studioHandler(file, origin, registration, settings);
  return createServer(serve).on("close", close);
}

export function studioHandler(
  file: string,
  origin?: string,
  registration = true,
  settings: Pick<Options, "assistant" | "inviteDigest"> = {},
) {
  const publicUrl = origin ? new URL(origin) : null;
  if (publicUrl && (publicUrl.protocol !== "https:" || publicUrl.origin !== origin))
    throw Error("STUDIO_ORIGIN must be an HTTPS origin with no trailing slash.");
  const sql = new DatabaseSync(file);
  sql.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;");
  const db = new Store(sql);
  async function serve(req: IncomingMessage, res: ServerResponse) {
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
      const url = new URL(req.url ?? "/", base);
      const mounted = url.pathname.startsWith("/studio/");
      const path = mounted ? url.pathname.slice(7) : url.pathname;
      requireThat(!req.headers.origin || req.headers.origin === base, "Unrecognized origin.", 403);

      if (!path.startsWith("/api/") && path !== "/mcp") {
        requireThat(req.method === "GET" || req.method === "HEAD", "Method not allowed.", 405);
        await staticFile(path, res, mounted);
        return;
      }
      const headers = new Headers();
      for (const [name, value] of Object.entries(req.headers))
        if (value) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
      const init: RequestInit & { duplex?: "half" } = { method: req.method, headers };
      if (req.method === "POST") {
        init.body = Readable.toWeb(req) as ReadableStream;
        init.duplex = "half";
      }
      const response = await handle(db, new Request(url, init), {
        origin: base,
        registration,
        ...settings,
        ip: req.socket.remoteAddress ?? "local",
      });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(new Uint8Array(await response.arrayBuffer()));
    } catch (error) {
      if (res.headersSent) {
        res.end();
        return;
      }
      const r = failure(error);
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(await r.text());
    }
  }
  return { serve, close: () => sql.close() };
}
