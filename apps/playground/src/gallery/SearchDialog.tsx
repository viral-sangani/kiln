import { CommandPalette, type CommandPaletteItem } from "@kilnui/react/porcelain";
import { House, LayoutGrid, Palette } from "lucide-react";
import { useMemo, useState } from "react";
import { CATEGORIES, type ThemeDemos } from "../demos";
import { wordsOf } from "../demos/words";
import { CATEGORY_ICONS } from "./category-icons";
import { categoryOf, countLabel, demosIn } from "./meta";
import { navigate } from "./navigate";
import { hrefOf } from "./route";
import { SHELL_LAYER } from "./stage";
import { store } from "./store";

const RECENT_KEY = "kiln-recent";

function readRecent(): string[] {
  try {
    const saved: unknown = JSON.parse(store.get(RECENT_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/**
 * The search palette itself, Kiln's own Command palette: its own chunk, which Search.tsx loads when the palette is first
 * wanted. Each item's id is the address it opens. Its ⌘K stays off, so the Command palette demo keeps that key; the
 * header's button is outside it and keeps focus when it closes.
 */
export default function SearchDialog({ theme, open, onOpenChange }: { theme: ThemeDemos; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [recent, setRecent] = useState(readRecent);

  const items = useMemo<CommandPaletteItem[]>(() => {
    const pages: CommandPaletteItem[] = [
      { id: hrefOf({ page: "home" }, theme), label: "Home", description: "Copy the prompt for your coding agent", group: "Pages", icon: <House />, keywords: ["start", "prompt", "copy"] },
      { id: hrefOf({ page: "components" }, theme), label: "Components", description: "Every category", group: "Pages", icon: <LayoutGrid />, keywords: ["catalog", "browse", "index"] },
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
        keywords: wordsOf(d, theme.id),
      };
    });
    return [...pages, ...categories, ...components];
  }, [theme]);

  return (
    <CommandPalette
      items={items}
      open={open}
      onOpenChange={onOpenChange}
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
    />
  );
}
