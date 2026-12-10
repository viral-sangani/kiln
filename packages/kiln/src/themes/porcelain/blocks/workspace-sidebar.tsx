/*!
 * Kiln · Porcelain · Workspace sidebar
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/sidebars/two/sidebar.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Input, Kbd, Badge, Avatar, Brand mark, Icon button and Tooltip with Porcelain
 * tokens; the switcher is a floating-ui menu that mounts where useLayerHost says; sections of links and folding groups
 * as props, with links or buttons, badges and aria-current; inline "add" rows hand the name to the caller; search
 * filters every section, marks the match and opens every branch, with "/" to focus it and Escape to clear it; arrow
 * keys move between rows; it collapses to an icon rail with tooltips; Motion with reduced motion; lucide icons.
 */
"use client";

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  FloatingFocusManager,
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useListNavigation,
  useRole,
  useTypeahead,
} from "@floating-ui/react";
import { Check, ChevronDown, ChevronsUpDown, PanelLeftClose, PanelLeftOpen, Plus, Search } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { claimEscape, useLayerHost } from "../../../core/layer.js";
import { filterTree, treePath, useGlobalKey } from "../../../core/panelo-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Avatar } from "../components/data-display/avatar.js";
import { BrandMark } from "../components/data-display/brand-mark.js";
import { Kbd } from "../components/data-display/kbd.js";
import { Badge } from "../components/feedback/badge.js";
import { Input } from "../components/text-entry/input.js";
import type { HeadingLevel } from "./parts.js";

export interface WorkspaceSidebarWorkspace {
  id: string;
  /** e.g. "Northwind". */
  name: string;
  /** Your logo for it. Without one it shows a letter tile. */
  logo?: ReactNode;
  /** A second line in the switcher, e.g. "Team plan · 12 members". */
  detail?: string;
}

export interface WorkspaceSidebarItem {
  id: string;
  /** e.g. "Pricing page". Search matches it. */
  label: string;
  /** A 16 px glyph before the label, e.g. `<Inbox />`. In the rail it is all that shows, so give top-level items one. */
  icon?: ReactNode;
  /** Makes the item a link. Without one it is a button that only calls `onNavigate`. */
  href?: string;
  /** A count or short tag after the label, e.g. 3. A number or text shows as a badge. */
  badge?: ReactNode;
  /** Items that fold under this one. An item with children is a disclosure, not a destination. */
  children?: WorkspaceSidebarItem[];
}

export interface WorkspaceSidebarSection {
  id: string;
  /** A small heading over the section, e.g. "Spaces". Leave it out for the first section. */
  label?: string;
  items: WorkspaceSidebarItem[];
  /** Shows a "+" by the heading and a last row that add an item inline, e.g. "New space". Needs `onItemCreate`. */
  addLabel?: string;
}

export interface WorkspaceSidebarUser {
  name: string;
  /** Second line, e.g. an email. */
  detail?: string;
  src?: string;
}

