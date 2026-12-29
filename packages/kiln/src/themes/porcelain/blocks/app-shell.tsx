"use client";

/*
 * Kiln blocks · App shell. Original Kiln work (not ported).
 * A sidebar with search, sections of links and the signed-in person; a header with breadcrumbs and
 * actions; and a content area that scrolls on its own. Narrower than 768px (its own width, not the
 * window's), the sidebar turns into a drawer behind a menu button.
 */

import { useSkin } from "../../../core/skin.js";
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode, type ComponentProps } from "react";
import { Menu, X } from "lucide-react";
import { ESCAPE_LAYER } from "../../../core/layer.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Avatar } from "../components/data-display/avatar.js";
import { Breadcrumbs, type BreadcrumbItem, type BreadcrumbsLabels } from "../components/navigation/breadcrumbs.js";
import { SearchInput, type SearchInputLabels } from "../components/text-entry/search-input.js";

export interface AppShellNavItem {
  id: string;
  label: string;
  /** A 16 px glyph before the label. */
  icon?: ReactNode;
  /** Makes the item a link. Without one it is a button that only calls `onNavigate`. */
  href?: string;
  /** A count or short tag after the label, e.g. 3 unread. */
  badge?: ReactNode;
}

export interface AppShellNavSection {
  id: string;
  /** Small heading over the section. Leave it out for the first section. */
  label?: string;
  items: AppShellNavItem[];
}

export interface AppShellUser {
  name: string;
  /** Second line, e.g. an email or the plan. */
  detail?: string;
  src?: string;
}

export interface AppShellSearch {
  placeholder?: string;
  onSearch?: (query: string) => void;
  /** The letter that focuses search with ⌘ or Ctrl. Off by default, so the shell doesn't take a shortcut your app uses. */
  shortcut?: string | false;
}

/** Every word App shell writes itself, for translation. */
export interface AppShellLabels {
  /** The narrow layout's button that opens the sidebar: "Open menu". */
  openMenu: string;
  /** The button that closes it: "Close menu". */
  closeMenu: string;
  /** The search field's placeholder when `search.placeholder` is not set: "Search". */
  search: string;
  /** The search field's own words: its clear button and what it announces. */
  searchInput: Partial<SearchInputLabels>;
  /** The breadcrumbs' own words: the “…” button's name. */
  breadcrumbs: Partial<BreadcrumbsLabels>;
}

const DEFAULT_LABELS: AppShellLabels = {
  openMenu: "Open menu",
  closeMenu: "Close menu",
  search: "Search",
  searchInput: {},
  breadcrumbs: {},
};

export interface AppShellProps extends Omit<ComponentProps<"div">, "children"> {
  /** The product mark and name at the top of the sidebar. */
  brand?: ReactNode;
  nav: AppShellNavSection[];
  /** The current item's id. It is highlighted and gets aria-current="page". */
  activeId?: string;
  /** Called on every item click. Call `event.preventDefault()` to route in your app instead of following the href. */
  onNavigate?: (item: AppShellNavItem, event: MouseEvent<HTMLElement>) => void;
  /** Shows a search field over the links. */
  search?: AppShellSearch | false;
  user?: AppShellUser;
  /** Next to the person, e.g. a settings button. */
  userAction?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  /** On the right of the header, e.g. a Share button. */
  actions?: ReactNode;
  /** Names the sidebar's navigation (Main). */
  navLabel?: string;
  /** Renders the content area as a plain div instead of <main>, for a preview inside another page. */
  embedded?: boolean;
  /** The words it writes itself, e.g. `{ openMenu: "Menü öffnen", closeMenu: "Menü schließen" }`. See `AppShellLabels`. */
  labels?: Partial<AppShellLabels>;
  children?: ReactNode;
}

const itemBase =
  "flex h-8 w-full items-center gap-2.5 rounded-control-sm px-2 text-start text-label font-medium leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal [&_svg]:size-4 [&_svg]:shrink-0";

