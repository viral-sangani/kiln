import { CommandPalette, Kbd, type CommandPaletteItem } from "@kiln/ui/porcelain";
import { House, LayoutGrid, Palette, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, type ThemeDemos } from "../demos";
import { CATEGORY_ICONS, categoryOf, countLabel, demosIn } from "./meta";
import { navigate } from "./navigate";
import { hrefOf } from "./route";
import { SHELL_LAYER } from "./stage";
import { store } from "./store";
import { useHydrated } from "./hydrated";

const RECENT_KEY = "kiln-recent";

function readRecent(): string[] {
  try {
    const saved: unknown = JSON.parse(store.get(RECENT_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** The open palettes' openers, so a page (the one for an address that names nothing) can open the header's search. */
const openers = new Set<() => void>();

/** Opens the header's search. */
export const openSearch = () => openers.forEach((open) => open());

/**
 * Jump to any component, category or page: Kiln's own Command palette, opened from the header or with "/". Its ⌘K
 * stays off, so the Command palette demo keeps that key. Each item's id is the address it opens.
 */
export function SearchPalette({ theme }: { theme: ThemeDemos }) {
  const [open, setOpen] = useState(false);
  // Recent searches are this browser's: read once the page is live, so the first render matches the built HTML.
  const hydrated = useHydrated();
  const [saved, setRecent] = useState<string[]>();
  const recent = saved ?? (hydrated ? readRecent() : []);

  const items = useMemo<CommandPaletteItem[]>(() => {
    const pages: CommandPaletteItem[] = [
      { id: hrefOf({ page: "home" }, theme), label: "Home", description: "Copy the prompt for your coding agent", group: "Pages", icon: <House />, keywords: ["start", "prompt", "copy"] },
      { id: hrefOf({ page: "components" }, theme), label: "Components", description: "The catalog: every category, with a search", group: "Pages", icon: <LayoutGrid />, keywords: ["catalog", "browse", "index"] },
      { id: hrefOf({ page: "tokens" }, theme), label: "Tokens", description: "Colour, radius, shadow, type and motion", group: "Pages", icon: <Palette />, keywords: ["colors", "theme"] },
    ];
    const categories = CATEGORIES.filter((c) => demosIn(theme, c.id).length > 0).map((c): CommandPaletteItem => {
      const Icon = CATEGORY_ICONS[c.id];
      return { id: hrefOf({ page: "category", category: c.id }, theme), label: c.label, description: countLabel(c.id, demosIn(theme, c.id).length), group: "Categories", icon: <Icon />, keywords: [c.id] };
    });
    const components = theme.demos.map((d): CommandPaletteItem => {
      const Icon = CATEGORY_ICONS[d.category];
      return {
        id: hrefOf({ page: "component", category: d.category, slug: d.slug }, theme),
        label: d.name,
        description: d.summary,
        group: categoryOf(d.category).label,
        icon: <Icon />,
        keywords: d.keywords,
      };
    });
    return [...pages, ...categories, ...components];
  }, [theme]);

  // "/" opens it from anywhere but a field.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && (target.isContentEditable || target.closest("input, textarea, select, [contenteditable]"))) return;
      event.preventDefault();
      setOpen(true);
    };
    const open = () => setOpen(true);
    openers.add(open);
    document.addEventListener("keydown", onKey);
    return () => {
      openers.delete(open);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <CommandPalette
      items={items}
      open={open}
      onOpenChange={setOpen}
      shortcut={false}
      aria-label="Search components"
      className={SHELL_LAYER}
      placeholder="Search components, categories and pages"
      emptyMessage="Nothing matches. Try a plainer word, such as upload or chart."
      recent={recent}
      onRecentChange={(next) => {
        setRecent(next);
        store.set(RECENT_KEY, JSON.stringify(next));
      }}
      onSelect={(item) => navigate(item.id)}
      trigger={
        <button
          type="button"
          className="flex h-9 items-center justify-center gap-2 rounded-full bg-panel px-2.5 text-label text-ink-muted shadow-hairline outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-signal max-sm:w-9 sm:w-60 sm:justify-start sm:pr-1.5 sm:pl-3"
        >
          <Search aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
          <span className="sr-only sm:not-sr-only sm:flex-1 sm:text-left">Search components</span>
          <Kbd aria-hidden className="max-sm:hidden">
            /
          </Kbd>
        </button>
      }
    />
  );
}
