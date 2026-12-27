import { MotionConfig } from "motion/react";
import { type MouseEvent, Suspense } from "react";
import { CATEGORIES, type ThemeDemos } from "./demos";
import { KilnLogo } from "./gallery/KilnLogo";
import { demosIn } from "./gallery/meta";
import { useAddress } from "./gallery/navigate";
import { usePageChange } from "./gallery/page-change";
import { Page } from "./gallery/pages";
import { hrefOf, type Route } from "./gallery/route";
import { SearchPalette } from "./gallery/Search";

/*
 * The site. The home page (/) opens on the Copy prompt hero, for agents' owners, with the catalog right below it: search,
 * and the categories (/components is the same page, scrolled to the catalog). A category page shows its components live; a
 * component page shows one live preview, one look at a time (Kiln's themes and the original libraries), with the code on
 * request. The shell is Porcelain in every theme; the address names the theme the previews wear (/glass/charts), and a
 * page's theme control moves between them. /tokens and /all are tooling pages (search finds Tokens; /all is for pnpm shoot
 * and axe). Addresses: gallery/route.ts. Moving between them: gallery/navigate.ts. The code each kind of page loads:
 * gallery/pages.tsx. What a page says about itself, such as its title: gallery/head.ts.
 */

export function App() {
  const { theme, route, pending } = useAddress();
  usePageChange(route, theme);
  // The blocks page is a gallery of whole sections: it takes the full width, without the category column. So do the home
  // page, whose catalog already lists the categories, and the page for an address that names nothing.
  const blocksPage = route.page === "category" && route.category === "blocks";
  const homePage = route.page === "home" || route.page === "components";
  const wide = blocksPage || homePage || route.page === "not-found";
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
            href={hrefOf({ page: "home" }, theme)}
            aria-label="Kiln home"
            className="flex shrink-0 items-center gap-2 rounded-control-sm outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            <KilnLogo className="size-8 shrink-0" />
            <span className="text-body-lg font-semibold tracking-[-0.01em] text-ink max-sm:sr-only">Kiln</span>
          </a>
          <nav aria-label="Site" className="flex min-w-0 items-center gap-1 sm:ml-2">
            <HeaderLink href={hrefOf({ page: "components" }, theme)} current={componentsCurrent} label="Components" />
            <HeaderLink href={hrefOf({ page: "category", category: "blocks" }, theme)} current={blocksCurrent} label="Blocks" />
          </nav>
          <div className="ml-auto flex shrink-0 items-center">
            <SearchPalette theme={theme} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col px-4 sm:px-6 lg:flex-row lg:gap-10">
        {!wide && <SideNav route={route} theme={theme} />}
        <main id="content" aria-busy={pending || undefined} className="min-w-0 flex-1 pb-20">
          <Suspense fallback={<div data-loading="" className="min-h-dvh" />}>
            {/* Home and /components are one page: moving between them keeps it, and the search in it. */}
            <Page key={homePage ? "home" : `${route.page} ${hrefOf(route, theme)}`} route={route} theme={theme} />
          </Suspense>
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
                href={hrefOf({ page: "category", category: category.id }, theme)}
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
                          href={hrefOf({ page: "component", category: demo.category, slug: demo.slug }, theme)}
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
