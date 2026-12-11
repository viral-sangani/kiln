import { Badge, Button, IconButton, Popover, StepSlider, Switch, ThemeToggle, type ThemeMode } from "@kiln/ui/porcelain";
import { MotionConfig } from "motion/react";
import { LayoutGrid, Palette, RotateCcw, Rows3, SlidersHorizontal, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { CATEGORIES, THEMES, themeFromUrl, type ThemeDemos, type ThemeMeta } from "./demos";
import { AllPage } from "./gallery/AllPage";
import { CategoryPage } from "./gallery/CategoryPage";
import { ComponentPage } from "./gallery/ComponentPage";
import { CATEGORY_ICONS, categoryOf, demosIn } from "./gallery/meta";
import { Overview } from "./gallery/Overview";
import { hrefOf, useRoute, type Route } from "./gallery/route";
import { SearchPalette } from "./gallery/Search";
import { store } from "./gallery/store";
import { TokenCards } from "./gallery/Tokens";

/*
 * The playground: a gallery of one Kiln theme. The overview shows every category with a live cover; a category page
 * shows its demos side by side; a component page adds the example code and the props; and one page holds everything,
 * for scanning, screenshots and the page-wide axe test. Pages live in the address after "#/" (see gallery/route.ts).
 */

const DEFAULT_HUE = 232;
const DEFAULT_ROUNDNESS = "1";
const HUES = [
  { label: "Blue", hue: 232 },
  { label: "Teal", hue: 190 },
  { label: "Green", hue: 150 },
  { label: "Amber", hue: 70 },
  { label: "Red", hue: 25 },
  { label: "Violet", hue: 295 },
];
const ROUNDNESS = [
  { value: "0", label: "Square" },
  { value: "0.5", label: "Crisp" },
  { value: "1", label: "Default" },
  { value: "1.4", label: "Soft" },
  { value: "1.8", label: "Round" },
];

/** A token dial on <html>, remembered between visits. */
function useDial(key: string, property: string, fallback: string) {
  const [value, setValue] = useState(() => store.get(key) ?? fallback);
  useEffect(() => {
    document.documentElement.style.setProperty(property, value);
  }, [property, value]);
  const update = (next: string) => {
    setValue(next);
    store.set(key, next === fallback ? null : next);
  };
  return [value, update] as const;
}

/** The title a page gives the browser tab. */
function titleOf(route: Route, theme: ThemeDemos) {
  switch (route.page) {
    case "overview":
      return `Kiln · ${theme.meta.name}`;
    case "tokens":
      return "Tokens · Kiln";
    case "all":
      return "Everything · Kiln";
    case "category":
      return `${categoryOf(route.category).label} · Kiln`;
    case "component": {
      const demo = theme.demos.find((d) => d.slug === route.slug && d.category === route.category);
      return `${demo?.name ?? route.slug} · ${categoryOf(route.category).label} · Kiln`;
    }
  }
}

/**
 * After a move to another page: back to the top, the tab's title, and focus on the new page's heading, so a screen
 * reader announces where it landed and Tab starts from there. The first page keeps focus where the browser puts it.
 */
function usePageChange(route: Route, theme: ThemeDemos) {
  const key = hrefOf(route);
  const first = useRef(true);
  useEffect(() => {
    document.title = titleOf(route, theme);
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    document.getElementById("page-title")?.focus({ preventScroll: true });
    // `key` stands for the route: a new route object with the same address is the same page.
  }, [key, theme]);
}

export function App() {
  // The Kiln theme on show (?theme=), not to be confused with `mode` below, which is Light or Dark.
  const kilnTheme = themeFromUrl();
  const route = useRoute(kilnTheme.demos);
  const [mode, setMode] = useState<ThemeMode>(() => (document.documentElement.classList.contains("dark") ? "dark" : "light"));
  const [hue, setHue] = useDial("kiln-hue", "--kiln-signal-hue", String(DEFAULT_HUE));
  const [roundness, setRoundness] = useDial("kiln-roundness", "--kiln-roundness", DEFAULT_ROUNDNESS);
  const [reduceMotion, setReduceMotion] = useState(false);
  usePageChange(route, kilnTheme);

  const changeMode = (next: ThemeMode) => {
    setMode(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    store.set("kiln-theme", next);
  };

  // The skip link moves focus without touching the address, which holds the page.
  const skip = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    document.getElementById("page-title")?.focus();
  };

  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      <a
        href="#content"
        onClick={skip}
        className="sr-only z-50 rounded-full bg-contrast px-4 py-2 text-label font-medium text-on-contrast focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to the page
      </a>

      <header className="sticky top-0 z-40 border-b border-line-faint bg-page/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
          <a href={hrefOf({ page: "overview" })} className="flex items-center gap-2.5 rounded-control-sm outline-none focus-visible:ring-2 focus-visible:ring-signal">
            <span aria-hidden className="grid size-8 place-items-center rounded-control-sm bg-contrast text-body font-semibold text-on-contrast">
              K
            </span>
            <span className="text-body-lg font-semibold tracking-[-0.01em] text-ink">Kiln</span>
          </a>
          <span className="hidden md:block">
            <Badge size="sm" variant="outline">
              {kilnTheme.meta.name} theme
            </Badge>
          </span>
          {THEMES.length > 1 && (
            // Each theme loads its own stylesheet, so switching reloads the page with ?theme=.
            <nav aria-label="Themes" className="hidden items-center gap-1 md:flex">
              {THEMES.map((t) => (
                <a
                  key={t.id}
                  href={`?theme=${t.id}${location.hash}`}
                  aria-current={t.id === kilnTheme.id ? "page" : undefined}
                  className={`flex h-8 items-center rounded-full px-3 text-label font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal ${
                    t.id === kilnTheme.id ? "bg-tint text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
                  }`}
                >
                  {t.meta.name}
                </a>
              ))}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-2">
            <SearchPalette theme={kilnTheme} />
            <Popover
              title="Tune the tokens"
              description="Every component on the page follows these, live."
              align="end"
              width={320}
              portal
              trigger={
                <IconButton aria-label="Tune the tokens" variant="outline" size="md">
                  <SlidersHorizontal strokeWidth={1.5} />
                </IconButton>
              }
            >
              <div className="mt-4 flex flex-col gap-5">
                <fieldset>
                  <legend className="text-label font-medium leading-5 text-ink">Signal colour</legend>
                  <p className="text-caption leading-4 text-ink-muted">Sets --kiln-signal-hue. Every hue here passes the contrast check.</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {HUES.map((option) => (
                      <label key={option.hue} className="relative grid size-9 cursor-pointer place-items-center rounded-full">
                        <input
                          type="radio"
                          name="kiln-hue"
                          value={option.hue}
                          checked={Number(hue) === option.hue}
                          onChange={() => setHue(String(option.hue))}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden
                          className="size-7 rounded-full ring-offset-2 ring-offset-float transition-shadow peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:ring-2 peer-focus-visible:ring-signal"
                          style={{ background: `oklch(0.53 0.125 ${option.hue})` }}
                        />
                        <span className="sr-only">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <StepSlider label="Roundness" levels={ROUNDNESS} value={roundness} onValueChange={setRoundness} recommended={DEFAULT_ROUNDNESS} />
                <Switch
                  side="left"
                  label="Reduce motion"
                  description="Freezes springs and counters in every demo."
                  checked={reduceMotion}
                  onCheckedChange={setReduceMotion}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  leadingIcon={<RotateCcw strokeWidth={1.5} />}
                  onClick={() => {
                    setHue(String(DEFAULT_HUE));
                    setRoundness(DEFAULT_ROUNDNESS);
                    setReduceMotion(false);
                  }}
                >
                  Reset
                </Button>
              </div>
            </Popover>
            <ThemeToggle value={mode} onValueChange={changeMode} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col px-4 sm:px-6 lg:flex-row lg:gap-10">
        <SideNav route={route} theme={kilnTheme} />
        <main id="content" className="min-w-0 flex-1 pb-24">
          <Page key={hrefOf(route)} route={route} theme={kilnTheme} />
          <Footer meta={kilnTheme.meta} />
        </main>
      </div>
    </MotionConfig>
  );
}

function Page({ route, theme }: { route: Route; theme: ThemeDemos }) {
  switch (route.page) {
    case "overview":
      return <Overview theme={theme} />;
    case "all":
      return <AllPage theme={theme} />;
    case "tokens":
      return (
        <>
          <header className="pt-10 pb-8 lg:pt-12">
            <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.025em] text-ink outline-none">
              Tokens
            </h1>
            <p className="mt-3 max-w-2xl text-lead leading-7 text-ink-muted">
              The values every {theme.meta.name} component is built from, live: turn the dials in the header or switch to Dark and watch them
              change. They live in{" "}
              <code className="rounded-micro bg-inset box-decoration-clone px-1 py-px font-mono text-[0.9em] text-ink wrap-anywhere">
                packages/kiln/src/themes/{theme.id}/tokens.css
              </code>
              .
            </p>
          </header>
          <TokenCards headingLevel={2} />
        </>
      );
    case "category":
      return <CategoryPage theme={theme} category={route.category} />;
    case "component": {
      const demo = theme.demos.find((d) => d.category === route.category && d.slug === route.slug);
      return demo ? <ComponentPage theme={theme} demo={demo} /> : <CategoryPage theme={theme} category={route.category} />;
    }
  }
}

/* Navigation ---------------------------------------------------------------------------------------------------- */

function NavLink({ href, icon: Icon, label, count, current, onCurrent }: { href: string; icon?: LucideIcon; label: string; count?: number; current: boolean; onCurrent?: (node: HTMLAnchorElement | null) => void }) {
  return (
    <a
      ref={current ? onCurrent : undefined}
      href={href}
      aria-current={current ? "page" : undefined}
      className={`flex h-8 items-center gap-2.5 rounded-full px-3 text-label font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal lg:rounded-control-sm lg:px-2.5 ${
        current ? "bg-tint text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
      }`}
    >
      {Icon && <Icon aria-hidden strokeWidth={1.75} className="hidden size-4 shrink-0 lg:block" />}
      <span className="lg:flex-1">{label}</span>
      {count !== undefined && <span className="hidden text-caption tabular-nums text-ink-faint lg:inline">{count}</span>}
    </a>
  );
}

/**
 * Keeps the current link in view in the scrolling row or column. One function for every render, so React calls it only
 * when a link becomes the current one, not each time the page re-renders.
 */
const scrollIn = (node: HTMLAnchorElement | null) => node?.scrollIntoView({ block: "nearest", inline: "nearest" });

/**
 * The pages and categories: a column beside the page from large screens, a row that scrolls sideways above it on
 * smaller ones. The open category also lists its components in the column.
 */
function SideNav({ route, theme }: { route: Route; theme: ThemeDemos }) {
  const openCategory = route.page === "category" || route.page === "component" ? route.category : null;
  const pages = [
    { route: { page: "overview" } as Route, icon: LayoutGrid, label: "Overview" },
    { route: { page: "tokens" } as Route, icon: Palette, label: "Tokens" },
    { route: { page: "all" } as Route, icon: Rows3, label: "Everything" },
  ];
  return (
    <nav
      aria-label="Pages"
      className="sticky top-16 z-30 -mx-4 border-b border-line-faint bg-page/85 px-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:mx-0 lg:h-[calc(100dvh-4rem)] lg:w-56 lg:shrink-0 lg:overflow-y-auto lg:border-0 lg:bg-transparent lg:px-0 lg:pt-8 lg:pb-10 lg:backdrop-blur-none"
    >
      <ul className="flex gap-1 overflow-x-auto py-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:py-0">
        {pages.map((page) => (
          <li key={page.label} className="shrink-0">
            <NavLink href={hrefOf(page.route)} icon={page.icon} label={page.label} current={route.page === page.route.page} onCurrent={scrollIn} />
          </li>
        ))}
        <li aria-hidden className="mx-1 my-1.5 w-px shrink-0 bg-line-faint lg:mx-2.5 lg:my-3 lg:h-px lg:w-auto" />
        {CATEGORIES.map((category) => {
          const demos = demosIn(theme, category.id);
          if (!demos.length) return null;
          const open = openCategory === category.id;
          return (
            <li key={category.id} className="shrink-0">
              <NavLink
                href={hrefOf({ page: "category", category: category.id })}
                icon={CATEGORY_ICONS[category.id]}
                label={category.label}
                count={demos.length}
                current={route.page === "category" && open}
                onCurrent={scrollIn}
              />
              {open && (
                <ul className="mt-0.5 mb-2 ml-[1.0625rem] hidden flex-col gap-px border-l border-line-faint pl-2.5 lg:flex">
                  {demos.map((demo) => {
                    const current = route.page === "component" && route.slug === demo.slug;
                    return (
                      <li key={demo.slug}>
                        <a
                          ref={current ? scrollIn : undefined}
                          href={hrefOf({ page: "component", category: demo.category, slug: demo.slug })}
                          aria-current={current ? "page" : undefined}
                          className={`flex min-h-7 items-center rounded-control-sm px-2 py-1 text-label leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal ${
                            current ? "bg-tint font-medium text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
                          }`}
                        >
                          {demo.name}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* Footer ------------------------------------------------------------------------------------------------------- */

function Footer({ meta }: { meta: ThemeMeta }) {
  return (
    <footer className="mt-20 border-t border-line-faint pt-6 text-label leading-5 text-ink-muted">
      <p>
        {meta.sources.map((source) => (
          <span key={source.url}>
            Components marked “{source.license} port” in {meta.name} are adapted from {source.name} ({source.url.replace(/^https:\/\//, "")}),{" "}
            {source.copyright}, under the {source.license} License.{" "}
          </span>
        ))}
        The notices ship in packages/kiln/THIRD_PARTY_NOTICES.md. {meta.originals} Everything else is original Kiln work, MIT licensed.
      </p>
    </footer>
  );
}
