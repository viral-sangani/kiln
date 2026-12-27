import { Button } from "@kilnui/react/porcelain";
import { createElement, useEffect, useState, useSyncExternalStore, type ComponentType } from "react";

/*
 * Previews of the libraries Kiln's components came from or were compared with, so a component page can show the
 * original next to Kiln's version. Each source is its own module beside this file (./uistacks, ./arc, ./beui,
 * ./panelo, as a .ts/.tsx file or a folder with an index), written separately and possibly not there yet. A module
 * exports `previews`, keyed by the Kiln component's slug (no category). A value is the preview itself, or a `load`
 * function that imports it, which keeps the module a light list of slugs and the preview's code out of it until
 * someone picks that source:
 *
 *   export const previews: Record<string, OriginalEntry> = {
 *     button: ArcButton,                                   // in the module's own chunk
 *     "data-grid": { load: () => import("./arc/previews/data-grid") },   // its own chunk, loaded when shown
 *   };
 *
 * The slugs are the module's keys, so the page offers exactly the sources that have a component, with no second list
 * to keep in step. A heavy source should use `load` entries (or, like Panelo, load its payload inside the preview):
 * every component page imports every source module to learn its slugs.
 *
 * Modules load once, the first time a component page opens, each on its own: one that is slow or broken holds up or
 * hides only itself. The source the page already has picked loads at once; the rest wait until the browser is idle,
 * so Kiln's own preview renders first.
 */

/** One original's preview of a component. `dark` is the mode chosen on the page. */
export type OriginalPreview = ComponentType<{ dark: boolean }>;

/** A preview that loads on first render. `load` may resolve to the component or to a module whose default it is. */
export interface LazyOriginal {
  load: () => Promise<OriginalPreview | { default: OriginalPreview }>;
}

/** What a source's `previews` holds for a slug. */
export type OriginalEntry = OriginalPreview | LazyOriginal;

export interface OriginalSource {
  id: "uistacks" | "arc" | "beui" | "panelo";
  label: string;
}

/** The sources in the order the page offers them, after Kiln's own themes. */
export const ORIGINAL_SOURCES: readonly OriginalSource[] = [
  { id: "uistacks", label: "UI Stacks" },
  { id: "arc", label: "Arc" },
  { id: "beui", label: "beUI" },
  { id: "panelo", label: "Panelo" },
];

type SourceId = OriginalSource["id"];
type OriginalModule = { previews?: Record<string, OriginalEntry> };

const MODULES = import.meta.glob<OriginalModule>([
  "./uistacks.{ts,tsx}",
  "./uistacks/index.{ts,tsx}",
  "./arc.{ts,tsx}",
  "./arc/index.{ts,tsx}",
  "./beui.{ts,tsx}",
  "./beui/index.{ts,tsx}",
  "./panelo.{ts,tsx}",
  "./panelo/index.{ts,tsx}",
]);

/** "./arc/index.tsx" and "./arc.tsx" are both the Arc source. */
const sourceOf = (path: string) => ORIGINAL_SOURCES.find((s) => path.slice(2).split(/[./]/)[0] === s.id);

/** The module loader of each source that exists. If a source has both forms, the first found wins. */
const LOADERS = new Map<SourceId, () => Promise<OriginalModule>>();
for (const [path, load] of Object.entries(MODULES)) {
  const source = sourceOf(path);
  if (source && !LOADERS.has(source.id)) LOADERS.set(source.id, load);
}

/* ---- Which slugs each source has: a small store the hook subscribes to. ---- */

type Loaded = Record<string, OriginalPreview>;
const loaded = new Map<SourceId, Loaded>();
const loading = new Map<SourceId, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;
const changed = () => {
  version++;
  for (const listener of listeners) listener();
};

/** Whether an entry is a `load` entry rather than a component (which can be a function or a memo/forwardRef object). */
const isLazy = (entry: OriginalEntry): entry is LazyOriginal =>
  typeof entry === "object" && entry !== null && typeof (entry as Partial<LazyOriginal>).load === "function";

