import { Kbd } from "@kilnui/react/porcelain";
import { Search } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import type { ThemeDemos } from "../demos";

/*
 * Jump to any component, category or page: the header's search button, or "/" from anywhere but a field. The palette
 * (SearchDialog.tsx) is its own chunk, so the first load of every page doesn't carry it: it starts loading when the
 * button is pointed at or focused, and opens as soon as it is there.
 */

const load = () => import("./SearchDialog");
const SearchDialog = lazy(load);

/** The mounted searches' openers, so a page (the one for an address that names nothing) can open the header's search. */
const openers = new Set<() => void>();

/** Opens the header's search. */
export const openSearch = () => openers.forEach((open) => open());

export function SearchPalette({ theme }: { theme: ThemeDemos }) {
  const [open, setOpen] = useState(false);
  // Mounted from the first time it is wanted on, so it keeps its state (recent picks) between openings.
  const [wanted, setWanted] = useState(false);
  const show = () => {
    setWanted(true);
    setOpen(true);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.isContentEditable || target.closest("input, textarea, select, [contenteditable]"))) return;
      event.preventDefault();
      show();
    };
    openers.add(show);
    document.addEventListener("keydown", onKey);
    return () => {
      openers.delete(show);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        title="Search components or browse by layer"
        aria-keyshortcuts="/"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={show}
        onPointerEnter={() => void load()}
        onFocus={() => void load()}
        className="flex h-9 items-center justify-center gap-2 rounded-full bg-panel px-2.5 text-label text-ink-muted shadow-hairline outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-signal max-sm:w-9 sm:w-60 sm:justify-start sm:pr-1.5 sm:pl-3"
      >
        <Search aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
        <span className="sr-only sm:not-sr-only sm:flex-1 sm:text-left">Search components</span>
        <Kbd aria-hidden className="max-sm:hidden">
          /
        </Kbd>
      </button>
      {wanted && (
        <Suspense fallback={null}>
          <SearchDialog theme={theme} open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  );
}
