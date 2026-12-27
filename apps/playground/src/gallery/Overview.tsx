import { Button, EmptyState, SearchInput } from "@kiln/ui/porcelain";
import { Check, Copy } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { CATEGORIES, THEMES, type Demo, type ThemeDemos } from "../demos";
import { FAILED_MESSAGE, useCopyPrompt } from "./CopyPrompt";
import { Live } from "./Live";
import { categoryOf, countLabel, coverOf, demosIn } from "./meta";
import { hrefOf } from "./route";

/** Matches a demo by its name, summary or search words. */
const matches = (demo: Demo, query: string) =>
  demo.name.toLowerCase().includes(query) || demo.summary.toLowerCase().includes(query) || demo.keywords.some((keyword) => keyword.toLowerCase().includes(query));

/**
 * The home page (/), which is also the catalog's index. The top is the Copy prompt hero: about 70% of the first screen
 * with the header, so the categories begin above the fold. Below it, search every component or open a category.
 * /components is the same page, scrolled to the catalog (see App.tsx).
 */
export function Overview({ theme }: { theme: ThemeDemos }) {
  const [query, setQuery] = useState("");
  const needle = useDeferredValue(query.trim().toLowerCase());
  const categories = CATEGORIES.filter((c) => demosIn(theme, c.id).length > 0);
  const hits = needle ? theme.demos.filter((demo) => matches(demo, needle)) : [];

  return (
    <>
      <Hero theme={theme} />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 id="catalog-title" tabIndex={-1} className="scroll-mt-20 text-heading font-semibold leading-8 tracking-[-0.01em] text-ink outline-none">
            Components
          </h2>
          <p className="mt-0.5 text-label leading-5 text-ink-muted">
            {theme.demos.length} in {categories.length} categories
          </p>
        </div>
        <SearchInput
          aria-label="Search components"
          placeholder="Search by name or use, e.g. date"
          shortcut={false}
          maxRecent={0}
          value={query}
          onValueChange={setQuery}
          className="w-full sm:max-w-xs"
        />
      </div>

      {needle ? (
        <section aria-labelledby="results-title" className="mt-5">
          <h2 id="results-title" className="sr-only">
            Results
          </h2>
          <p aria-live="polite" className="mb-3 text-label leading-5 text-ink-muted">
            {hits.length} {hits.length === 1 ? "match" : "matches"}
          </p>
          {hits.length === 0 ? (
            <div className="rounded-panel bg-panel p-6 shadow-resting">
              <EmptyState
                variant="no-results"
                headingAs="h3"
                title="Nothing matches that"
                description="Try a plainer word, such as “upload” or “chart”."
                primaryAction={{ label: "Clear the search", onClick: () => setQuery("") }}
              />
            </div>
          ) : (
            <ul className="divide-y divide-line-faint overflow-hidden rounded-panel bg-panel shadow-resting">
              {hits.map((demo) => (
                <li key={`${demo.category}/${demo.slug}`}>
                  <a
                    href={hrefOf({ page: "component", category: demo.category, slug: demo.slug }, theme)}
                    className="flex items-center justify-between gap-4 px-4 py-3 outline-none transition-colors hover:bg-tint focus-visible:bg-tint focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-inset"
                  >
                    <span className="min-w-0 truncate text-body font-medium leading-5 text-ink">{demo.name}</span>
                    <span className="shrink-0 text-label leading-5 text-ink-muted">{categoryOf(demo.category).label}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section aria-labelledby="categories-title" className="mt-5">
          <h2 id="categories-title" className="sr-only">
            Categories
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((category) => {
              const cover = coverOf(theme, category.id);
              return (
                <li key={category.id} className="relative flex min-w-0 flex-col rounded-panel bg-panel p-1.5 shadow-resting transition-shadow hover:shadow-floating">
                  {cover && <Cover theme={THEMES[0]!} demo={cover.demo} scale={cover.scale} />}
                  <div className="flex items-baseline justify-between gap-3 px-2.5 pt-2.5 pb-1.5">
                    <h3 className="min-w-0 text-body font-medium leading-5 text-ink">
                      <a
                        href={hrefOf({ page: "category", category: category.id }, theme)}
                        className="outline-none after:absolute after:inset-0 after:rounded-panel focus-visible:after:ring-2 focus-visible:after:ring-signal"
                      >
                        {category.label}
                      </a>
                    </h3>
                    <span className="shrink-0 text-label tabular-nums text-ink-muted">{countLabel(category.id, demosIn(theme, category.id).length)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

/**
 * The main call to action: copy the prompt, give it to a coding agent. It fills about 70% of the first screen with the
 * 56 px header, and its status line always takes its space, so nothing below jumps when it speaks.
 */
function Hero({ theme }: { theme: ThemeDemos }) {
  const { state, copy } = useCopyPrompt(theme);
  return (
    <section
      aria-labelledby="page-title"
      className="mb-8 flex min-h-[calc(70dvh-3.5rem)] flex-col items-center justify-center pt-12 pb-8 text-center sm:mb-10"
    >
      <h1 id="page-title" tabIndex={-1} className="max-w-2xl text-display-lg font-semibold leading-11 tracking-[-0.025em] text-balance text-ink outline-none">
        UI your coding agent can find
      </h1>
      <p className="mt-4 max-w-md text-lead leading-6 text-pretty text-ink-muted">
        Copy the prompt, give it to your agent, and ask for what you’re building. It picks from the components below.
      </p>
      <Button
        variant="primary"
        size="lg"
        shape="pill"
        className="mt-8 min-w-48"
        leadingIcon={state === "copied" ? <Check strokeWidth={2} /> : <Copy strokeWidth={1.75} />}
        onClick={copy}
      >
        {state === "copied" ? "Copied" : "Copy prompt"}
      </Button>
      <p role="status" className="mt-3 min-h-5 text-label leading-5 text-ink-muted">
        {state === "copied" ? "Prompt copied to the clipboard" : state === "failed" ? FAILED_MESSAGE : null}
      </p>
    </section>
  );
}

/**
 * A still, shrunken copy of a live demo. It is laid out 1/scale times wider than the card and then scaled down, so it
 * keeps its desktop layout, and it is inert: no focus, no pointer, nothing read out.
 */
function Cover({ theme, demo, scale }: { theme: ThemeDemos; demo: Demo; scale: number }) {
  const block = demo.category === "blocks";
  return (
    <div aria-hidden inert className="pointer-events-none relative h-40 overflow-hidden rounded-nested bg-backdrop select-none">
      <div
        className={`absolute top-0 left-0 flex justify-center ${block ? "items-start p-6" : "items-center p-8"}`}
        style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        <div className={`@container w-full min-w-0 ${block ? "" : "flex justify-center"}`}>
          <Live theme={theme} demo={demo} place="tile" />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-8 bg-linear-to-t from-backdrop to-transparent" />
    </div>
  );
}