export function AppShell({
  brand,
  nav,
  activeId,
  onNavigate,
  search,
  user,
  userAction,
  breadcrumbs,
  actions,
  navLabel = "Main",
  embedded = false,
  labels,
  children,
  className = "",
  ...rest
}: AppShellProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const [open, setOpen] = useState(false);
  const sidebarId = useId();
  const menuRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const Content = embedded ? "div" : "main";

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) menuRef.current?.focus();
  };

  // The drawer takes focus when it opens, and Escape closes it. Like a modal, it reads the key on the window after the
  // page's own handlers: a menu or list open in the drawer, or a dialog opened from it, closes first. Inside a modal,
  // the ESCAPE_LAYER mark tells that modal to leave the key to the drawer while it is open.
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const dialog = event.target instanceof Element ? event.target.closest("dialog[open]") : null;
      if (dialog && !dialog.contains(closeRef.current)) return;
      event.preventDefault();
      setOpen(false);
      menuRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div {...rest} className={`@container/shell relative flex h-full min-h-[480px] w-full overflow-hidden bg-backdrop kiln-glass-canvas text-ink ${className}`}>
      {open && <div aria-hidden className="absolute inset-0 z-10 bg-scrim @3xl/shell:hidden" onClick={() => close(true)} />}

      <div
        id={sidebarId}
        {...(open && { [ESCAPE_LAYER]: "" })}
        className={`${open ? "flex" : "hidden"} absolute inset-y-0 start-0 z-20 w-64 max-w-[85%] flex-col gap-3 bg-float kiln-glass-rail p-3 shadow-floating @3xl/shell:static @3xl/shell:z-auto @3xl/shell:flex @3xl/shell:w-60 @3xl/shell:max-w-none @3xl/shell:m-2 @3xl/shell:rounded-nested @3xl/shell:bg-panel @3xl/shell:shadow-resting`}
      >
        <div className="flex h-8 shrink-0 items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2 text-body font-semibold">{brand}</div>
          <IconButton ref={closeRef} aria-label={t.closeMenu} variant="ghost" size="sm" className="@3xl/shell:hidden" onClick={() => close(true)}>
            <X strokeWidth={1.5} />
          </IconButton>
        </div>

        {search && (
          <SearchInput size="sm" placeholder={search.placeholder ?? t.search} onSearch={search.onSearch} shortcut={search.shortcut ?? false} labels={t.searchInput} />
        )}

        <nav aria-label={navLabel} className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 pb-1">
          {nav.map((section) => (
            <NavSection
              key={section.id}
              section={section}
              activeId={activeId}
              onNavigate={(item, event) => {
                onNavigate?.(item, event);
                setOpen(false);
              }}
            />
          ))}
        </nav>

        {user && (
          <div className="flex shrink-0 items-center gap-2.5 rounded-control px-1.5 py-1.5">
            <Avatar name={user.name} src={user.src} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-label font-medium leading-5 text-ink">{user.name}</p>
              {user.detail && <p className="truncate text-caption leading-4 text-ink-muted">{user.detail}</p>}
            </div>
            {userAction}
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[inherit] bg-page kiln-glass-panel @3xl/shell:my-2 @3xl/shell:me-2 @3xl/shell:rounded-nested @3xl/shell:shadow-resting">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line-faint px-3 @3xl/shell:px-5">
          <IconButton
            ref={menuRef}
            aria-label={t.openMenu}
            aria-expanded={open}
            aria-controls={sidebarId}
            variant="ghost"
            size="sm"
            className="@3xl/shell:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu strokeWidth={1.5} />
          </IconButton>
          <div className="min-w-0 flex-1">{breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} size="sm" labels={t.breadcrumbs} />}</div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
        <Content className="min-h-0 flex-1 overflow-y-auto p-4 @3xl/shell:p-6">{children}</Content>
      </div>
    </div>
  );
}

function NavSection({
  section,
  activeId,
  onNavigate,
}: {
  section: AppShellNavSection;
  activeId?: string;
  onNavigate: (item: AppShellNavItem, event: MouseEvent<HTMLElement>) => void;
}) {
  const labelId = useId();
  const selection = useSkin("lens", "selection");
  return (
    <div>
      {section.label && (
        <p id={labelId} className="px-2 pb-1 text-caption font-medium leading-5 text-ink-faint">
          {section.label}
        </p>
      )}
      <ul aria-labelledby={section.label ? labelId : undefined} className="flex flex-col gap-0.5">
        {section.items.map((item) => {
          const active = item.id === activeId;
          const skin = active ? selection : null;
          const look = `${itemBase} ${active ? "bg-tint text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"}`;
          const inner = (
            <>
              {skin?.layer}
              {item.icon}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.badge !== undefined && <span className="shrink-0 text-caption tabular-nums text-ink-faint">{item.badge}</span>}
            </>
          );
          return (
            <li key={item.id}>
              {item.href ? (
                <a {...skin?.host} href={item.href} aria-current={active ? "page" : undefined} className={look} onClick={(event) => onNavigate(item, event)}>
                  {inner}
                </a>
              ) : (
                <button {...skin?.host} type="button" aria-current={active ? "page" : undefined} className={look} onClick={(event) => onNavigate(item, event)}>
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
