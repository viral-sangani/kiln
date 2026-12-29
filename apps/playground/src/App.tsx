import { Drawer, IconButton } from "@kilnui/react/porcelain";
import { Menu } from "lucide-react";
import { MotionConfig } from "motion/react";
import { type MouseEvent, Suspense, useState } from "react";
import { CATEGORIES, type ThemeDemos } from "./demos";
import { GitHubMark, KilnLogo } from "./gallery/KilnLogo";
import { demosIn } from "./gallery/meta";
import { REPO } from "./install";
import { ModeControl } from "./gallery/ModeControl";
import { useAddress } from "./gallery/navigate";
import { usePageChange } from "./gallery/page-change";
import { Page } from "./gallery/pages";
import { hrefOf, type Route } from "./gallery/route";
import { SearchPalette } from "./gallery/Search";
import { SHELL_LAYER } from "./gallery/stage";
import { ThemeControl } from "./gallery/ThemeControl";

/*
 * The site. The home page opens the SDK or Studio. The SDK overview (/sdk) shows the theme choices, then the catalog's
 * categories and how to add Kiln by hand (/components is the same page, scrolled to the catalog). A category page shows
 * its components live; a component page shows one live preview in one of Kiln's themes, with the original library's
 * version to compare, the code on request, the import line and the props. The shell is Porcelain in every theme; the
 * address names the theme the previews wear (/glass/charts), and the header's theme control moves between them. Below
 * 1024 px the categories move from the column beside the page into the header's menu. /tokens and /all are tooling
 * pages (search finds Tokens; /all is for pnpm shoot and axe). Addresses: gallery/route.ts. Moving between them:
 * gallery/navigate.ts. The code each kind of page loads: gallery/pages.tsx. What a page says about itself: gallery/head.ts.
 */

export function App() {
  const { theme, route, pending } = useAddress();
  usePageChange(route, theme);
  if (route.page === "start") return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={null}>
        <Page route={route} theme={theme} />
      </Suspense>
    </MotionConfig>
  );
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
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <SiteMenu route={route} theme={theme} componentsCurrent={componentsCurrent} blocksCurrent={blocksCurrent} />
          <a
            href="/"
            aria-label="Kiln home"
            className="flex shrink-0 items-center gap-2 rounded-control-sm outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            <KilnLogo className="size-8 shrink-0" />
            <span className="text-body-lg font-semibold tracking-[-0.01em] text-ink max-[359px]:sr-only">Kiln</span>
          </a>
          <nav aria-label="Site" className="flex min-w-0 items-center gap-1 max-md:hidden sm:ms-2">
            <HeaderLink href={hrefOf({ page: "home" }, theme)} current={route.page === "home" ? "page" : undefined} label="UI SDK" />
            <HeaderLink href={hrefOf({ page: "components" }, theme)} current={componentsCurrent} label="Components" />
            <HeaderLink href={hrefOf({ page: "category", category: "blocks" }, theme)} current={blocksCurrent} label="Blocks" />
          </nav>
          <div className="ms-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <SearchPalette theme={theme} />
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              aria-label="Kiln on GitHub (opens in a new tab)"
              className="flex size-9 items-center justify-center rounded-full text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal"
            >
              <GitHubMark className="size-5" />
            </a>
            <div className="flex items-center gap-2 max-lg:hidden">
              <ThemeControl theme={theme} route={route} />
              <ModeControl compact />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col px-4 sm:px-6 lg:flex-row lg:gap-10">
        {!wide && <SideNav route={route} theme={theme} />}
        <main id="content" aria-busy={pending || undefined} className="min-w-0 flex-1 pb-20">
          <Suspense fallback={<div data-loading="" className="min-h-dvh" />}>
            {/* Home and /components are one page: moving between them keeps it. */}
            <Page key={homePage ? "home" : `${route.page} ${hrefOf(route, theme)}`} route={route} theme={theme} />
          </Suspense>
        </main>
      </div>
    </MotionConfig>
  );
}

/** A section link in the header, filled while the reader is in that section. */
function HeaderLink({ href, label, current, block = false }: { href: string; label: string; current: "page" | "true" | undefined; block?: boolean }) {
  return (
    <a
      href={href}
      aria-current={current}
      className={`flex shrink-0 items-center ${block ? "h-9 rounded-control-sm px-2.5" : "h-8 rounded-full px-3"} text-label font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal ${
        current ? "bg-tint text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
      }`}
    >
      {label}
    </a>
  );
}