export interface WorkspaceSidebarProps {
  /** Names the sidebar for assistive tech, e.g. "Northwind" (default "Workspace"). It is a visually hidden heading. */
  title?: string;
  /** One control in the header, e.g. a "New page" icon button. */
  action?: ReactNode;
  /** Heading level for the hidden title; section headings are one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** The workspaces the person belongs to. The switcher lists them. */
  workspaces: WorkspaceSidebarWorkspace[];
  /** The current workspace, when you control it. */
  workspaceId?: string;
  /** The workspace to start in (default the first). */
  defaultWorkspaceId?: string;
  /** Called when someone switches workspace. */
  onWorkspaceChange?: (id: string) => void;
  /** Adds "Create workspace" to the switcher. */
  onWorkspaceCreate?: () => void;
  /** The navigation, in sections. */
  sections: WorkspaceSidebarSection[];
  /** The current item's id, when you control it. It is highlighted and gets aria-current="page", and its groups open. */
  activeId?: string;
  /** The item to start on. */
  defaultActiveId?: string;
  /** Called on every item click. Call `event.preventDefault()` to route in your app instead of following the href. */
  onNavigate?: (item: WorkspaceSidebarItem, event: MouseEvent<HTMLElement>) => void;
  /** Called with a new item's name from an "add" row, e.g. to create a space. Add it to `sections` to show it. */
  onItemCreate?: (sectionId: string, label: string) => void;
  /** The search text, when you control it. */
  query?: string;
  /** The search text to start with. */
  defaultQuery?: string;
  /** Called as the search text changes. */
  onQueryChange?: (query: string) => void;
  /** The key that focuses search from anywhere outside a text field (default "/"). false turns it off. Give it to one sidebar per page. */
  searchShortcut?: string | false;
  /** Whether it is folded to an icon rail, when you control it. */
  collapsed?: boolean;
  /** Start folded to the icon rail. */
  defaultCollapsed?: boolean;
  /** Called when it folds or unfolds. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The signed-in person, at the foot. */
  user?: WorkspaceSidebarUser;
  /** Next to the person, e.g. a settings button. */
  userAction?: ReactNode;
  /** Pinned above the person, e.g. an upgrade card. Hidden in the rail. */
  footer?: ReactNode;
  className?: string;
}

const WIDE = 272;
const RAIL = 64;
const INDENT = 16;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const rowLook = `group/row flex h-8 w-full min-w-0 items-center gap-2.5 rounded-control-sm pr-2 text-left text-label font-medium leading-5 transition-colors duration-150 [&_svg]:size-4 [&_svg]:shrink-0 ${focusRing}`;

