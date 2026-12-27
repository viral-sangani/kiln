import type { CategoryId, ThemeDemos } from "../demos";
import { BlocksPage } from "./BlocksPage";
import { DemoTile } from "./DemoTile";
import { categoryOf, countLabel, demosIn } from "./meta";
import { ModeControl } from "./ModeControl";
import { ThemeControl } from "./ThemeControl";

/** One category: each of its components, live, on a tile that opens the component's page. Blocks get their own
 * browser, one wide preview at a time (BlocksPage). */
export function CategoryPage({ theme, category }: { theme: ThemeDemos; category: CategoryId }) {
  if (category === "blocks") return <BlocksPage theme={theme} />;
  return <ComponentTiles theme={theme} category={category} />;
}

function ComponentTiles({ theme, category }: { theme: ThemeDemos; category: CategoryId }) {
  const { label } = categoryOf(category);
  const demos = demosIn(theme, category);
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-8 lg:pt-10">
        <div className="min-w-0">
          <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
            {label}
          </h1>
          <p className="mt-1 text-label leading-5 text-ink-muted">{countLabel(category, demos.length)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ThemeControl theme={theme} route={{ page: "category", category }} />
          <ModeControl />
        </div>
      </header>
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {demos.map((demo) => (
          <DemoTile key={demo.slug} theme={theme} demo={demo} headingLevel={2} />
        ))}
      </div>
    </>
  );
}
