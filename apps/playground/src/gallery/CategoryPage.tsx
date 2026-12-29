import { SegmentedControl } from "@kilnui/react/porcelain";
import { useState } from "react";
import type { CategoryId, ThemeDemos } from "../demos";
import { TileGrid } from "./DemoTile";
import { useHydrated } from "./hydrated";
import { layersIn } from "./layers";
import { categoryOf, countLabel, demosIn } from "./meta";

/** One category: each of its components, live, on a tile that opens the component's page. Blocks have a page of their
 * own (BlocksPage), which pages.tsx picks. The theme and the mode are in the header. */
export function CategoryPage({ theme, category }: { theme: ThemeDemos; category: CategoryId }) {
  const { label } = categoryOf(category);
  const demos = demosIn(theme, category);
  const layers = layersIn(demos);
  const hydrated = useHydrated();
  const [picked, setPicked] = useState<string>();
  const requested = picked ?? (hydrated ? new URLSearchParams(location.search).get("layer") : null);
  const layer = layers.length === 1 ? layers[0] : layers.find((l) => l.id === requested);
  const shown = layer?.demos ?? demos;
  const count = layer ? `${shown.length} ${shown.length === 1 ? layer.id : layer.plural.toLowerCase()}` : countLabel(category, shown.length);

  // Keep the choice on a reload, a theme switch or Back from a demo, without adding a step for each filter change.
  const chooseLayer = (id: string) => {
    setPicked(id);
    const url = new URL(location.href);
    if (id) url.searchParams.set("layer", id);
    else url.searchParams.delete("layer");
    history.replaceState(history.state, "", url);
  };

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-8 lg:pt-10">
        <div>
          <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
            {label}
          </h1>
          <p role="status" className="mt-1 text-label leading-5 text-ink-muted">
            {count} · {theme.meta.name}
          </p>
        </div>
        {layers.length > 1 && (
          <SegmentedControl
            size="sm"
            aria-label="Filter by layer"
            className="tabular-nums"
            options={[
              { value: "", label: `All ${demos.length}` },
              ...layers.map((l) => ({ value: l.id, label: `${l.plural} ${l.demos.length}` })),
            ]}
            value={layer?.id ?? ""}
            onValueChange={chooseLayer}
          />
        )}
      </header>
      <div className="mt-6">
        <TileGrid theme={theme} demos={shown} headingLevel={2} />
      </div>
    </>
  );
}
