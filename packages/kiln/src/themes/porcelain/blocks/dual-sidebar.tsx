/*!
 * Kiln · Porcelain · Dual sidebar
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/sidebars/one/sidebar.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Tooltip, Icon button and Dropdown menu with Porcelain tokens; lucide icons in
 * place of Keyline; no sample content: every list comes from props, and a section's add button hands the section to
 * `onSectionAdd` instead of making an "Untitled" row; the "[" shortcut is any key you name; headings take a level;
 * Escape that closes the floating panel is claimed, so a dialog around it stays open; the viewport check comes from
 * core/sidebars-data.ts; reduced motion drops the slide and the width animation.
 */
"use client";

import { useSkin } from "../../../core/skin.js";
import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { MoreHorizontal, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { fillLabel } from "../../../core/controls.js";
import { useGlobalKey } from "../../../core/panelo-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { useViewportBelow } from "../../../core/sidebars-data.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Tooltip } from "../components/overlays/tooltip.js";
import { DropdownMenu, type DropdownMenuEntry } from "../components/overlays/dropdown-menu.js";
import type { HeadingLevel } from "./parts.js";
import { useMergedRefs } from "../../../core/refs.js";

/** An icon on the rail: a space of the app, or an action such as "New". */
export interface DualSidebarRailItem {
  /** Unique key, e.g. "inbox". */
  id: string;
  /** Names the button and its tooltip, e.g. "Inbox". */
  label: string;
  /** A 16 px icon, e.g. <Inbox />. */
  icon: ReactNode;
  /** Shows a small unread dot. */
  dot?: boolean;
  /** An action, not a space: drawn on a round chip and reported to `onRailAction`. */
  action?: boolean;
}

/** A page in the panel, or in the "More" menu. */
export interface DualSidebarNavItem {
  /** Unique key, e.g. "everything". */
  id: string;
  /** e.g. "Everything". */
  label: string;
  /** A 16 px icon, e.g. <Inbox />. */
  icon: ReactNode;
  /** A count after the label, e.g. 12. */
  count?: number;
}

/** An entry in a section. */
export interface DualSidebarEntry {
  /** Unique key, e.g. "col-research". */
  id: string;
  /** e.g. "Research notes". */
  label: string;
  /** A 16 px icon. Without one, `emoji` or a dot. */
  icon?: ReactNode;
  /** A single emoji in place of an icon, e.g. "📚". */
  emoji?: string;
  /** A count after the label, e.g. 4. */
  count?: number;
}

/** A titled list of entries under the pages. */
export interface DualSidebarSection {
  /** Unique key, e.g. "collections". */
  id: string;
  /** The section's heading, e.g. "Collections". */
  label: string;
  /** Its entries. */
  items: DualSidebarEntry[];
  /** Names the add button (default "Add to <label>"). */
  addLabel?: string;
}

export type DualSidebarPanel = "open" | "hidden";

/** Every word Dual sidebar writes itself, for translation. */
export interface DualSidebarLabels {
  /** Names the whole sidebar, from `title`: "{title} navigation". */
  navigation: string;
  /** The header's button and tooltip that put the panel away: "Hide panel". */
  hidePanel: string;
  /** The rail's button and tooltip that bring it back: "Show panel". */
  showPanel: string;
  /** Names the panel's edge: "Resize panel". */
  resizePanel: string;
  /** The "More" row's name while one of its pages is chosen: "{more}, {page} selected". */
  moreSelected: string;
  /** A section's add button without `addLabel`: "Add to {section}". */
  addTo: string;
  /** A rail icon's name with its dot: "{label}, unread". */
  unread: string;
}

const DEFAULT_LABELS: DualSidebarLabels = {
  navigation: "{title} navigation",
  hidePanel: "Hide panel",
  showPanel: "Show panel",
  resizePanel: "Resize panel",
  moreSelected: "{more}, {page} selected",
  addTo: "Add to {section}",
  unread: "{label}, unread",
};

