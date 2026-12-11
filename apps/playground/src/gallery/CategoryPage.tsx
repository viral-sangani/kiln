import { Breadcrumbs } from "@kiln/ui/porcelain";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CATEGORIES, type CategoryId, type ThemeDemos } from "../demos";
import { DemoTile } from "./DemoTile";
import { CATEGORY_ICONS, categoryOf, countLabel, demosIn, neighbours, portLabelOf } from "./meta";
import { hrefOf } from "./route";

/** One category: its live demos side by side, then the categories before and after it. */
export function CategoryPage({ theme, category }: { theme: ThemeDemos; category: CategoryId }) {
  const { label, about } = categoryOf(category);
  const Icon = CATEGORY_ICONS[category];
  const demos = demosIn(theme, category);
  const ported = demos.filter((d) => d.origin === "ported").length;
  const portLabel = portLabelOf(theme);
  const withDemos = CATEGORIES.filter((c) => demosIn(theme, c.id).length > 0);
  const { previous, next } = neighbours(withDemos, withDemos.findIndex((c) => c.id === category));

  return (
    <>
      <header className="pt-8 lg:pt-10">
        <Breadcrumbs size="sm" items={[{ label: "Overview", href: hrefOf({ page: "overview" }) }, { label }]} />
        <div className="mt-5 flex items-start gap-4">
          <span aria-hidden className="hidden size-12 shrink-0 place-items-center rounded-panel bg-panel text-ink-muted shadow-resting sm:grid [&_svg]:size-6">
            <Icon strokeWidth={1.5} />
          </span>
          <div className="min-w-0">
            <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
              {label}
            </h1>
            <p className="mt-1.5 max-w-2xl text-body leading-6 text-ink-muted">{about}</p>
            <p className="mt-2 text-label leading-5 text-ink-faint">
              {countLabel(category, demos.length)}
              {ported > 0 && ported < demos.length ? ` · ${ported} ported, ${demos.length - ported} original` : ported === demos.length ? " · all ported" : " · all original"}
            </p>
          </div>
        </div>
        {demos.length > 3 && (
          // The column beside the page lists them from large screens up.
          <nav aria-label={`${label} components`} className="mt-5 lg:hidden">
            <ul className="flex flex-wrap gap-1.5">
              {demos.map((demo) => (
                <li key={demo.slug}>
                  <a
                    href={hrefOf({ page: "component", category, slug: demo.slug })}
                    className="inline-flex h-7 items-center rounded-full bg-panel px-2.5 text-caption font-medium text-ink-muted shadow-hairline outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
                  >
                    {demo.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {demos.map((demo) => (
          <DemoTile key={demo.slug} demo={demo} portLabel={portLabel} headingLevel={2} />
        ))}
      </div>

      <Pager
        label="Categories"
        previous={previous && { href: hrefOf({ page: "category", category: previous.id }), label: previous.label }}
        next={next && { href: hrefOf({ page: "category", category: next.id }), label: next.label }}
      />
    </>
  );
}

/** Links to the pages before and after this one, e.g. the neighbouring categories or components. */
export function Pager({ label, previous, next }: { label: string; previous?: { href: string; label: string }; next?: { href: string; label: string } }) {
  if (!previous && !next) return null;
  const link =
    "group flex min-w-0 flex-1 flex-col gap-0.5 rounded-panel bg-panel px-4 py-3 shadow-resting outline-none transition-shadow hover:shadow-floating focus-visible:ring-2 focus-visible:ring-signal";
  return (
    <nav aria-label={label} className="mt-12 flex flex-col gap-3 sm:flex-row">
      {previous ? (
        <a href={previous.href} rel="prev" className={link}>
          <span className="flex items-center gap-1 text-caption leading-4 text-ink-muted">
            <ArrowLeft aria-hidden strokeWidth={1.75} className="size-3.5" /> Previous
          </span>
          <span className="truncate text-body font-medium leading-6 text-ink">{previous.label}</span>
        </a>
      ) : (
        <span className="hidden flex-1 sm:block" />
      )}
      {next ? (
        <a href={next.href} rel="next" className={`${link} items-end text-right`}>
          <span className="flex items-center gap-1 text-caption leading-4 text-ink-muted">
            Next <ArrowRight aria-hidden strokeWidth={1.75} className="size-3.5" />
          </span>
          <span className="max-w-full truncate text-body font-medium leading-6 text-ink">{next.label}</span>
        </a>
      ) : (
        <span className="hidden flex-1 sm:block" />
      )}
    </nav>
  );
}