/** Turns a source's entries into components; `load` entries become a component that loads on first render. */
function resolve(source: OriginalSource, entries: Record<string, OriginalEntry>): Loaded {
  return Object.fromEntries(
    Object.entries(entries).map(([slug, entry]) => [slug, isLazy(entry) ? lazyPreview(`${source.label} ${slug}`, entry.load) : entry]),
  );
}

/** Loads one source's module, once. A failure is warned about and forgotten, so the next page open tries again. */
function loadSource(id: SourceId): Promise<void> {
  const load = LOADERS.get(id);
  if (!load || loaded.has(id)) return Promise.resolve();
  let pending = loading.get(id);
  if (!pending) {
    const source = ORIGINAL_SOURCES.find((s) => s.id === id)!;
    pending = load().then(
      (module) => {
        loaded.set(id, module.previews ? resolve(source, module.previews) : {});
        loading.delete(id);
        changed();
      },
      (error: unknown) => {
        console.warn(`Kiln playground: the ${source.label} previews failed to load.`, error);
        loading.delete(id);
      },
    );
    loading.set(id, pending);
  }
  return pending;
}

/** Runs `task` once the browser is idle, or soon where it can't say; returns a cancel. */
function whenIdle(task: () => void): () => void {
  if (typeof requestIdleCallback === "function") {
    const handle = requestIdleCallback(task, { timeout: 1500 });
    return () => cancelIdleCallback(handle);
  }
  const handle = setTimeout(task, 0);
  return () => clearTimeout(handle);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => version;

export interface AvailableOriginal extends OriginalSource {
  Preview: OriginalPreview;
}

/**
 * The originals that have a preview for this component slug, in ORIGINAL_SOURCES order. Each source appears once its
 * module has loaded. `preferred`, the source the page has picked (say a remembered look), loads straight away.
 */
export function useOriginals(slug: string, preferred?: string): AvailableOriginal[] {
  useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => {
    if (preferred && LOADERS.has(preferred as SourceId)) void loadSource(preferred as SourceId);
    return whenIdle(() => {
      for (const id of LOADERS.keys()) void loadSource(id);
    });
  }, [preferred]);
  return ORIGINAL_SOURCES.flatMap((source) => {
    const Preview = loaded.get(source.id)?.[slug];
    return Preview ? [{ ...source, Preview }] : [];
  });
}

/* ---- Lazy previews ---- */

type State<T> = { status: "loading" } | { status: "ready"; value: T } | { status: "failed" };

/** A component for a `load` entry: loads on first render (once for every page that shows it), with a retry on failure. */
function lazyPreview(name: string, load: LazyOriginal["load"]): OriginalPreview {
  let cached: Promise<OriginalPreview> | undefined;
  let ready: OriginalPreview | undefined;
  const get = () =>
    (cached ??= load().then(
      (value) => (ready = typeof value === "function" || !("default" in value) ? (value as OriginalPreview) : value.default),
      (error: unknown) => {
        cached = undefined;
        throw error;
      },
    ));

  function LazyOriginalPreview({ dark }: { dark: boolean }) {
    const [state, setState] = useState<State<OriginalPreview>>(() => (ready ? { status: "ready", value: ready } : { status: "loading" }));
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
      if (ready) return;
      let live = true;
      setState({ status: "loading" });
      get().then(
        (value) => live && setState({ status: "ready", value }),
        (error: unknown) => {
          console.warn(`Kiln playground: the ${name} preview failed to load.`, error);
          if (live) setState({ status: "failed" });
        },
      );
      return () => {
        live = false;
      };
    }, [attempt]);

    if (state.status === "ready") return createElement(state.value, { dark });
    if (state.status === "failed")
      return createElement(
        "p",
        { role: "alert", className: "flex items-center gap-2 text-label leading-5 text-ink-muted" },
        `The ${name} preview could not load.`,
        createElement(Button, { size: "sm", variant: "secondary", onClick: () => setAttempt((n) => n + 1) }, "Try again"),
      );
    return createElement("div", { role: "status", className: "text-label leading-5 text-ink-muted" }, `Loading the ${name} preview…`);
  }
  LazyOriginalPreview.displayName = `Lazy(${name})`;
  return LazyOriginalPreview;
}

/** For tests: forgets every loaded source. */
export function resetOriginalsForTests() {
  loaded.clear();
  loading.clear();
  changed();
}