export interface DualSidebarProps extends Omit<ComponentProps<"aside">, "title"> {
  /** The panel's heading, e.g. "Resources" (default "Resources"). It also names the navigation. */
  title?: string;
  /** Controls in the panel header, before the hide button, e.g. a search icon button. */
  action?: ReactNode;
  /** Heading level for the title; section headings are one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** Rail icons in groups, with a gap between groups. Without a rail, the panel always shows. */
  rail?: DualSidebarRailItem[][];
  /** Rail icons pinned to the bottom, above the account. */
  railFooter?: DualSidebarRailItem[];
  /** Names the rail's navigation (default "Spaces"). */
  railLabel?: string;
  /** Called with the id of a rail item marked `action`, e.g. "new". */
  onRailAction?: (id: string) => void;
  /** Your mark at the top of the rail, e.g. <BrandMark />. While the panel is hidden, a "Show panel" button takes its place. */
  brand?: ReactNode;
  /** The account control at the foot of the rail, e.g. an Avatar in a menu. */
  account?: ReactNode;
  /** The panel's main pages. */
  nav?: DualSidebarNavItem[];
  /** Pages behind "More", in groups split by a line. */
  more?: DualSidebarNavItem[][];
  /** The "More" row's label (default "More"). */
  moreLabel?: string;
  /** Scrolling sections under the pages. */
  sections?: DualSidebarSection[];
  /** Adds a "+" to each section header; called with the section's id, e.g. to create a collection. */
  onSectionAdd?: (sectionId: string) => void;
  /** A pinned row at the foot of the panel, e.g. { id: "import", label: "Import", icon: <Upload /> }. */
  footer?: DualSidebarNavItem;
  /** Called when the footer row is pressed. */
  onFooter?: () => void;
  /** Whether the panel shows, when you control it. */
  panel?: DualSidebarPanel;
  /** Whether it shows at first, uncontrolled (default "open"); a panel that floats over the page starts hidden. */
  defaultPanel?: DualSidebarPanel;
  /** Called when it is shown or hidden. */
  onPanelChange?: (panel: DualSidebarPanel) => void;
  /** Shows the header's hide button (default true with a rail). */
  collapsible?: boolean;
  /** The chosen rail space, when you control it. */
  space?: string;
  /** The space chosen at first, uncontrolled. */
  defaultSpace?: string;
  /** Called with a space's id when it is chosen. */
  onSpaceChange?: (id: string) => void;
  /** The chosen page or entry, when you control it. It gets aria-current="page". */
  active?: string;
  /** The page chosen at first, uncontrolled. */
  defaultActive?: string;
  /** Called with a page or entry's id when it is chosen. */
  onActiveChange?: (id: string) => void;
  /** The panel's width in px, when you control it. */
  width?: number;
  /** Its starting width, uncontrolled; a double-click on the edge goes back to it (default 260). */
  defaultWidth?: number;
  /** Called with the width as the edge is dragged or moved with the arrow keys. */
  onWidthChange?: (width: number) => void;
  /** Lets the panel's edge resize it, by drag or with the arrow keys. */
  resizable?: boolean;
  /** The narrowest it resizes to, in px (default 220). */
  minWidth?: number;
  /** The widest it resizes to, in px (default 400). */
  maxWidth?: number;
  /** auto docks it beside the page and floats it over the page below `overlayBelow`; docked and overlay force one. */
  layout?: "auto" | "docked" | "overlay";
  /** With layout "auto", the width of the containing layout in px below which the panel floats (default 768). */
  overlayBelow?: number;
  /** Row height: 32 px, or 28 px when compact. */
  density?: "default" | "compact";
  /** A key that shows and hides the panel from anywhere outside a text field, e.g. "[". Give it to one sidebar per page. */
  shortcut?: string | false;
  /** Classes for the rail. */
  railClassName?: string;
  /** Classes for the panel. */
  panelClassName?: string;
  /** The words it writes itself, e.g. `{ hidePanel: "Bereich ausblenden", showPanel: "Bereich einblenden" }`. See `DualSidebarLabels`. */
  labels?: Partial<DualSidebarLabels>;
}

const RAIL = 56;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-1 focus-visible:ring-offset-panel";
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * An icon rail for the app's spaces beside a panel for the current one: a title, its pages (with a "More" menu for
 * the rest), scrolling sections of entries and a footer action. The panel hides and comes back from the rail, resizes
 * from its edge, and floats over the page on a narrow screen.
 */
