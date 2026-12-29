import { CommandPalette, type CommandPaletteItem } from "@kilnui/react/porcelain";
import { Box, House, Layers, LayoutGrid, LayoutTemplate, Palette } from "lucide-react";
import { useMemo, useState } from "react";
import { CATEGORIES, type Demo, type ThemeDemos } from "../demos";
import { wordsOf } from "../demos/words";
import { CATEGORY_ICONS } from "./category-icons";
import { layerOf, layersIn } from "./layers";
import { categoryOf, countLabel, demosIn } from "./meta";
import { navigate } from "./navigate";
import { hrefOf } from "./route";
import { SHELL_LAYER } from "./stage";
import { store } from "./store";

const RECENT_KEY = "kiln-recent";
const RECENT_LIMIT = 5;
const LAYER_ICONS = { primitive: Box, recipe: Layers, block: LayoutTemplate };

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
 * wanted. Its ⌘K stays off, so the Command palette demo keeps that key. The header's button is outside it and keeps
 * focus when it closes.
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
    const component = (d: Demo, inLayer: boolean): CommandPaletteItem => {
      const Icon = CATEGORY_ICONS[d.category];
      const layer = layerOf(d);
      const category = categoryOf(d.category).label;
      const href = hrefOf({ page: "component", category: d.category, slug: d.slug }, theme);
      return {
        // The palette needs unique ids even for the same destination inside a nested list.
        id: inLayer ? `layer:${href}` : href,
        label: d.name,
        description: inLayer ? `· ${d.summary}` : `· ${layer.label} · ${d.summary}`,
        group: category,
        icon: <Icon />,
        keywords: [...wordsOf(d, theme.id), layer.plural, category],
      };
    };
    const layers = layersIn(theme.demos).map((layer): CommandPaletteItem => {
      const Icon = LAYER_ICONS[layer.id];
      return {
        id: layer.id,
        label: `All ${layer.plural.toLowerCase()}`,
        description: `· ${layer.demos.length} ${layer.summary}`,
        group: "Browse by layer",
        icon: <Icon />,
        keywords: ["layers"],
        items: layer.demos.map((demo) => component(demo, true)),
      };
    });
    return [...pages, ...layers, ...categories, ...theme.demos.map((demo) => component(demo, false))];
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
      labels={{ searchIn: (page) => `Search ${page.toLowerCase()}` }}
      emptyMessage="Nothing matches. Try a plainer word, such as upload or chart."
      recent={recent}
      recentLimit={RECENT_LIMIT}
      onSelect={({ id }) => {
        // A pick in a layer and a pick from the full list share one Recent entry, always the original address.
        const href = id.replace(/^layer:/, "");
        const next = [href, ...recent.filter((path) => path !== href)].slice(0, RECENT_LIMIT);
        setRecent(next);
        store.set(RECENT_KEY, JSON.stringify(next));
        navigate(href);
      }}
    />
  );
}
