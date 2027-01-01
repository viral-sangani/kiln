import { answer, question, type Assistant } from "./answers.ts";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hash, type Store, requireThat, Problem } from "./store.ts";
import { board, client, mutation } from "./schema.ts";
import { edit, buttonStudy, publish } from "./boards.ts";
import { serveMcp } from "./mcp.ts";

import { selectArtifact } from "./source.ts";
import { subscriptions } from "./subscriptions.ts";
export type Options = {
  origin: string;
  registration: boolean;
  ip: string;
  inviteDigest?: string;
  assistant?: Assistant;
};
export const MAX_BODY = 512 * 1024;
const noStore = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
function send(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { ...noStore, ...headers } });
}
export function failure(error: unknown) {
  if (error instanceof Problem)
    return send(
      { error: error.message },
      error.status,
      error.status === 401 ? { "WWW-Authenticate": "Bearer" } : {},
    );
  if (error instanceof z.ZodError) {
    const issue = error.issues[0];
    const path = issue.path.join(".");
    if (path.startsWith("operation.changes.explanation")) {
      const field = issue.path
        .slice(3)
        .map((k) => (typeof k === "number" ? "[" + k + "]" : "." + String(k)))
        .join("");
      return send({ error: "Check " + (field.slice(1) || "the board data") + ". " + issue.message }, 400);
    }
    return send({ error: path + " " + issue.message }, 400);
  }
  console.error(error);
  return send({ error: "Studio could not complete the request." }, 500);
}

async function json(request: Request) {
  requireThat(request.headers.get("content-type")?.split(";")[0] === "application/json", "Expected JSON.", 415);
  const reader = request.body?.getReader();
  requireThat(reader, "Expected JSON.");
  const decoder = new TextDecoder();
  let text = "",
    bytes = 0;
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    bytes += chunk.value.byteLength;
    requireThat(bytes <= MAX_BODY, "Request too large. Submit a smaller batch.", 413);
    text += decoder.decode(chunk.value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode()) as unknown;
  } catch {
    throw new Problem(400, "Invalid JSON.");
  }
}

// Both hosts use the same access checks. Browser credentials never authorize an MCP call.
export async function handle(db: Store, request: Request, options: Options): Promise<Response> {
  const { origin, registration, ip, inviteDigest } = options;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/studio\//, "/");
  const secure = origin.startsWith("https:");
  const cookieName = secure ? "__Host-kiln_studio" : "kiln_studio";
  const cookie = (value: string, seconds?: number) =>
    cookieName +
    "=" +
    value +
    "; HttpOnly; Path=/; SameSite=Strict" +
    (secure ? "; Secure" : "") +
    (seconds === undefined ? "" : "; Max-Age=" + seconds);
  try {
    requireThat(url.origin === origin, "Unrecognized host.", 403);
    const source = request.headers.get("origin");
    requireThat(source === null || source === origin, "Unrecognized origin.", 403);
    const post = request.method === "POST";
    if (path === "/mcp") {
      const token = request.headers.get("authorization")?.match(/^Bearer (kiln_[\w-]+)$/i)?.[1];
      requireThat(token, "Send a Studio project token.", 401);
      db.authorize(token);
      if (!post) return send({ error: "Use a Streamable HTTP POST." }, 405, { Allow: "POST" });
      const response = await serveMcp(db, token, request, await json(request));
      return new Response(response.body, {
        status: response.status,
        headers: { ...Object.fromEntries(response.headers), ...noStore },
      });
    }
    requireThat(post || request.method === "GET", "Method not allowed.", 405);
    if (post) requireThat(source === origin, "Submit from the Studio origin.", 403);
    const value = post ? await json(request) : undefined;
    const session =
      request.headers
        .get("cookie")
        ?.split(/;\s*/)
        .find((c) => c.startsWith(cookieName + "="))
        ?.slice(cookieName.length + 1) ?? "";
    if (post && (path === "/api/register" || path === "/api/login")) {
      const register = path === "/api/register";
      requireThat(!register || registration, "Registration is closed.", 403);
      let credentials = value;
      if (register && inviteDigest) {
        const { invite, ...data } = z.looseObject({ invite: z.string().max(256) }).parse(value);
        requireThat(hash(invite.trim()) === inviteDigest, "Enter your Studio invitation code.", 403);
        credentials = data;
      }
      const { token, seconds } = await db.login(register, credentials, ip, register ? inviteDigest : undefined);
      db.logout(session);
      return send({ ok: true }, 200, { "Set-Cookie": cookie(token, seconds) });
    }
    if (post && path === "/api/logout") {
      db.logout(session);
      return send({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
    }
    const user = db.session(session);
    if (!user && !post && path === "/api/workspace") {
      const claimed = inviteDigest && db.db.prepare("SELECT 1 FROM invitations WHERE digest=?").get(inviteDigest);
      return send({ user: null, registration: registration && !claimed, invited: !!inviteDigest });
    }
    requireThat(user, "Sign in again to continue.", 401);
    if (!post && path === "/api/workspace") {
      const { data, etag } = db.workspace(user, request.headers.get("if-none-match") ?? undefined);
      if (!data) return new Response(null, { status: 304, headers: { ...noStore, etag } });
      return send({ ...data, assistant: options.assistant?.name }, 200, { etag });
    }
    // Remote clients can pair before any boards exist. Each new connection
    // starts in its own scope and cannot see the owner's other designs.
    if (post && path === "/api/connections") {
      const { client: name } = z.strictObject({ client }).parse(value);
      return send(
        db.transaction(() => {
          const projectId = randomUUID();
          db.db.prepare("INSERT INTO projects VALUES(?,?,?)").run(projectId, user.id, name);
          return { projectId, token: db.grant(projectId, name) };
        }),
        201,
      );
    }
    if (post && path === "/api/connections/revoke") {
      const { id } = z.strictObject({ id: z.uuid() }).parse(value);
      return send(
        db.transaction(() => {
          const grant = db.db
            .prepare(
              "SELECT project FROM grants JOIN projects ON grants.project=projects.id WHERE grants.id=? AND owner=?",
            )
            .get(id, user.id);
          requireThat(grant, "Connection not found.", 404);
          db.revoke(String(grant.project), id);
          return { ok: true };
        }),
      );
    }
    if (post && path === "/api/boards")
      return send(
        db.transaction(() => {
          const form = board.parse(value);
          requireThat(!form.explanation || form.kind === "explain", "Choose an Explain board.");
          const p = db.create(user.id, form);
          if (form.kind === "buttons") publish(db, p, buttonStudy(p.key));
          if (form.kind === "subscriptions") publish(db, p, subscriptions(p.key));
          return p;
        }),
        201,
      );
    const match = path.match(/^\/api\/boards\/([\w-]+)(?:\/(grant|revoke|handoff|answer)(?:\/(\d+))?)?$/);
    requireThat(match, "Route not found.", 404);
    const [, key, action, id] = match;
    if (post && action === "answer" && !id) {
      requireThat(options.assistant, "No assistant configured. Ask your project agent.", 503);
      return send(await answer(db, user.id, key, question.parse(value), options.assistant));
    }
    const response = db.transaction(() => {
      const p = db.owned(user.id, key);
      if (!post && action === "handoff" && id) {
        const artifact = selectArtifact(db.artifact(key, Number(id)), url.searchParams.get("part") ?? undefined);
        requireThat(artifact, "Unknown approved part.", 404);
        return artifact;
      }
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

    return send(response);
  } catch (error) {
    return failure(error);
  }
}
