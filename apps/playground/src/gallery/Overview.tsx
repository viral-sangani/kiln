import { Button, EmptyState, SearchInput } from "@kiln/ui/porcelain";
import { Check, Copy } from "lucide-react";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { CATEGORIES, type Demo, type ThemeDemos } from "../demos";
import { kilnPrompt } from "../prompt";
import { categoryOf, countLabel, coverOf, demosIn } from "./meta";
import { hrefOf } from "./route";

/** Matches a demo by its name, summary or search words. */
const matches = (demo: Demo, query: string) =>
  demo.name.toLowerCase().includes(query) || demo.summary.toLowerCase().includes(query) || demo.keywords.some((keyword) => keyword.toLowerCase().includes(query));

/** The start page: copy the prompt, search, or open a category. */
export function Overview({ theme }: { theme: ThemeDemos }) {
  const [query, setQuery] = useState("");
  const needle = useDeferredValue(query.trim().toLowerCase());
  const categories = CATEGORIES.filter((c) => demosIn(theme, c.id).length > 0);
  const hits = needle ? theme.demos.filter((demo) => matches(demo, needle)) : [];

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-8 lg:pt-10">
        <div className="min-w-0">
          <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
            Components
          </h1>
          <p className="mt-1 text-label leading-5 text-ink-muted">
            {theme.demos.length} in {categories.length} categories · {theme.meta.name}
          </p>
        </div>
        <CopyPrompt theme={theme} />
      </header>

      <div className="mt-6">
        <SearchInput
          aria-label="Search components"
          placeholder="Search by name or use, e.g. date"
          shortcut={false}
          maxRecent={0}
          value={query}
          onValueChange={setQuery}
          className="w-full sm:max-w-md"
        />
      </div>

      {needle ? (
        <section aria-labelledby="results-title" className="mt-6">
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
                    href={hrefOf({ page: "component", category: demo.category, slug: demo.slug })}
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
        <section aria-labelledby="categories-title" className="mt-8">
          <h2 id="categories-title" className="sr-only">
            Categories
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((category) => {
              const cover = coverOf(theme, category.id);
              return (
                <li key={category.id} className="relative flex min-w-0 flex-col rounded-panel bg-panel p-1.5 shadow-resting transition-shadow hover:shadow-floating">
                  {cover && <Cover demo={cover.demo} scale={cover.scale} />}
                  <div className="flex items-baseline justify-between gap-3 px-2.5 pt-2.5 pb-1.5">
                    <h3 className="min-w-0 text-body font-medium leading-5 text-ink">
                      <a
                        href={hrefOf({ page: "category", category: category.id })}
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

/** Copies a write-up an agent can paste into another project, for the theme on show, with "Copied" for a moment after. */
function CopyPrompt({ theme }: { theme: ThemeDemos }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    const prompt = kilnPrompt(theme);
    let ok = false;
    try {
      await navigator.clipboard.writeText(prompt);
      ok = true;
    } catch {
      // No clipboard API or no permission: fall back to a hidden text area.
      const area = document.createElement("textarea");
      area.value = prompt;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      area.remove();
    }
    setState(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };

  return (
    <div className="flex items-center gap-3">
      <span role="status" className="text-label leading-5 text-ink-muted">
        {state === "copied" ? <span className="sr-only">Prompt copied to the clipboard</span> : state === "failed" ? "Couldn’t copy. Check clipboard permissions." : null}
      </span>
      <Button variant="primary" leadingIcon={state === "copied" ? <Check strokeWidth={2} /> : <Copy strokeWidth={1.75} />} onClick={copy}>
        {state === "copied" ? "Copied" : "Copy prompt"}
      </Button>
    </div>
  );
}

/**
 * A still, shrunken copy of a live demo. It is laid out 1/scale times wider than the card and then scaled down, so it
 * keeps its desktop layout, and it is inert: no focus, no pointer, nothing read out.
 */
function Cover({ demo, scale }: { demo: Demo; scale: number }) {
  const block = demo.category === "blocks";
  return (
    <div aria-hidden inert className="pointer-events-none relative h-40 overflow-hidden rounded-nested bg-backdrop select-none">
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
