# Empty scenes

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

One animated drawing for four empty states, no results, offline, caught up and not found, whose shapes morph as the scene or its action changes.

```tsx
import { EmptyScenes } from "@kiln/ui/glass/blocks";
```

Search words: empty state, zero state, no results, offline, inbox zero, illustration, blank slate, morph.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { EmptyScenes, type EmptyScenesScene } from "@kiln/ui/glass/blocks";

// Stands in for a network call in these examples. A signal lets a cancelled passkey prompt stop waiting.
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new Error("Cancelled"));
      },
      { once: true },
    );
  });

// ─── Empty scenes ───────────────────────────────────────────────────────────────────────────────
const EMPTY_SCENES: EmptyScenesScene[] = [
  {
    id: "search",
    label: "No results",
    idle: { title: "No results for “tide tables”", description: "Two filters are on: owner is you and status is archived.", actionLabel: "Clear filters" },
    done: { title: "14 results for “tide tables”", description: "Filters cleared. Showing matches from every owner and status.", actionLabel: "Restore filters" },
  },
  {
    id: "offline",
    label: "Offline",
    idle: { title: "You’re offline", description: "Edits stay on this device and sync when the connection returns.", actionLabel: "Try again" },
    done: { title: "Back online", description: "Three edits synced to Harbor Studio just now.", actionLabel: "Go offline" },
    loading: "Reaching sync.harbor.dev…",
    onAction: (phase) => (phase === "idle" ? wait(1400) : "idle"),
  },
  {
    id: "inbox",
    label: "Caught up",
    idle: { title: "All caught up", description: "You’ve read every message in Inbox. New mail lands here first.", actionLabel: "Check for mail" },
    done: { title: "Still all caught up", description: "Checked just now. Nothing new since 8:30 this morning.", actionLabel: "Check again" },
    loading: "Checking for new mail…",
    onAction: () => wait(1100),
  },
  {
    id: "map",
    label: "Not found",
    idle: { title: "Page not found", description: "The link to /projects/harbor-2025 is broken, or the page has moved.", actionLabel: "Find the page" },
    done: { title: "Found it in Archive", description: "Harbor 2025 roadmap moved to /archive/harbor-2025 in March.", actionLabel: "Show broken link" },
    loading: "Searching the workspace for Harbor 2025…",
    onAction: (phase) => (phase === "idle" ? wait(1200) : "idle"),
  },
];

export default function EmptyScenesExample() {
  return <EmptyScenes scenes={EMPTY_SCENES} />;
}
```

## API

### EmptyScenes

One drawing for every empty state. Four scenes, a search with no results, offline, an empty inbox and a missing
page, are drawn from the same ten shapes, so picking another scene or pressing the action moves each shape to its
new place instead of swapping pictures. The copy and the button change with it, and a screen reader hears the
outcome.

`EmptyScenes(props: EmptyScenesProps)`. Defaults: `scenes = SAMPLE_SCENES`, `defaultPhase = "idle"`, `pickerLabel = "Empty state"`, `headingLevel = 2`, `className = ""`.

```ts
export interface EmptyScenesProps extends Omit<ComponentProps<"section">, "children"> {
  /** The scenes, in picker order (default: no results, offline, caught up and not found, with sample copy). */
  scenes?: EmptyScenesScene[];
  /** The scene shown, when you control it, e.g. "offline". */
  scene?: EmptyScenesDrawing;
  /** The scene shown first when uncontrolled (default the first scene). */
  defaultScene?: EmptyScenesDrawing;
  /** Called with the scene's id when the picker changes it. Choosing a scene also resets the phase to idle. */
  onSceneChange?: (scene: EmptyScenesDrawing) => void;
  /** The phase, when you control it, e.g. "loading" while your own request runs. */
  phase?: EmptyScenesPhase;
  /** The phase at first when uncontrolled (default "idle"). */
  defaultPhase?: EmptyScenesPhase;
  /** Called with each new phase: "loading" when an action's promise starts, then where it lands. */
  onPhaseChange?: (phase: EmptyScenesPhase) => void;
  /** Names the scene picker (default "Empty state"). */
  pickerLabel?: string;
  /** Heading level for the scene's title (default 2). */
  headingLevel?: HeadingLevel;
  className?: string;
}
```

### Types

```ts
/** Which drawing a scene uses: a search with no results, offline, an empty inbox or a missing page. */
export type EmptyScenesDrawing = EmptySceneId;

/** Where a scene is: the empty state, its action running, or the state the action led to. */
export type EmptyScenesPhase = EmptyScenePhase;

/** The phases an action can lead to. */
export type EmptyScenesSettled = Exclude<EmptyScenesPhase, "loading">;

export interface EmptyScenesCopy {
  /** The heading, e.g. "You're offline". */
  title: ReactNode;
  /** One or two lines under it, e.g. "Changes are kept on this device and sync when you reconnect." */
  description: ReactNode;
  /** The button's text, e.g. "Try again". */
  actionLabel: string;
}

export interface EmptyScenesScene {
  /** The drawing, which is also the scene's value, e.g. "offline". */
  id: EmptyScenesDrawing;
  /** The picker's label, e.g. "Offline". */
  label: string;
  /** What the empty state says, e.g. `{ title: "You're offline", description: "…", actionLabel: "Try again" }`. */
  idle: EmptyScenesCopy;
  /** What it says once the action has worked, e.g. `{ title: "Back online", description: "…", actionLabel: "Go offline" }`. */
  done: EmptyScenesCopy;
  /** The line shown while a promise from `onAction` runs, e.g. "Reconnecting…". */
  loading?: ReactNode;
  /**
   * Runs when the button is pressed, with the phase it was pressed in. Return the next phase, or nothing to switch
   * between idle and done; return a promise to show the pending state first, then the phase it resolves to (done
   * when it resolves to nothing). A rejection goes back to the phase before, e.g.
   * `(phase) => phase === "idle" ? reconnect() : "idle"`.
   */
  onAction?: (phase: EmptyScenesSettled) => void | EmptyScenesSettled | PromiseLike<void | EmptyScenesSettled>;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/empty-scenes.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/empty-scenes` in the playground.