/* Navigation ---------------------------------------------------------------------------------------------------- */

/**
 * Keeps the current link in view in the scrolling column or menu. One function for every render, so React calls it only
 * when a link becomes the current one, not each time the page re-renders.
 */
const scrollIn = (node: HTMLAnchorElement | null) => node?.scrollIntoView({ block: "nearest", inline: "nearest" });

/** The categories, with the open one's components under it: the column beside the page, and the phone menu's list. */
function CategoryList({ route, theme }: { route: Route; theme: ThemeDemos }) {
  const openCategory = route.page === "category" || route.page === "component" ? route.category : null;
  return (
    <ul className="flex flex-col gap-0.5">
      {CATEGORIES.map((category) => {
        const demos = demosIn(theme, category.id);
        if (!demos.length) return null;
        const open = openCategory === category.id;
        const current = route.page === "category" && open;
        return (
          <li key={category.id}>
            <a
              ref={current ? scrollIn : undefined}
              href={hrefOf({ page: "category", category: category.id }, theme)}
              aria-current={current ? "page" : undefined}
              className={`flex min-h-9 items-center gap-2 rounded-control-sm px-2.5 text-label font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal lg:min-h-8 ${
                current ? "bg-tint text-ink" : open ? "text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
              }`}
            >
              <span className="flex-1">{category.label}</span>
              <span className="text-caption tabular-nums text-ink-faint">{demos.length}</span>
            </a>
            {open && (
              <ul className="ms-3 mt-0.5 mb-2 flex flex-col gap-px border-s border-line-faint ps-2">
                {demos.map((demo) => {
                  const here = route.page === "component" && route.slug === demo.slug;
                  return (
                    <li key={demo.slug}>
                      <a
                        ref={here ? scrollIn : undefined}
                        href={hrefOf({ page: "component", category: demo.category, slug: demo.slug }, theme)}
                        aria-current={here ? "page" : undefined}
                        className={`flex min-h-8 items-center rounded-control-sm px-2 py-1 text-label leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal lg:min-h-7 ${
                          here ? "bg-tint font-medium text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"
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
  );
}

/** The categories in a column beside the page, from large screens. Below that, the menu in the header has them. */
function SideNav({ route, theme }: { route: Route; theme: ThemeDemos }) {
  return (
    <nav aria-label="Categories" className="sticky top-14 h-[calc(100dvh-3.5rem)] w-52 shrink-0 overflow-y-auto pt-8 pb-10 max-lg:hidden">
      <CategoryList route={route} theme={theme} />
    </nav>
  );
}

/**
 * The site's menu below 1024 px, where the column beside the page doesn't fit: the sections, the theme and the mode,
 * and every category, in a drawer from the start edge. A press on any link in it closes it.
 */
function SiteMenu({
  route,
  theme,
  componentsCurrent,
  blocksCurrent,
}: {
  route: Route;
  theme: ThemeDemos;
  componentsCurrent: "page" | "true" | undefined;
  blocksCurrent: "page" | "true" | undefined;
}) {
  const [open, setOpen] = useState(false);
  const closeOnLink = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a[href]")) setOpen(false);
  };
  return (
    <>
      <IconButton variant="ghost" aria-label="Menu" aria-haspopup="dialog" aria-expanded={open} className="-ms-1 lg:hidden" onClick={() => setOpen(true)}>
        <Menu strokeWidth={1.75} />
      </IconButton>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        side="left"
        size="sm"
        title="Kiln"
        labels={{ close: "Close the menu" }}
        className={`${SHELL_LAYER} max-w-[calc(100vw-2.5rem)]`}
      >
        <div onClick={closeOnLink} className="flex flex-col gap-5 pb-4">
          <nav aria-label="Sections" className="flex flex-col gap-0.5">
            <HeaderLink href={hrefOf({ page: "components" }, theme)} current={componentsCurrent} label="Components" block />
            <HeaderLink href={hrefOf({ page: "category", category: "blocks" }, theme)} current={blocksCurrent} label="Blocks" block />
            <HeaderLink href={hrefOf({ page: "tokens" }, theme)} current={route.page === "tokens" ? "page" : undefined} label="Tokens" block />
          </nav>
          <div className="flex flex-col gap-2">
            <ThemeControl theme={theme} route={route} fullWidth />
            <ModeControl />
          </div>
          <nav aria-label="Categories">
            <CategoryList route={route} theme={theme} />
          </nav>
        </div>
      </Drawer>
    </>
  );
}
