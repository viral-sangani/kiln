import { EmptyState, SearchInput } from "@kiln/ui/porcelain";
import { useDeferredValue, useState } from "react";
import { CATEGORIES, type CategoryId, type Demo, type ThemeDemos } from "../demos";
import { CATEGORY_ICONS, countLabel, coverOf, demosIn } from "./meta";
import { hrefOf } from "./route";

/** Matches a demo by its name, summary or search words. */
const matches = (demo: Demo, query: string) =>
  !query ||
  demo.name.toLowerCase().includes(query) ||
  demo.summary.toLowerCase().includes(query) ||
  demo.keywords.some((keyword) => keyword.toLowerCase().includes(query));

/** The start page: every category on a card, with a live cover and a link to each of its components. */
export function Overview({ theme }: { theme: ThemeDemos }) {
  const [query, setQuery] = useState("");
  const needle = useDeferredValue(query.trim().toLowerCase());
  const groups = CATEGORIES.map((category) => {
    const all = demosIn(theme, category.id);
    return { id: category.id, label: category.label, about: category.about, all, hits: all.filter((demo) => matches(demo, needle)) };
  }).filter((group) => group.all.length > 0);
  const shown = groups.filter((group) => group.hits.length > 0);
  const hitCount = shown.reduce((sum, group) => sum + group.hits.length, 0);

  const blocks = theme.demos.filter((d) => d.category === "blocks").length;
  const facts = [
    { value: theme.demos.length - blocks, label: "components" },
    { value: blocks, label: "page blocks" },
    { value: groups.length, label: "categories" },
    { value: theme.meta.modes.length, label: `modes, ${theme.meta.modes.map((m) => m[0]!.toUpperCase() + m.slice(1)).join(" and ")}` },
  ];

  return (
    <>
      <header className="pt-10 lg:pt-12">
        <p className="text-label font-medium leading-5 text-signal-ink">{theme.meta.name} theme</p>
        <h1 id="page-title" tabIndex={-1} className="mt-1 text-display font-semibold leading-10 tracking-[-0.025em] text-ink outline-none sm:text-display-lg sm:leading-[44px]">
          Every component, by what it's for
        </h1>
        <p className="mt-3 max-w-2xl text-lead leading-7 text-ink-muted">
          {theme.meta.summary} Open a category to try its components side by side, or a component for its example code and props.
          Every preview is live, in Light and Dark.
        </p>
        <dl className="mt-6 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.label} className="flex flex-col rounded-nested bg-panel p-4 shadow-resting">
              <dt className="text-label leading-5 text-ink-muted">{fact.label}</dt>
              <dd className="order-first text-title font-semibold leading-7 tabular-nums text-ink">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section aria-labelledby="categories-title" className="pt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h2 id="categories-title" className="text-heading font-semibold leading-8 tracking-[-0.015em] text-ink">
              Categories
            </h2>
            <p aria-live="polite" className="text-label leading-5 text-ink-muted">
              {needle
                ? `${hitCount} ${hitCount === 1 ? "match" : "matches"} in ${shown.length} ${shown.length === 1 ? "category" : "categories"}`
                : `${theme.demos.length} components and blocks in ${groups.length} categories`}
            </p>
          </div>
          <SearchInput
            aria-label="Filter components"
            placeholder="Filter by name or use, e.g. date"
            shortcut={false}
            maxRecent={0}
            value={query}
            onValueChange={setQuery}
            className="w-full sm:w-80"
          />
        </div>

        {shown.length === 0 ? (
          <div className="rounded-panel bg-panel p-6 shadow-resting">
            <EmptyState
              variant="no-results"
              headingAs="h3"
              title="Nothing matches that"
              description="Try a plainer word for what the component does, such as “upload” or “chart”."
              primaryAction={{ label: "Clear the filter", onClick: () => setQuery("") }}
            />
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((group) => (
              <CategoryCard key={group.id} theme={theme} id={group.id} label={group.label} about={group.about} total={group.all.length} demos={group.hits} filtered={!!needle} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function CategoryCard({
  theme,
  id,
  label,
  about,
  total,
  demos,
  filtered,
}: {
  theme: ThemeDemos;
  id: CategoryId;
  label: string;
  about: string;
  total: number;
  demos: Demo[];
  filtered: boolean;
}) {
  const Icon = CATEGORY_ICONS[id];
  const cover = coverOf(theme, id);
  const titleId = `category-${id}-title`;
  return (
    <li className="relative flex min-w-0 flex-col rounded-panel bg-panel p-1.5 shadow-resting transition-shadow hover:shadow-floating">
      {/* While filtering, the matches are what matter: the cards drop their covers and stay compact. */}
      {cover && !filtered && <Cover demo={cover.demo} scale={cover.scale} />}
      <div className="flex flex-1 flex-col px-3.5 pt-3.5 pb-3">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-control-sm bg-inset text-ink-muted [&_svg]:size-4">
            <Icon strokeWidth={1.75} />
          </span>
          <h3 id={titleId} className="min-w-0 text-body-lg font-semibold leading-6 tracking-[-0.005em] text-ink">
            {/* The whole card opens the category; the component links sit above this one. */}
            <a
              href={hrefOf({ page: "category", category: id })}
              className="outline-none after:absolute after:inset-0 after:rounded-panel focus-visible:after:ring-2 focus-visible:after:ring-signal"
            >
              {label}
            </a>
          </h3>
          <span className="ml-auto shrink-0 text-label tabular-nums text-ink-faint">{filtered ? `${demos.length} of ${total}` : countLabel(id, total)}</span>
        </div>
        <p className="mt-1.5 line-clamp-2 text-label leading-5 text-ink-muted">{about}</p>
        <ul aria-label={`${label} components`} className="relative z-10 mt-3 flex flex-wrap gap-1.5">
          {demos.map((demo) => (
            <li key={demo.slug}>
              <a
                href={hrefOf({ page: "component", category: demo.category, slug: demo.slug })}
                className="inline-flex h-7 items-center rounded-full bg-inset px-2.5 text-caption font-medium text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
              >
                {demo.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

/**
 * A still, shrunken copy of a live demo. It is laid out 1/scale times wider than the card and then scaled down, so it
 * keeps its desktop layout, and it is inert: no focus, no pointer, nothing read out.
 */
function Cover({ demo, scale }: { demo: Demo; scale: number }) {
  const block = demo.category === "blocks";
  return (
    <div aria-hidden inert className="pointer-events-none relative h-44 overflow-hidden rounded-nested bg-backdrop select-none">
      <div
        className={`absolute top-0 left-0 flex justify-center ${block ? "items-start p-6" : "items-center p-8"}`}
        style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        <div className={`@container w-full min-w-0 ${block ? "" : "flex justify-center"}`}>{demo.render()}</div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-8 bg-linear-to-t from-backdrop to-transparent" />
    </div>
  );
}
