import { EmptyScenes, type EmptyScenesScene } from "@kilnui/react/porcelain/blocks";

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
    done: { title: "Back online", description: "Three edits synced to Tidepool Studio just now.", actionLabel: "Go offline" },
    loading: "Reaching sync.tidepool.app…",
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
    idle: { title: "Page not found", description: "The link to /projects/tidepool-2025 is broken, or the page has moved.", actionLabel: "Find the page" },
    done: { title: "Found it in Archive", description: "Tidepool 2025 roadmap moved to /archive/tidepool-2025 in March.", actionLabel: "Show broken link" },
    loading: "Searching the workspace for Tidepool 2025…",
    onAction: (phase) => (phase === "idle" ? wait(1200) : "idle"),
  },
];

export default function EmptyScenesExample() {
  return <EmptyScenes scenes={EMPTY_SCENES} />;
}
