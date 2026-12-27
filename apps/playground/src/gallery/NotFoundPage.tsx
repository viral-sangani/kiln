import { Button } from "@kilnui/react/porcelain";
import { ArrowRight, Search } from "lucide-react";
import { useContext } from "react";
import renamed from "../../../../packages/kiln/renamed.json";
import { CATEGORIES, THEMES, type Demo, type ThemeDemos } from "../demos";
import { wordsOf } from "../demos/words";
import { useHydrated } from "./hydrated";
import { categoryOf } from "./meta";
import { InitialPath } from "./navigate";
import { hrefOf } from "./route";
import { openSearch } from "./Search";

/** A component that went away or changed its name, from packages/kiln/renamed.json. */
interface Renamed {
  from: string;
  name: string;
  to: string;
  how: string;
}

/** How many single-letter edits turn `a` into `b`. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length]!;
}

/** The parts of an address that name a page, without a theme: "/glass/charts/line-chrt" is ["charts", "line-chrt"]. */
function partsOf(path: string): string[] {
  const parts = path
    .toLowerCase()
    .split("/")
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
  if (THEMES.some((t) => t.id === parts[0])) parts.shift();
  return parts;
}

/**
 * The components whose address is closest to one that names nothing: a slug spelled a little wrong, or one filed under
 * another category. At most `count`, best first, and none that are far off.
 */
export function nearestDemos(theme: ThemeDemos, path: string, count = 5): Demo[] {
  const parts = partsOf(path);
  const word = parts.at(-1);
  if (!word) return [];
  const asked = parts.length > 1 ? parts[0] : undefined;
  const scored = theme.demos.map((demo) => {
    const slug = demo.slug;
    let score = distance(word, slug) / Math.max(word.length, slug.length);
    if (slug.includes(word) || word.includes(slug)) score = Math.min(score, 0.25);
    if (wordsOf(demo, theme.id).some((keyword) => keyword.toLowerCase().replace(/\s+/g, "-") === word)) score = Math.min(score, 0.2);
    if (asked && demo.category === asked) score -= 0.05;
    return { demo, score };
  });
  return scored
    .filter(({ score }) => score <= 0.45)
    .sort((a, b) => a.score - b.score)
    .slice(0, count)
    .map(({ demo }) => demo);
}

/** An entry of renamed.json for this address, if the component it names has moved. */
export function renamedFor(path: string): Renamed | undefined {
  const parts = partsOf(path);
  const at = parts.slice(-2).join("/");
  return (renamed as Renamed[]).find((entry) => entry.from === at);
}

/** An address that names no page, component or block: what was meant, if we can tell, and a search. */
export function NotFoundPage({ theme }: { theme: ThemeDemos }) {
  const initial = useContext(InitialPath);
  const hydrated = useHydrated();
  const path = hydrated ? location.pathname : (initial ?? "/");
  const moved = renamedFor(path);
  const movedTo = moved && theme.demos.find((d) => `${d.category}/${d.slug}` === moved.to);
  const near = nearestDemos(theme, path).filter((demo) => demo !== movedTo);
  const category = CATEGORIES.find((c) => c.id === partsOf(path)[0]);

  return (
    <div className="pt-8 lg:pt-10">
      <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
        {moved ? `${moved.name} has moved` : "Nothing at this address"}
      </h1>

      {moved && movedTo ? (
        <div className="mt-6 max-w-xl rounded-panel bg-panel p-1.5 shadow-resting">
          <a
            href={hrefOf({ page: "component", category: movedTo.category, slug: movedTo.slug }, theme)}
            className="flex items-center justify-between gap-4 rounded-nested px-3 py-3 outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
          >
            <span className="min-w-0">
              <span className="block text-body font-medium leading-5 text-ink">{movedTo.name}</span>
              <span className="block text-label leading-5 text-ink-muted">{moved.how}</span>
            </span>
            <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 shrink-0 text-ink-muted" />
          </a>
        </div>
      ) : (
        near.length > 0 && (
          <section aria-labelledby="near-title" className="mt-6 max-w-xl">
            <h2 id="near-title" className="text-label font-medium leading-5 text-ink-muted">
              Did you mean
            </h2>
            <ul className="mt-2 divide-y divide-line-faint overflow-hidden rounded-panel bg-panel shadow-resting">
              {near.map((demo) => (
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
          </section>
        )
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button variant="secondary" leadingIcon={<Search strokeWidth={1.75} />} onClick={openSearch}>
          Search components
        </Button>
        <a
          href={category ? hrefOf({ page: "category", category: category.id }, theme) : hrefOf({ page: "components" }, theme)}
          className="inline-flex h-9 items-center rounded-control px-3.5 text-body font-medium text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
        >
          {category ? `All of ${category.label}` : "Browse the components"}
        </a>
      </div>
    </div>
  );
}
