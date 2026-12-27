import { CATEGORIES, type ThemeDemos } from "../demos";
import { DemoTile } from "./DemoTile";
import { demosIn } from "./meta";
import { TokenCards } from "./Tokens";

/**
 * Tooling, not in the navigation: the tokens and every demo on one page, which `pnpm shoot` and the page-wide axe test
 * load, since problems between demos (duplicate ids, landmarks) only show up together. Reach it at /all.
 */
export function AllPage({ theme }: { theme: ThemeDemos }) {
  return (
    <>
      <header className="pt-8 lg:pt-10">
        <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
          All demos
        </h1>
      </header>
      <section id="tokens" aria-labelledby="tokens-title" className="pt-12">
        <h2 id="tokens-title" className="mb-4 text-heading font-semibold leading-8 tracking-[-0.015em] text-ink">
          Tokens
        </h2>
        <TokenCards theme={theme} />
      </section>
      {CATEGORIES.map((category) => {
        const demos = demosIn(theme, category.id);
        return (
          <section key={category.id} id={category.id} aria-labelledby={`${category.id}-title`} className="pt-12">
            <h2 id={`${category.id}-title`} className="mb-4 text-heading font-semibold leading-8 tracking-[-0.015em] text-ink">
              {category.label}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {demos.map((demo) => (
                <DemoTile key={demo.slug} theme={theme} demo={demo} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
