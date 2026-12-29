#!/usr/bin/env node
/*
 * Serves the built site (dist/) the way its host does (cloudflare.config.ts: Cloudflare static assets, html_handling
 * "auto-trailing-slash", not_found_handling "404-page"), so what is checked here is what the public gets:
 *
 *   /charts            dist/charts.html               /charts.html and /charts/ redirect to /charts
 *   /                  dist/index.html                 an unknown address: dist/404.html, status 404
 *   _redirects         followed first                  _headers: every matching rule, values of a repeated header joined
 *
 * Responses are compressed with brotli and carry an ETag, and HTML gets the host's default Cache-Control.
 *
 *   node scripts/serve.mjs [--port 4173] [--dir dist]      (pnpm --filter @kiln/playground preview)
 *   import { serve } from "./serve.mjs"; const { port, close } = await serve({ dir, port: 0 });
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, isAbsolute, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants } from "node:zlib";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml",
  ".woff2": "font/woff2",
};

/** `_headers`: [pattern, [name, value][]] in file order. */
function readHeaders(dir) {
  const file = join(dir, "_headers");
  if (!existsSync(file)) return [];
  const rules = [];
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) rules.push([line.trim(), []]);
    else {
      if (line.trim().startsWith("!")) {
        rules.at(-1)?.[1].push([line.trim().slice(1).trim(), null]); // Takes the header off.
        continue;
      }
      const at = line.indexOf(":");
      rules.at(-1)?.[1].push([line.slice(0, at).trim(), line.slice(at + 1).trim()]);
    }
  }
  // The host runs matching rules in the byte order of their patterns.
  return rules.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

const patternOf = (pattern) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/:\w+/g, "[^/]+")}$`);

function readRedirects(dir) {
  const file = join(dir, "_redirects");
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split(/\s+/))
    .map(([from, to, code = "302"]) => ({ from, to, code: Number(code) }));
}

/** The file for a path, or a redirect, the way html_handling "auto-trailing-slash" decides. */
function resolve(dir, pathname) {
  const file = (path) => {
    const full = normalize(join(dir, path));
    return full.startsWith(dir) && existsSync(full) && statSync(full).isFile() ? full : null;
  };
  if (pathname.endsWith(".html")) {
    const bare = pathname.slice(0, -".html".length);
    if (file(pathname)) return { redirect: bare.endsWith("/index") ? bare.slice(0, -"index".length) : bare };
  }
  if (pathname !== "/" && pathname.endsWith("/")) {
    if (file(`${pathname}index.html`)) return { file: file(`${pathname}index.html`) };
    if (file(`${pathname.slice(0, -1)}.html`)) return { redirect: pathname.slice(0, -1) };
  }
  const exact = pathname !== "/" && !pathname.endsWith("/") && file(pathname);
  if (exact) return { file: exact };
  if (pathname === "/") return file("/index.html") ? { file: file("/index.html") } : null;
  if (file(`${pathname}.html`)) return { file: file(`${pathname}.html`) };
  if (file(`${pathname}/index.html`)) return { redirect: `${pathname}/` };
  return null;
}

export function serve({ dir, port = 0 } = {}) {
  const root = normalize(dir);
  const headerRules = readHeaders(root);
  const redirects = readRedirects(root);
  const cache = new Map();
  const server = createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      pathname = url.pathname;
    }
    const extra = (path) => {
      const out = new Map();
      for (const [pattern, headers] of headerRules)
        if (patternOf(pattern).test(path))
          for (const [name, value] of headers) {
            const key = name.toLowerCase();
            if (value === null) {
              out.delete(key);
              continue;
            }
            out.set(key, out.has(key) ? `${out.get(key)}, ${value}` : value);
          }
      return Object.fromEntries(out);
    };
    const moved = redirects.find((rule) => patternOf(rule.from).test(pathname));
    if (moved) {
      const pattern = moved.from.split("/");
      const parts = url.pathname.split("/");
      const to = moved.to.replace(/:\w+/g, (part) => parts[pattern.indexOf(part)] ?? part);
      response.writeHead(moved.code, { location: to + url.search });
      return response.end();
    }
    const found = resolve(root, pathname);
    if (found?.redirect) {
      response.writeHead(307, { location: `${found.redirect}${url.search}` });
      return response.end();
    }
    const status = found ? 200 : 404;
    const file = found?.file ?? join(root, "404.html");
    if (!existsSync(file)) {
      response.writeHead(404);
      return response.end();
    }
    let entry = cache.get(file);
    if (!entry) {
      const raw = readFileSync(file);
      const type = TYPES[extname(file)] ?? "application/octet-stream";
      const compress = /^(text|application\/(json|xml))|svg/.test(type);
      entry = {
        type,
        etag: `"${createHash("sha1").update(raw).digest("hex").slice(0, 16)}"`,
        body: compress ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }) : raw,
        compressed: compress,
        raw,
      };
      cache.set(file, entry);
    }
    if (status === 200 && request.headers["if-none-match"] === entry.etag) {
      response.writeHead(304, { etag: entry.etag });
      return response.end();
    }
    const brotli = entry.compressed && /\bbr\b/.test(request.headers["accept-encoding"] ?? "");
    response.writeHead(status, {
      "content-type": entry.type,
      etag: entry.etag,
      "cache-control": "public, max-age=0, must-revalidate",
      ...(brotli && { "content-encoding": "br" }),
      ...extra(pathname),
    });
    response.end(brotli || !entry.compressed ? entry.body : entry.raw);
  });
  return new Promise((done) => server.listen(port, "127.0.0.1", () => done({ port: server.address().port, close: () => server.close() })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name, fallback) => {
    const at = process.argv.indexOf(`--${name}`);
    return at > 0 ? process.argv[at + 1] : fallback;
  };
  const asked = arg("dir", "dist");
  const dir = `${isAbsolute(asked) ? asked : fileURLToPath(new URL(`../${asked}`, import.meta.url))}/`;
  const { port } = await serve({ dir, port: Number(arg("port", 4173)) });
  console.log(`serve: the built site on http://localhost:${port}`);
}