export function WorkspaceSidebar({
  title = "Workspace",
  action,
  headingLevel = 2,
  workspaces,
  workspaceId,
  defaultWorkspaceId,
  onWorkspaceChange,
  onWorkspaceCreate,
  sections,
  activeId: activeProp,
  defaultActiveId,
  onNavigate,
  onItemCreate,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  searchShortcut = "/",
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  user,
  userAction,
  footer,
  className = "",
}: WorkspaceSidebarProps) {
  const Heading = `h${headingLevel}` as const;
  const SectionHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const reduce = useReduceMotion();
  const [workspace, setWorkspace] = useControllableState(workspaceId, defaultWorkspaceId ?? workspaces[0]?.id ?? "", onWorkspaceChange);
  const [active, setActive] = useControllableState<string | undefined>(activeProp, defaultActiveId, undefined);
  const [query, setQuery] = useControllableState(queryProp, defaultQuery, onQueryChange);
  const [collapsed, setCollapsed] = useControllableState(collapsedProp, defaultCollapsed, onCollapsedChange);
  // Groups someone has folded shut. Everything starts open.
  const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set());
  const [adding, setAdding] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const focusSearchNext = useRef(false);

  const current = workspaces.find((w) => w.id === workspace) ?? workspaces[0];
  const searching = query.trim().length > 0;
  const shown = sections.map((section) => ({ ...section, items: filterTree(section.items, query) })).filter((s) => !searching || s.items.length > 0);
  // The current item's groups stay open, so it is never hidden in a fold.
  const activePath = active ? sections.map((s) => treePath(s.items, active)).find(Boolean) ?? [] : [];

  const openSearch = () => {
    if (collapsed) {
      focusSearchNext.current = true;
      setCollapsed(false);
    } else searchRef.current?.focus();
  };
  useGlobalKey(searchShortcut, (event) => {
    event.preventDefault();
    openSearch();
  });
  // Unfolding from the rail to search: focus the field once it exists.
  useEffect(() => {
    if (!collapsed && focusSearchNext.current) {
      focusSearchNext.current = false;
      searchRef.current?.focus();
    }
  }, [collapsed]);

  const toggleGroup = (itemId: string) =>
    setFolded((was) => {
      const next = new Set(was);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });

  const navigate = (item: WorkspaceSidebarItem, event: MouseEvent<HTMLElement>) => {
    onNavigate?.(item, event);
    setActive(item.id);
  };

  // Arrow keys move between the visible rows (links, buttons and group toggles); Home and End jump to the ends.
  // Right opens a shut group and Left shuts an open one, as in a tree; Tab still walks every row.
  const onNavKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const rows = Array.from(navRef.current?.querySelectorAll<HTMLElement>("[data-sidebar-row]") ?? []).filter((el) => !el.closest("[inert]"));
    const at = rows.indexOf(event.target as HTMLElement);
    if (at < 0) return;
    const row = rows[at];
    const to =
      event.key === "ArrowDown" ? Math.min(rows.length - 1, at + 1) : event.key === "ArrowUp" ? Math.max(0, at - 1) : event.key === "Home" ? 0 : event.key === "End" ? rows.length - 1 : -1;
    if (to >= 0) {
      event.preventDefault();
      rows[to].focus();
      return;
    }
    const group = row.dataset.group;
    if (!group || searching) return;
    const open = row.getAttribute("aria-expanded") === "true";
    if ((event.key === "ArrowRight" && !open) || (event.key === "ArrowLeft" && open)) {
      event.preventDefault();
      toggleGroup(group);
    }
  };

  const width = collapsed ? RAIL : WIDE;

  return (
    <motion.aside
      aria-labelledby={`${id}-title`}
      initial={false}
      animate={{ width }}
      transition={reduce ? { duration: 0 } : springs.glide}
      style={{ width }}
      data-collapsed={collapsed || undefined}
      className={`flex h-full min-h-0 shrink-0 flex-col overflow-hidden rounded-panel bg-panel text-ink shadow-resting ${className}`}
    >
      <Heading id={`${id}-title`} className="sr-only">
        {title}
      </Heading>

      {/* Header: the switcher, the caller's action and the fold button. Stacked in the rail. */}
      <div className={`flex shrink-0 gap-1 px-3 pt-3 ${collapsed ? "flex-col items-center" : "h-14 items-center"}`}>
        {current && (
          <WorkspaceMenu
            workspaces={workspaces}
            current={current}
            collapsed={collapsed}
            onSelect={(next) => setWorkspace(next)}
            onCreate={onWorkspaceCreate}
          />
        )}
        <div className={`flex items-center gap-1 ${collapsed ? "flex-col" : "ml-auto shrink-0"}`}>
          {action}
          <IconButton
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            aria-controls={`${id}-nav`}
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <PanelLeftOpen strokeWidth={1.5} /> : <PanelLeftClose strokeWidth={1.5} />}
          </IconButton>
        </div>
      </div>

      {/* Search: a field when open, an icon in the rail that unfolds the sidebar and focuses it. */}
      <div className={`shrink-0 px-3 pt-2 ${collapsed ? "flex justify-center" : ""}`}>
        {collapsed ? (
          <RailTip label="Search" shortcut={searchShortcut ? [searchShortcut] : undefined}>
            <IconButton aria-label="Search" aria-keyshortcuts={searchShortcut || undefined} variant="ghost" size="sm" onClick={openSearch}>
              <Search strokeWidth={1.5} />
            </IconButton>
          </RailTip>
        ) : (
          <Input
            ref={searchRef}
            type="search"
            size="sm"
            variant="filled"
            aria-label="Search the sidebar"
            aria-keyshortcuts={searchShortcut || undefined}
            aria-controls={`${id}-nav`}
            placeholder="Search"
            autoComplete="off"
            leadingIcon={<Search strokeWidth={1.5} />}
            trailing={searchShortcut && !query ? <Kbd>{searchShortcut}</Kbd> : undefined}
            value={query}
            onValueChange={setQuery}
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              if (query) {
                event.preventDefault();
                setQuery("");
              } else event.currentTarget.blur();
            }}
            className="[&_input::-webkit-search-cancel-button]:hidden"
          />
        )}
      </div>

      <nav ref={navRef} id={`${id}-nav`} aria-label={title} onKeyDown={onNavKeyDown} className={`flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 pb-3 pt-3 [scrollbar-width:thin] ${collapsed ? "items-center" : ""}`}>
        {shown.map((section) => {
          const labelId = `${id}-${section.id}-label`;
          const canAdd = Boolean(section.addLabel && onItemCreate) && !searching && !collapsed;
          return (
            <div key={section.id} className={collapsed ? "flex flex-col items-center" : ""}>
              {section.label && (
                <div className={collapsed ? "sr-only" : "flex h-7 items-center justify-between gap-2 pb-1 pl-2"}>
                  <SectionHeading id={labelId} className="truncate text-caption font-medium leading-4 text-ink-muted">
                    {section.label}
                  </SectionHeading>
                  {canAdd && (
                    <IconButton aria-label={section.addLabel!} variant="ghost" size="xs" onClick={() => setAdding(section.id)} className="-my-1">
                      <Plus strokeWidth={1.5} />
                    </IconButton>
                  )}
                </div>
              )}
              <Tree
                items={section.items}
                labelledBy={section.label ? labelId : undefined}
                depth={0}
                idBase={`${id}-${section.id}`}
                active={active}
                activePath={activePath}
                folded={folded}
                searching={searching}
                query={query}
                collapsed={collapsed}
                reduce={reduce}
                onNavigate={navigate}
                onToggle={toggleGroup}
                onUnfold={(itemId) => {
                  // A group picked in the rail: unfold the sidebar with that group open.
                  setFolded((was) => {
                    const next = new Set(was);
                    next.delete(itemId);
                    return next;
                  });
                  setCollapsed(false);
                }}
              />
              {canAdd &&
                (adding === section.id ? (
                  <NewItemRow
                    label={section.addLabel!}
                    onCreate={(name) => {
                      onItemCreate?.(section.id, name);
                      setAdding(null);
                    }}
                    onCancel={() => setAdding(null)}
                  />
                ) : (
                  <button type="button" data-sidebar-row="" onClick={() => setAdding(section.id)} className={`${rowLook} mt-0.5 pl-2 text-ink-muted hover:bg-tint hover:text-ink`}>
                    <Plus aria-hidden strokeWidth={1.5} />
                    {section.addLabel}
                  </button>
                ))}
            </div>
          );
        })}
        <p role="status" className={searching && shown.length === 0 && !collapsed ? "px-2 text-label leading-5 text-ink-muted" : "sr-only"}>
          {searching && shown.length === 0 ? `Nothing matches “${query.trim()}”` : ""}
        </p>
      </nav>

      {footer && !collapsed && <div className="shrink-0 px-3 pb-3">{footer}</div>}

      {user && (
        <div className={`flex shrink-0 items-center gap-2.5 border-t border-line-faint px-3 py-3 ${collapsed ? "flex-col" : ""}`}>
          <Avatar name={user.name} src={user.src} size="sm" />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-label font-medium leading-5 text-ink">{user.name}</p>
              {user.detail && <p className="truncate text-caption leading-4 text-ink-muted">{user.detail}</p>}
            </div>
          )}
          {userAction}
        </div>
      )}
    </motion.aside>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* The tree                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

