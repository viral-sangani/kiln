import { handle } from "./api.ts";
import { Store, type Database } from "./store.ts";

type Value = string | number | null;
interface Storage {
  sql: {
    exec(query: string, ...values: Value[]): { toArray(): Record<string, unknown>[]; rowsWritten: number };
  };
  transactionSync<T>(fn: () => T): T;
}
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  STUDIO_INVITE_HASH?: string;
  AI?: {
    run(
      model: string,
      input: { messages: { role: string; content: string }[]; max_tokens: number },
    ): Promise<{ response: string }>;
  };
}
interface Context {
  exports: { Studio: { getByName(name: string): { fetch(request: Request): Promise<Response> } } };
}

// SQL statements, authorization and transactions stay shared with the Node server. A single
// SQLite Durable Object serializes writes for this private workspace. Static pages skip it.
function sqlite(storage: Storage): Database {
  return {
    exec(query) {
      storage.sql.exec(query);
    },
    prepare(query) {
      const exec = (args: Value[]) => storage.sql.exec(query, ...args);
      return {
        get: (...args) => exec(args).toArray()[0],
        all: (...args) => exec(args).toArray(),
        run: (...args) => ({ changes: exec(args).rowsWritten }),
      };
    },
    transactionSync: (fn) => storage.transactionSync(fn),
  };
}
export class Studio {
  private store: Store;
  private env: Env;
  constructor(ctx: { storage: Storage }, env: Env) {
    this.store = new Store(sqlite(ctx.storage));
    this.env = env;
  }
  fetch(request: Request) {
    const inviteDigest = this.env.STUDIO_INVITE_HASH;
    return handle(this.store, request, {
      origin: "https://kiln.sidemaxx.ing",
      registration: !!inviteDigest,
      inviteDigest,
      assistant: this.env.AI
        ? {
            name: "Studio AI",
            run: async (messages) =>
              (
                await this.env.AI!.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
                  messages,
                  max_tokens: 600,
                })
              ).response,
          }
        : undefined,
      ip: request.headers.get("CF-Connecting-IP") ?? "unknown",
    });
  }
}

export default {
  fetch(request: Request, env: Env, ctx: Context) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/studio/api/") || pathname === "/studio/mcp") {
      return ctx.exports.Studio.getByName("studio-v1").fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
