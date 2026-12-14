import { MotionConfig } from "motion/react";
import { type MouseEvent, useEffect, useRef } from "react";
import { CATEGORIES, themeFromUrl, type ThemeDemos, type ThemeMeta } from "./demos";
import { AllPage } from "./gallery/AllPage";
import { CategoryPage } from "./gallery/CategoryPage";
import { ComponentPage } from "./gallery/ComponentPage";
import { categoryOf, demosIn } from "./gallery/meta";
import { ModeControl } from "./gallery/ModeControl";
import { KilnLogo } from "./gallery/KilnLogo";
import { Landing } from "./gallery/Landing";
import { ComponentsOverview } from "./gallery/Overview";
import { hrefOf, useRoute, type Route } from "./gallery/route";
import { SearchPalette } from "./gallery/Search";
import { TokenCards } from "./gallery/Tokens";

/*
 * The playground. The start page (#/) is for agents' owners: one Copy prompt button, and quiet links to Components and
 * Blocks. Everything else is the browser: the Components index lists the categories; a category page shows its
 * components live; a component page shows one live preview, one look at a time (Kiln's themes and the original
 * libraries), with the code on request. There is no site-wide theme switch: `?theme=<id>` still names the theme the
 * previews load, and a component page's Look control moves between themes. #/tokens and #/all stay as tooling pages
 * (search finds Tokens; #/all is for pnpm shoot and axe). Pages live in the address after "#/" (see gallery/route.ts).
 */

/** The title a page gives the browser tab. */
function titleOf(route: Route, theme: ThemeDemos) {
  switch (route.page) {
    case "home":
      return "Kiln";
    case "components":
      return "Components · Kiln";
    case "tokens":
      return "Tokens · Kiln";
    case "all":
      return "All demos · Kiln";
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
  const kilnTheme = themeFromUrl();
  const route = useRoute(kilnTheme.demos);
  usePageChange(route, kilnTheme);
  // The blocks page is a gallery of whole sections: it takes the full width, without the category column.
  const blocksPage = route.page === "category" && route.category === "blocks";
  // Where the header marks the reader: on a section's own page ("page"), or inside it ("true"): a category or a
  // component counts as Components, a block's own page as Blocks.
  const inBlocks = (route.page === "category" || route.page === "component") && route.category === "blocks";
  const inComponents = route.page === "components" || ((route.page === "category" || route.page === "component") && !inBlocks);
  const componentsCurrent = route.page === "components" ? "page" : inComponents ? "true" : undefined;
  const blocksCurrent = blocksPage ? "page" : inBlocks ? "true" : undefined;

  // The skip link moves focus without touching the address, which holds the page.
  const skip = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    document.getElementById("page-title")?.focus();
  };

  // The start page stands alone: no header, side navigation or footer.
  if (route.page === "home")
    return (
      <MotionConfig reducedMotion="user">
        <Landing theme={kilnTheme} />
      </MotionConfig>
    );

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#content"
        onClick={skip}
        className="sr-only z-50 rounded-full bg-contrast px-4 py-2 text-label font-medium text-on-contrast focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to the page
      </a>

      <header className="sticky top-0 z-40 border-b border-line-faint bg-page/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
          <a
            href={hrefOf({ page: "home" })}
            aria-label="Kiln home"
            className="flex shrink-0 items-center gap-2 rounded-control-sm outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            <KilnLogo className="size-8 shrink-0" />
            <span className="text-body-lg font-semibold tracking-[-0.01em] text-ink max-sm:sr-only">Kiln</span>
          </a>
          <nav aria-label="Site" className="flex min-w-0 items-center gap-1 sm:ml-2">
            <HeaderLink href={hrefOf({ page: "components" })} current={componentsCurrent} label="Components" />
            <HeaderLink href={hrefOf({ page: "category", category: "blocks" })} current={blocksCurrent} label="Blocks" />
          </nav>
          <div className="ml-auto flex shrink-0 items-center">
            <SearchPalette theme={kilnTheme} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col px-4 sm:px-6 lg:flex-row lg:gap-10">
        {!blocksPage && <SideNav route={route} theme={kilnTheme} />}
        <main id="content" className="min-w-0 flex-1 pb-20">
          <Page key={hrefOf(route)} route={route} theme={kilnTheme} />
          <Footer meta={kilnTheme.meta} />
        </main>
      </div>
    </MotionConfig>
  );
}