export function DualSidebar({
  title = "Resources",
  action,
  headingLevel = 2,
  rail,
  railFooter = [],
  railLabel = "Spaces",
  onRailAction,
  brand,
  account,
  nav = [],
  more = [],
  moreLabel = "More",
  sections = [],
  onSectionAdd,
  footer,
  onFooter,
  panel: panelProp,
  defaultPanel = "open",
  onPanelChange,
  collapsible,
  space: spaceProp,
  defaultSpace,
  onSpaceChange,
  active: activeProp,
  defaultActive,
  onActiveChange,
  width: widthProp,
  defaultWidth = 260,
  onWidthChange,
  resizable = false,
  minWidth = 220,
  maxWidth = 400,
  layout = "auto",
  overlayBelow = 768,
  density = "default",
  shortcut = false,
  railClassName = "",
  panelClassName = "",
  labels,
  className = "",
  style,
  ref,
  ...rest
}: DualSidebarProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const id = useId();

  const [space, setSpace] = useControllableState<string | undefined>(spaceProp, defaultSpace, (next) => next !== undefined && onSpaceChange?.(next));
  const [active, setActiveState] = useControllableState<string | undefined>(activeProp, defaultActive, (next) => next !== undefined && onActiveChange?.(next));
  const [width, setWidth] = useControllableState(widthProp, defaultWidth, onWidthChange);
  const [dragging, setDragging] = useState(false);
  const root = useRef<HTMLElement>(null);
  const rootRefs = useMergedRefs(root, ref);
  const showButton = useRef<HTMLButtonElement>(null);
  const hideButton = useRef<HTMLButtonElement>(null);

  const hasRail = Boolean(rail);
  const phone = useViewportBelow(hasRail && layout === "auto" ? overlayBelow : false);
  const [room, setRoom] = useState<number>();
  // The sidebar itself shrinks to the icon rail in overlay mode. Measure its parent so opening the drawer
  // neither changes the breakpoint nor caps the drawer at the width of the rail.
  useEffect(() => {
    const parent = root.current?.parentElement;
    if (!parent || !hasRail || layout === "docked") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setRoom(entry.contentRect.width);
    });
    observer.observe(parent);
    return () => observer.disconnect();
  }, [hasRail, layout]);
  const narrow = hasRail && layout === "auto" && (phone || (room !== undefined && room < overlayBelow));
  // A panel that would float over the page starts hidden, so a phone never opens on a covered page.
  const [panel, setPanel] = useControllableState(panelProp, hasRail && (layout === "overlay" || narrow) ? "hidden" : defaultPanel, onPanelChange);
  // Without a rail nothing could bring a hidden panel back, so it always shows.
  const open = !hasRail || panel === "open";
  const overlay = hasRail && (layout === "overlay" || narrow);
  const canHide = hasRail && (collapsible ?? true);
  const w = clamp(width, minWidth, maxWidth);
  const Heading = `h${headingLevel}` as const;
  const SectionHeading = (["h3", "h4", "h5"] as const)[headingLevel - 2]!;

  const show = (refocus = false) => {
    setPanel("open");
    if (refocus) requestAnimationFrame(() => hideButton.current?.focus());
  };
  const hide = (refocus = false) => {
    setPanel("hidden");
    if (refocus) requestAnimationFrame(() => showButton.current?.focus());
  };
  // Floating over the page, a choice also puts the panel away, like a phone menu.
  const choose = (next: string) => {
    setActiveState(next);
    if (overlay) hide();
  };

  // Becoming narrow closes it too; widening again brings back the docked panel as it was.
  const wasNarrow = useRef(narrow);
  const docked = useRef(panelProp ?? defaultPanel);
  useEffect(() => {
    if (narrow && !wasNarrow.current) {
      docked.current = panel;
      if (panel === "open") setPanel("hidden");
    } else if (!narrow && wasNarrow.current && docked.current === "open" && panel !== "open") {
      setPanel("open");
    }
    wasNarrow.current = narrow;
  }, [narrow, panel, setPanel]);

  useGlobalKey(hasRail ? shortcut : false, (event) => {
    event.preventDefault();
    if (open) hide();
    else show();
  });

  // Floating, it closes on Escape and on a press outside it (menus it opened count as inside).
  useEffect(() => {
    if (!overlay || !open) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      hide(true);
    };
    const onPointer = (event: globalThis.PointerEvent) => {
      const target = event.target as Element | null;
      if (root.current && target && !root.current.contains(target) && !target.closest?.("[role=menu]")) hide();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  });

  // The edge: pointer capture keeps a drag going outside the handle; right-to-left flips the direction.
  const startResize = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture?.(event.pointerId);
    const startX = event.clientX;
    const startW = w;
    const dir = getComputedStyle(handle).direction === "rtl" ? -1 : 1;
    setDragging(true);
    const move = (e: globalThis.PointerEvent) => setWidth(clamp(startW + (e.clientX - startX) * dir, minWidth, maxWidth));
    const end = () => {
      setDragging(false);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  };
  const resizeKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const dir = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const step = event.shiftKey ? 48 : 16;
    const next = ({ ArrowRight: w + step * dir, ArrowLeft: w - step * dir, Home: minWidth, End: maxWidth } as Record<string, number>)[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setWidth(clamp(next, minWidth, maxWidth));
  };

  const selection = useSkin("lens", "selection");
  const moreActive = more.flat().find((item) => item.id === active);
  const moreEntries: DropdownMenuEntry[] = more.flatMap((group, i) => [
    ...(i > 0 ? [{ type: "separator" as const, id: `more-${i}` }] : []),
    ...group.map((item) => ({ id: item.id, label: item.label, icon: item.icon, onSelect: () => choose(item.id) })),
  ]);
  const rowHeight = density === "compact" ? "h-7" : "h-8";
  const rowLook = `flex ${rowHeight} w-full min-w-0 items-center gap-2 rounded-control-sm ps-1.5 pe-2 text-start text-body font-medium leading-5 tracking-[-0.006em] text-ink transition-colors ${focusRing}`;
  const railChoose = (item: DualSidebarRailItem) => {
    if (item.action) return onRailAction?.(item.id);
    setSpace(item.id);
    // Choosing a space always shows its panel.
    if (!open) show();
  };

  const body = (
    <>
      <div className="flex h-12 shrink-0 items-center gap-1 ps-4 pe-2 pt-1">
        <Heading id={`${id}-title`} className="min-w-0 flex-1 truncate text-body-lg font-semibold leading-5 tracking-[-0.006em] text-ink">
          {title}
        </Heading>
        {action}
        {canHide && (
          <Tooltip content={t.hidePanel} shortcut={shortcut ? [shortcut] : undefined} side="bottom">
            <IconButton ref={hideButton} aria-label={t.hidePanel} aria-expanded aria-controls={`${id}-panel`} size="xs" variant="ghost" onClick={() => hide(true)}>
              <PanelLeftClose />
            </IconButton>
          </Tooltip>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_bottom,black_calc(100%-40px),transparent)]">
        <div className="flex flex-col px-3 pb-6">
          {(nav.length > 0 || more.length > 0) && (
            <nav aria-labelledby={`${id}-title`}>
              <ul className="flex flex-col">
                {nav.map((item) => (
                  <li key={item.id}>
                    <DualSidebarRow look={rowLook} icon={item.icon} label={item.label} count={item.count} current={active === item.id} onSelect={() => choose(item.id)} />
                  </li>
                ))}
                {more.length > 0 && (
                  <li>
                    <DropdownMenu
                      side={overlay ? "bottom" : "right"}
                      align="start"
                      items={moreEntries}
                      aria-label={moreLabel}
                      trigger={
                        <button
                          type="button"
                          aria-label={moreActive ? fillLabel(t.moreSelected, { more: moreLabel, page: moreActive.label }) : moreLabel}
                          {...(moreActive && selection?.host)}
                          aria-current={moreActive ? "page" : undefined}
                          className={`${rowLook} data-[state=open]:bg-tint ${moreActive ? "bg-tint" : "hover:bg-tint/60"}`}
                        >
                          {moreActive && selection?.layer}
                          <DualSidebarGlyph>{moreActive ? moreActive.icon : <MoreHorizontal />}</DualSidebarGlyph>
                          <span className="truncate">{moreActive ? moreActive.label : moreLabel}</span>
                        </button>
                      }
                    />
                  </li>
                )}
              </ul>
            </nav>
          )}

          {sections.map((section) => {
            const addLabel = section.addLabel ?? fillLabel(t.addTo, { section: section.label });
            return (
              <section key={section.id} aria-labelledby={`${id}-${section.id}`} className="mt-2">
                <div className="flex h-9 items-center justify-between ps-2 pe-1">
                  <SectionHeading id={`${id}-${section.id}`} className="truncate text-caption font-medium leading-4 text-ink-muted">
                    {section.label}
                  </SectionHeading>
                  {onSectionAdd && (
                    <Tooltip content={addLabel} side="bottom">
                      <IconButton aria-label={addLabel} size="xs" variant="ghost" onClick={() => onSectionAdd(section.id)}>
                        <Plus />
                      </IconButton>
                    </Tooltip>
                  )}
                </div>
                <ul className="flex flex-col">
                  {section.items.map((item) => (
                    <li key={item.id} id={`${id}-${item.id}`}>
                      <DualSidebarRow
                        look={rowLook}
                        icon={item.icon ?? (item.emoji ? <span className="text-caption leading-none">{item.emoji}</span> : <span className="size-1.5 rounded-full bg-ink-faint" />)}
                        label={item.label}
                        count={item.count}
                        current={active === item.id}
                        onSelect={() => choose(item.id)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>

      {footer && (
        <div className="shrink-0 px-3 pb-2">
          <button type="button" onClick={onFooter} className={`${rowLook} text-ink-muted hover:bg-tint/60 hover:text-ink`}>
            <DualSidebarGlyph>{footer.icon}</DualSidebarGlyph>
            <span className="truncate">{footer.label}</span>
          </button>
        </div>
      )}

      {resizable && !overlay && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={t.resizePanel}
          aria-valuemin={minWidth}
          aria-valuemax={maxWidth}
          aria-valuenow={Math.round(w)}
          tabIndex={0}
          onPointerDown={startResize}
          onKeyDown={resizeKey}
          onDoubleClick={() => setWidth(defaultWidth)}
          className="group/resize absolute inset-y-0 end-0 z-20 w-2 cursor-col-resize touch-none outline-none"
        >
          <span aria-hidden className={`absolute inset-y-3 end-0 w-0.5 rounded-full transition-colors group-hover/resize:bg-line group-focus-visible/resize:bg-signal ${dragging ? "bg-signal" : "bg-transparent"}`} />
        </div>
      )}
    </>
  );

  const panelSurface = "flex flex-col bg-panel kiln-glass-rail text-ink";
  const railEdge = hasRail ? "rounded-s-panel border-s border-line-soft shadow-[-8px_0_20px_-8px_var(--kiln-shade)]" : "";
  const slide = reduce ? "" : "transition-[translate,opacity] duration-200 ease-out";

  return (
    <aside
      ref={rootRefs}
      {...rest}
      aria-label={fillLabel(t.navigation, { title })}
      style={{ ...style } as CSSProperties}
      className={`relative flex h-full rounded-nested bg-inset text-ink ring-1 ring-line-soft ${overlay ? "" : "overflow-hidden"} ${className}`}
    >
      {rail && (
        <nav aria-label={railLabel} style={{ width: RAIL }} className={`flex shrink-0 flex-col items-center ${railClassName}`}>
          <div className="flex h-12 shrink-0 items-center justify-center pt-1">
            {open || !canHide ? (
              brand
            ) : (
              <Tooltip content={t.showPanel} shortcut={shortcut ? [shortcut] : undefined} side="right">
                <IconButton ref={showButton} aria-label={t.showPanel} aria-expanded={false} aria-controls={`${id}-panel`} size="sm" variant="ghost" onClick={() => show(true)}>
                  <PanelLeftOpen />
                </IconButton>
              </Tooltip>
            )}
          </div>
          <div className="flex flex-col items-center gap-3.5 pt-0.5">
            {rail.map((group, i) => (
              <ul key={i} className="flex flex-col items-center gap-0.5">
                {group.map((item) => (
                  <li key={item.id}>
                    <DualSidebarRailButton item={item} current={!item.action && space === item.id} unread={t.unread} onSelect={() => railChoose(item)} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
          <ul className="mt-auto flex flex-col items-center gap-0.5 pb-1">
            {railFooter.map((item) => (
              <li key={item.id}>
                <DualSidebarRailButton item={item} current={!item.action && space === item.id} unread={t.unread} onSelect={() => railChoose(item)} />
              </li>
            ))}
            {account && <li className="grid size-10 place-items-center">{account}</li>}
          </ul>
        </nav>
      )}

      {!hasRail ? (
        <div id={`${id}-panel`} style={{ width: w }} className={`relative min-w-0 shrink-0 rounded-[inherit] ${panelSurface} ${panelClassName}`}>
          {body}
        </div>
      ) : overlay ? (
        // Floats over the page from the rail's edge; it stays mounted so it can slide, and is inert while closed.
        <div
          id={`${id}-panel`}
          inert={!open}
          style={{ width: room === undefined ? `min(${w}px, calc(100vw - ${RAIL + 8}px))` : Math.min(w, Math.max(0, room - RAIL - 8)), insetInlineStart: RAIL }}
          className={`absolute inset-y-0 z-30 rounded-e-panel border-e border-line-soft shadow-floating ${panelSurface} ${railEdge} ${slide} ${open ? "translate-x-0 opacity-100" : "pointer-events-none -translate-x-3 opacity-0 rtl:translate-x-3"} ${panelClassName}`}
        >
          {body}
        </div>
      ) : (
        // Docked: the wrapper's width runs between 0 and the panel's; the clip lets the panel's shadow fall on the rail.
        <div style={{ width: open ? w : 0 }} className={`relative shrink-0 ${open ? "[clip-path:inset(0_0_0_-24px)] rtl:[clip-path:inset(0_-24px_0_0)]" : "[clip-path:inset(0)]"} ${dragging || reduce ? "" : "transition-[width] duration-200 ease-out"}`}>
          <div id={`${id}-panel`} inert={!open} style={{ width: w }} className={`absolute inset-y-0 start-0 ${panelSurface} ${railEdge} ${panelClassName}`}>
            {body}
          </div>
        </div>
      )}
    </aside>
  );
}

/** The 18 px slot a row's icon or emoji sits in, so labels line up whatever the glyph. */
function DualSidebarGlyph({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden className="grid size-[18px] shrink-0 place-items-center text-ink-muted [&_svg]:size-4 [&_svg]:stroke-[1.75]">
      {children}
    </span>
  );
}

function DualSidebarRow({ look, icon, label, count, current, onSelect }: { look: string; icon: ReactNode; label: string; count?: number; current: boolean; onSelect: () => void }) {
  const selection = useSkin("lens", "selection");
  return (
    <button {...(current && selection?.host)} type="button" aria-current={current ? "page" : undefined} onClick={onSelect} className={`${look} ${current ? "bg-tint" : "hover:bg-tint/60"}`}>
      {current && selection?.layer}
      <DualSidebarGlyph>{icon}</DualSidebarGlyph>
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && <span className="text-caption tabular-nums text-ink-muted">{count}</span>}
    </button>
  );
}

function DualSidebarRailButton({ item, current, unread, onSelect }: { item: DualSidebarRailItem; current: boolean; unread: string; onSelect: () => void }) {
  const selection = useSkin("lens", "selection");
  return (
    <Tooltip content={item.label} side="right">
      <button
        type="button"
        {...(current && selection?.host)}
        aria-label={item.dot ? fillLabel(unread, { label: item.label }) : item.label}
        aria-current={current ? "page" : undefined}
        onClick={onSelect}
        className={`group/rail relative grid size-10 place-items-center rounded-control transition-colors ${current ? "bg-tint text-ink" : `text-ink-muted hover:text-ink ${item.action ? "" : "hover:bg-tint/60"}`} ${focusRing}`}
      >
        {current && selection?.layer}
        {item.action ? (
          <span aria-hidden className="grid size-[22px] place-items-center rounded-full bg-tint text-ink transition-colors group-hover/rail:bg-rail [&_svg]:size-3.5 [&_svg]:stroke-[2.25]">
            {item.icon}
          </span>
        ) : (
          <span aria-hidden className="grid place-items-center [&_svg]:size-4 [&_svg]:stroke-[1.75]">
            {item.icon}
          </span>
        )}
        {item.dot && <span aria-hidden className="absolute start-6 top-2.5 size-1.5 rounded-full bg-signal shadow-[0_0_0_1.5px_var(--kiln-inset)]" />}
      </button>
    </Tooltip>
  );
}
