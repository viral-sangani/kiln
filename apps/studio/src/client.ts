import { useEffect, useRef, useState } from "react";
import { toast } from "@kilnui/react/porcelain";
import { apply, type Changes, type Project, type WorkspaceData } from "./model";
import type { Operation } from "../server/schema";

export const base = import.meta.env.BASE_URL;
export async function api<T>(path: string, value?: unknown): Promise<T> {
  const response = await fetch(
    base + "api/" + path,
    value === undefined
      ? {}
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) },
  );
  const data = await response.json();
  if (!response.ok) throw Error(data.error ?? "Request failed.");
  return data;
}
export const report = (error: unknown) => toast.error(error instanceof Error ? error.message : "Request failed.");
type State = WorkspaceData | { user: null; registration: boolean; invited?: boolean };
export type Commit = (op: Operation) => Promise<boolean>;

// Serialize edits and only accept a poll that started after the last write. The server also compares
// sequence numbers, so a second window or a live agent cannot silently replace an unsaved change.
export function useWorkspace() {
  const [data, set] = useState<State>();
  const [status, show] = useState("Loading");
  const ref = useRef<State>(undefined);
  const tag = useRef("");
  const clock = useRef(0);
  const queued = useRef(Promise.resolve());
  const count = useRef(0);
  const reset = useRef(0);
  function accept(value: State) {
    ref.current = value;
    set(value);
  }
  async function refresh(force = false) {
    if (count.current && !force) return;
    const stamp = ++clock.current;
    try {
      const response = await fetch(base + "api/workspace", {
        headers: tag.current && !force ? { "If-None-Match": tag.current } : {},
      });
      const body = response.status === 304 ? undefined : await response.json();
      if (stamp !== clock.current) return;
      if (!response.ok && response.status !== 304) throw Error("Could not update Studio.");
      if (body) {
        const previous = ref.current?.user;
        if (previous && body.user && previous.id !== body.user.id) {
          window.location.reload();
          return;
        }
        tag.current = response.headers.get("etag") ?? "";
        accept(body);
      }
      show("Saved");
    } catch {
      if (stamp === clock.current) show("Offline");
    }
  }
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, 2000);
    function focus() {
      void refresh();
    }
    window.addEventListener("focus", focus);
    const check = (e: BeforeUnloadEvent) => {
      if (count.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", focus);
      window.removeEventListener("beforeunload", check);
    };
  }, []);
  function replace(board: Project) {
    const current = ref.current;
    if (current?.user) accept({ ...current, boards: current.boards.map((b) => (b.key === board.key ? board : b)) });
  }
  const sequences = useRef(new Map<string, number>());
  function commit(key: string, op: Operation) {
    const current = ref.current;
    const p = current?.user && current.boards.find((b) => b.key === key);
    if (!p || status === "Offline") {
      report(Error("Reconnect before editing."));
      return Promise.resolve(false);
    }
    if (!sequences.current.has(key)) sequences.current.set(key, p.seq);
    if (op.action === "patch" && !op.changes.explanation) replace(apply(p, op.changes as Changes));
    ++clock.current;
    // A failed write can leave an optimistic view in memory. On reconnect force the
    // authoritative document even if its sequence has not changed.
    tag.current = "";
    ++count.current;
    const generation = reset.current;
    show("Saving…");
    const job = queued.current.then(async () => {
      try {
        if (generation !== reset.current) return false;
        const board = await api<Project>("boards/" + key, { seq: sequences.current.get(key), operation: op });
        sequences.current.set(key, board.seq);
        if (count.current === 1 || op.action !== "patch") replace(board);
        return true;
      } catch (error) {
        reset.current++;
        report(error);
        return false;
      } finally {
        if (!--count.current) {
          sequences.current.clear();
          await refresh(true);
        }
      }
    });
    queued.current = job.then(() => {});
    return job;
  }
  return { data, status, refresh, commit, flush: () => queued.current };
}