/** A section link in the header, filled while the reader is in that section. */
function HeaderLink({ href, label, current }: { href: string; label: string; current: "page" | "true" | undefined }) {
  return (
    <a
      href={href}
      aria-current={current}
      className={`flex h-8 shrink-0 items-center rounded-full px-3 text-label font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal ${
        current ? "bg-tint text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
      }`}
    >
      {label}
    </a>
  );
}

function Page({ route, theme }: { route: Route; theme: ThemeDemos }) {
  switch (route.page) {
    case "home":
      return <Landing theme={theme} />;
    case "components":
      return <ComponentsOverview theme={theme} />;
    case "all":
      return <AllPage theme={theme} />;
    case "tokens":
      return (
        <>
          <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-8 pb-6 lg:pt-10">
            <h1 id="page-title" tabIndex={-1} className="text-display font-semibold leading-10 tracking-[-0.02em] text-ink outline-none">
              Tokens
            </h1>
            <ModeControl />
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

function NavLink({ href, label, count, current, open }: { href: string; label: string; count: number; current: boolean; open: boolean }) {
  return (
    <a
      ref={open ? scrollIn : undefined}
      href={href}
      aria-current={current ? "page" : undefined}
      className={`flex h-8 items-center gap-2 rounded-full px-3 text-label font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal lg:rounded-control-sm lg:px-2.5 ${
        current ? "bg-tint text-ink" : open ? "bg-tint text-ink lg:bg-transparent" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
      }`}
    >
      <span className="lg:flex-1">{label}</span>
      <span className="hidden text-caption tabular-nums text-ink-faint lg:inline">{count}</span>
    </a>
  );
}

/**
 * Keeps the current link in view in the scrolling row or column. One function for every render, so React calls it only
 * when a link becomes the current one, not each time the page re-renders.
 */
const scrollIn = (node: HTMLAnchorElement | null) => node?.scrollIntoView({ block: "nearest", inline: "nearest" });

/**
 * The categories: a column beside the page from large screens, a row that scrolls sideways above it on smaller ones.
 * The open category also lists its components in the column.
 */
function SideNav({ route, theme }: { route: Route; theme: ThemeDemos }) {
  const openCategory = route.page === "category" || route.page === "component" ? route.category : null;
  return (
    <nav
      aria-label="Categories"
      className="sticky top-14 z-30 -mx-4 border-b border-line-faint bg-page/85 px-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:mx-0 lg:h-[calc(100dvh-3.5rem)] lg:w-52 lg:shrink-0 lg:overflow-y-auto lg:border-0 lg:bg-transparent lg:px-0 lg:pt-8 lg:pb-10 lg:backdrop-blur-none"
    >
      <ul className="flex gap-1 overflow-x-auto py-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:py-0">
        {CATEGORIES.map((category) => {
          const demos = demosIn(theme, category.id);
          if (!demos.length) return null;
          const open = openCategory === category.id;
          return (
            <li key={category.id} className="shrink-0">
              <NavLink
                href={hrefOf({ page: "category", category: category.id })}
                label={category.label}
                count={demos.length}
                current={route.page === "category" && open}
                open={open}
              />
              {open && (
                <ul className="mt-0.5 mb-2 ml-3 hidden flex-col gap-px border-l border-line-faint pl-2 lg:flex">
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
  const sources = meta.sources.map((source) => `${source.name} (${source.license})`).join(", ");
  return (
    <footer className="mt-16 border-t border-line-faint pt-5 text-caption leading-5 text-ink-muted">
      {sources ? `Ported components adapted from ${sources}; notices in packages/kiln/THIRD_PARTY_NOTICES.md. ` : ""}Kiln is MIT licensed.
    </footer>
  );
}
