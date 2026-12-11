import { CATEGORIES, type ThemeDemos } from "../demos";
import { DemoTile } from "./DemoTile";
import { countLabel, demosIn, portLabelOf } from "./meta";
import { hrefOf } from "./route";
import { TokenCards } from "./Tokens";

/**
 * Everything on one page: the tokens, then every category's demos. Good for scanning, and it is the page `pnpm shoot`
 * and the page-wide axe test load, since problems between demos (duplicate ids, landmarks) only show up together.
 */
export function AllPage({ theme }: { theme: ThemeDemos }) {
  const portLabel = portLabelOf(theme);
  return (
    <>
      <header className="pt-10 lg:pt-12">
        <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.025em] text-ink outline-none">
          Everything on one page
        </h1>
        <p className="mt-3 max-w-2xl text-lead leading-7 text-ink-muted">
          The tokens and all {theme.demos.length} demos of the {theme.meta.name} theme in one long scroll, category by category.
        </p>
      </header>

      <section id="tokens" aria-labelledby="tokens-title" className="pt-14">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="tokens-title" className="text-heading font-semibold leading-8 tracking-[-0.015em] text-ink">
            Tokens
          </h2>
          <p className="text-label leading-5 text-ink-muted">packages/kiln/src/themes/{theme.id}/tokens.css</p>
        </div>
        <TokenCards />
      </section>

      {CATEGORIES.map((category) => {
        const demos = demosIn(theme, category.id);
        return (
          <section key={category.id} id={category.id} aria-labelledby={`${category.id}-title`} className="pt-14">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id={`${category.id}-title`} className="text-heading font-semibold leading-8 tracking-[-0.015em] text-ink">
                <a href={hrefOf({ page: "category", category: category.id })} className="rounded-chip outline-none hover:underline hover:decoration-ink-faint hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-signal">
                  {category.label}
                </a>
              </h2>
              <p className="text-label leading-5 text-ink-muted">{countLabel(category.id, demos.length)}</p>
            </div>
            {demos.length === 0 ? (
              <p className="rounded-panel bg-panel p-6 text-body text-ink-muted shadow-resting">Demos for this group are on their way.</p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {demos.map((demo) => (
                  <DemoTile key={demo.slug} demo={demo} portLabel={portLabel} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
