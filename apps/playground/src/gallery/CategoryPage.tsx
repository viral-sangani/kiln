import type { CategoryId, ThemeDemos } from "../demos";
import { BlocksPage } from "./BlocksPage";
import { TileGrid } from "./DemoTile";
import { categoryOf, countLabel, demosIn } from "./meta";

/** One category: each of its components, live, on a tile that opens the component's page. Blocks get their own
 * browser, one wide preview at a time (BlocksPage). The theme and the mode are in the header. */
export function CategoryPage({ theme, category }: { theme: ThemeDemos; category: CategoryId }) {
  if (category === "blocks") return <BlocksPage theme={theme} />;
  const { label } = categoryOf(category);
  const demos = demosIn(theme, category);
  return (
    <>
      <header className="pt-8 lg:pt-10">
        <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
          {label}
        </h1>
        <p className="mt-1 text-label leading-5 text-ink-muted">
          {countLabel(category, demos.length)} · {theme.meta.name}
        </p>
      </header>
      <div className="mt-6">
        <TileGrid theme={theme} demos={demos} headingLevel={2} />
      </div>
    </>
  );
}