interface TreeProps {
  items: WorkspaceSidebarItem[];
  labelledBy?: string;
  depth: number;
  idBase: string;
  active?: string;
  activePath: string[];
  folded: ReadonlySet<string>;
  searching: boolean;
  query: string;
  collapsed: boolean;
  reduce: boolean;
  onNavigate: (item: WorkspaceSidebarItem, event: MouseEvent<HTMLElement>) => void;
  onToggle: (id: string) => void;
  onUnfold: (id: string) => void;
}

function Tree({ items, labelledBy, depth, idBase, active, activePath, folded, searching, query, collapsed, reduce, onNavigate, onToggle, onUnfold }: TreeProps) {
  return (
    <ul aria-labelledby={labelledBy} className={`flex flex-col gap-0.5 ${collapsed ? "items-center" : ""}`}>
      {items.map((item) => {
        const kids = item.children;
        const isActive = !kids && item.id === active;
        const groupId = `${idBase}-${item.id}-group`;

        // The rail: top-level icons only, named by a tooltip and aria-label. A group unfolds the sidebar.
        if (collapsed) {
          const holdsActive = Boolean(kids && activePath.includes(item.id));
          const look = `relative grid size-9 place-items-center rounded-control-sm transition-colors [&_svg]:size-4 ${focusRing} ${
            isActive || holdsActive ? "bg-tint text-ink" : "text-ink-muted hover:bg-tint hover:text-ink"
          }`;
          const glyph = item.icon ?? <BrandMark name={item.label} size={16} />;
          const dot = item.badge !== undefined && item.badge !== null && item.badge !== 0 && (
            <span aria-hidden className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-signal ring-2 ring-panel" />
          );
          const name = `${item.label}${typeof item.badge === "number" || typeof item.badge === "string" ? `, ${item.badge}` : ""}`;
          return (
            <li key={item.id}>
              <RailTip label={item.label}>
                {kids ? (
                  <button type="button" data-sidebar-row="" aria-label={`${item.label}, open group`} aria-current={holdsActive ? "true" : undefined} onClick={() => onUnfold(item.id)} className={look}>
                    {glyph}
                  </button>
                ) : item.href ? (
                  <a href={item.href} data-sidebar-row="" aria-label={name} aria-current={isActive ? "page" : undefined} onClick={(e) => onNavigate(item, e)} className={look}>
                    {glyph}
                    {dot}
                  </a>
                ) : (
                  <button type="button" data-sidebar-row="" aria-label={name} aria-current={isActive ? "page" : undefined} onClick={(e) => onNavigate(item, e)} className={look}>
                    {glyph}
                    {dot}
                  </button>
                )}
              </RailTip>
            </li>
          );
        }

        const open = Boolean(kids) && (searching || activePath.includes(item.id) || !folded.has(item.id));
        const inner = (
          <>
            {item.icon ? <span className={`flex ${isActive ? "text-ink" : "text-ink-muted group-hover/row:text-ink"}`}>{item.icon}</span> : depth > 0 ? null : <BrandMark name={item.label} size={16} />}
            <span className="min-w-0 flex-1 truncate">
              <Highlight text={item.label} query={query} />
            </span>
            {item.badge !== undefined && item.badge !== null && (
              <span className="flex shrink-0">
                {typeof item.badge === "number" || typeof item.badge === "string" ? (
                  <Badge size="sm" tone={isActive ? "accent" : "neutral"} className="tabular-nums">
                    {item.badge}
                  </Badge>
                ) : (
                  item.badge
                )}
              </span>
            )}
            {kids && (
              <motion.span aria-hidden initial={false} animate={{ rotate: open ? 0 : -90 }} transition={reduce ? { duration: 0 } : springs.snap} className="flex text-ink-faint">
                <ChevronDown strokeWidth={1.5} />
              </motion.span>
            )}
          </>
        );
        const pad = { paddingLeft: 8 + depth * INDENT };
        const look = `${rowLook} ${isActive ? "bg-tint text-ink" : "text-ink-muted hover:bg-tint/70 hover:text-ink"}`;

        return (
          <li key={item.id}>
            {kids ? (
              <button
                type="button"
                data-sidebar-row=""
                data-group={item.id}
                aria-expanded={open}
                aria-controls={open ? groupId : undefined}
                onClick={() => !searching && onToggle(item.id)}
                style={pad}
                className={look}
              >
                {inner}
              </button>
            ) : item.href ? (
              <a href={item.href} data-sidebar-row="" aria-current={isActive ? "page" : undefined} onClick={(e) => onNavigate(item, e)} style={pad} className={look}>
                {inner}
              </a>
            ) : (
              <button type="button" data-sidebar-row="" aria-current={isActive ? "page" : undefined} onClick={(e) => onNavigate(item, e)} style={pad} className={look}>
                {inner}
              </button>
            )}
            {kids && (
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    key="group"
                    id={groupId}
                    initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
                    transition={springs.glide}
                    className="overflow-hidden"
                  >
                    <div className="pt-0.5">
                      <Tree
                        items={kids}
                        depth={depth + 1}
                        idBase={idBase}
                        active={active}
                        activePath={activePath}
                        folded={folded}
                        searching={searching}
                        query={query}
                        collapsed={false}
                        reduce={reduce}
                        onNavigate={onNavigate}
                        onToggle={onToggle}
                        onUnfold={onUnfold}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The label with the search match marked. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-micro bg-signal-wash text-signal-ink">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

/**
 * A rail item's name on hover and focus, to its right. It mounts where useLayerHost says, so the rail's scrolling and
 * the sidebar's rounded clip never cut it off. The item itself carries the same name as its aria-label.
 */
function RailTip({ label, shortcut, children }: { label: string; shortcut?: string[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const reduce = useReduceMotion();
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      setOpen(next);
    },
    placement: "right",
    whileElementsMounted: autoUpdate,
    middleware: [offset(10), flip({ padding: 8 }), shift({ padding: 8 })],
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useHover(context, { delay: { open: 300, close: 0 }, move: false }),
    useFocus(context),
    useDismiss(context),
    useRole(context, { role: "tooltip" }),
  ]);
  const host = useLayerHost(refs.domReference, open);
  return (
    <>
      <span ref={refs.setReference} {...getReferenceProps()} className="inline-flex">
        {children}
      </span>
      {open && host.root && (
        <FloatingPortal root={host.root}>
          <div ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()} className={`pointer-events-none z-50 ${host.dark ? "dark" : ""}`}>
            <motion.span
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: -4, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={reduce ? { duration: 0.1 } : springs.snap}
              className="flex h-7 items-center gap-2 whitespace-nowrap rounded-chip bg-contrast px-2.5 text-caption font-medium leading-4 text-on-contrast shadow-resting"
            >
              {label}
              {shortcut?.map((key) => (
                <Kbd key={key} variant="inverse">
                  {key}
                </Kbd>
              ))}
            </motion.span>
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

/** An inline row for a new item's name: Enter adds it; Escape, or leaving it empty, cancels. */
function NewItemRow({ label, onCreate, onCancel }: { label: string; onCreate: (name: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="mt-0.5 flex h-8 items-center gap-2.5 rounded-control-sm bg-tint pl-2 pr-2">
      <span aria-hidden className="size-4 shrink-0 rounded-mini border border-dashed border-ink-faint" />
      <input
        ref={ref}
        aria-label={label}
        placeholder="Name"
        autoComplete="off"
        onKeyDown={(event) => {
          const name = event.currentTarget.value.trim();
          if (event.key === "Enter" && name) {
            event.preventDefault();
            onCreate(name);
          }
          if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
        }}
        onBlur={(event) => {
          if (!event.currentTarget.value.trim()) onCancel();
        }}
        className="min-w-0 flex-1 bg-transparent text-label leading-5 text-ink outline-none placeholder:text-ink-faint"
      />
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* The workspace switcher                                                                         */
/* ---------------------------------------------------------------------------------------------- */

function WorkspaceMenu({
  workspaces,
  current,
  collapsed,
  onSelect,
  onCreate,
}: {
  workspaces: WorkspaceSidebarWorkspace[];
  current: WorkspaceSidebarWorkspace;
  collapsed: boolean;
  onSelect: (id: string) => void;
  onCreate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const reduce = useReduceMotion();
  const listRef = useRef<(HTMLElement | null)[]>([]);
  const labels = [...workspaces.map((w) => w.name), ...(onCreate ? ["Create workspace"] : [])];
  const labelsRef = useRef<(string | null)[]>(labels);
  labelsRef.current = labels;
  const selectedIndex = workspaces.findIndex((w) => w.id === current.id);

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      setOpen(next);
    },
    placement: collapsed ? "right-start" : "bottom-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
  });
  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    useClick(context),
    useDismiss(context),
    useRole(context, { role: "menu" }),
    useListNavigation(context, { listRef, activeIndex, selectedIndex, onNavigate: setActiveIndex, loop: true }),
    useTypeahead(context, { listRef: labelsRef, activeIndex, selectedIndex, onMatch: open ? setActiveIndex : undefined }),
  ]);
  const host = useLayerHost(refs.domReference, open);

  const choose = (id: string) => {
    onSelect(id);
    setOpen(false);
  };

  const trigger = (
    <button
      ref={refs.setReference}
      type="button"
      aria-label={collapsed ? `Workspace: ${current.name}` : undefined}
      {...getReferenceProps()}
      className={`flex min-w-0 items-center gap-2.5 rounded-control-sm p-1 text-left transition-colors hover:bg-tint ${focusRing} ${collapsed ? "" : "-ml-1 pr-2"}`}
    >
      <BrandMark name={current.name} logo={current.logo} size={16} variant="tile" />
      {!collapsed && (
        <>
          <span className="sr-only">Workspace: </span>
          <span className="truncate text-body font-semibold leading-5 text-ink">{current.name}</span>
          <ChevronsUpDown aria-hidden size={14} strokeWidth={1.5} className="shrink-0 text-ink-faint" />
        </>
      )}
    </button>
  );

  return (
    <>
      {collapsed ? <RailTip label={current.name}>{trigger}</RailTip> : trigger}
      {open && host.root && (
        <FloatingPortal root={host.root}>
          <FloatingFocusManager context={context} modal={false}>
            <div ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()} className={`z-50 w-60 outline-none ${host.dark ? "dark" : ""}`}>
              <motion.div
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={reduce ? { duration: 0.1 } : springs.snap}
                className="rounded-menu bg-float p-1 text-ink shadow-floating"
              >
                <p aria-hidden className="px-2 pb-1 pt-1.5 text-caption font-medium leading-4 text-ink-muted">
                  Workspaces
                </p>
                <div role="group" aria-label="Workspaces">
                  {workspaces.map((w, i) => (
                    <button
                      key={w.id}
                      ref={(node) => {
                        listRef.current[i] = node;
                      }}
                      type="button"
                      tabIndex={activeIndex === i ? 0 : -1}
                      {...getItemProps({ onClick: () => choose(w.id) })}
                      role="menuitemradio"
                      aria-checked={w.id === current.id}
                      className={`flex w-full items-center gap-2.5 rounded-control-sm px-2 py-1.5 text-left outline-none ${activeIndex === i ? "bg-ink/[0.06]" : ""}`}
                    >
                      <BrandMark name={w.name} logo={w.logo} size={14} variant="tile" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-label font-medium leading-5 text-ink">{w.name}</span>
                        {w.detail && <span className="block truncate text-caption leading-4 text-ink-muted">{w.detail}</span>}
                      </span>
                      {w.id === current.id && <Check aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-ink" />}
                    </button>
                  ))}
                </div>
                {onCreate && (
                  <Fragment>
                    <div role="separator" className="mx-1 my-1 h-px bg-line-faint" />
                    <button
                      ref={(node) => {
                        listRef.current[workspaces.length] = node;
                      }}
                      type="button"
                      tabIndex={activeIndex === workspaces.length ? 0 : -1}
                      {...getItemProps({
                        onClick: () => {
                          setOpen(false);
                          onCreate();
                        },
                      })}
                      role="menuitem"
                      className={`flex w-full items-center gap-2.5 rounded-control-sm px-2 py-1.5 text-left text-label font-medium leading-5 text-ink-muted outline-none ${
                        activeIndex === workspaces.length ? "bg-ink/[0.06] text-ink" : ""
                      }`}
                    >
                      <span className="grid size-[25px] place-items-center">
                        <Plus aria-hidden size={16} strokeWidth={1.5} />
                      </span>
                      Create workspace
                    </button>
                  </Fragment>
                )}
              </motion.div>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  );
}
