/*!
 * Kiln · Porcelain · Site header
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/site-header/site-header.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities and container queries instead of the CSS module; Kiln's Button and Icon button;
 * value / defaultValue / onValueChange for the current section and an `onNavigate` that can take over routing; no
 * sample brand, links or photo as defaults; Tab walks into an open panel and on to the next item, as if the panel sat
 * right after its trigger (upstream it could only be reached with ↓), and focus leaving the header closes it; Escape
 * reads after the page's own handlers and is claimed only when it closes something; the shared reduced-motion hook
 * and motion tokens, with every exit instant under reduced motion.
 */
"use client";

import { useSkin } from "../../../core/skin.js";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, LayoutGroup, motion, useIsPresent, type Transition, type Variants } from "motion/react";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { ESCAPE_LAYER } from "../../../core/layer.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { useNarrowerThan } from "../../../core/panelo-blocks.js";
import { SiteLink, useScrolledPast } from "../../../core/site-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { useMergedRefs } from "../../../core/refs.js";
import { isRtl, logicalKey } from "../../../core/controls.js";

export type SiteHeaderVariant = "simple" | "centered" | "mega";

export interface SiteHeaderBrand {
  /** The product name, e.g. "Fieldnote". It also names the home link. */
  name: string;
  /** Where the brand links to, e.g. "/". */
  href?: string;
  /** Your logo before the name, e.g. `<Logo className="size-6" />`. */
  mark?: ReactNode;
}

export interface SiteHeaderLink {
  /** e.g. "Integrations". */
  label: string;
  /** One short line under the label, e.g. "Connect the tools you already use". */
  description?: string;
  /** A 16 px glyph beside the label, e.g. `<Plug />`. */
  icon?: ReactNode;
  /** e.g. "/integrations". Without one the link is a button that only calls `onNavigate`. */
  href?: string;
}

export interface SiteHeaderFeature {
  /** e.g. "What's new in 3.2". */
  title: string;
  /** e.g. "Recurring tasks and a faster inbox." */
  description?: string;
  /** e.g. "/changelog". */
  href?: string;
  /** A picture over the title, e.g. `{ src: "/release.jpg", alt: "The new inbox" }`. */
  image?: { src: string; alt: string };
}

export interface SiteHeaderItem {
  /** Stable id, also what `value` matches, e.g. "product". */
  value: string;
  /** e.g. "Product". */
  label: string;
  /** e.g. "/pricing". Used when the item has no `links` (or the variant is not mega). */
  href?: string;
  /** In the mega variant, the item opens a panel with these links. */
  links?: SiteHeaderLink[];
  /** A highlighted card beside the panel's links, e.g. the latest release. */
  feature?: SiteHeaderFeature;
}

export interface SiteHeaderAction {
  /** e.g. "Start free trial". */
  label: string;
  /** e.g. "/signup". Without one it is a button. */
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export interface SiteHeaderDestination {
  /** What was chosen, e.g. "Integrations". */
  label: string;
  href?: string;
  /** The top-level item it belongs to, e.g. "product". Missing for the brand and the actions. */
  section?: string;
}

export interface SiteHeaderProps extends Omit<ComponentProps<"header">, "children" | "onChange"> {
  /** "simple": links beside the brand. "centered": links in a capsule in the middle. "mega": items with `links` open a panel. */
  variant?: SiteHeaderVariant;
  /** Your mark and name at the start, e.g. `{ name: "Fieldnote", href: "/", mark: <Logo /> }`. */
  brand?: SiteHeaderBrand;
  /** The top-level destinations, e.g. Product, Resources, Pricing. */
  items: SiteHeaderItem[];
  /** The value of the item that holds the current page (controlled), e.g. "pricing". */
  value?: string;
  /** The current item when uncontrolled. */
  defaultValue?: string;
  /** Called with an item's value when a destination inside it is chosen. */
  onValueChange?: (value: string) => void;
  /** Called for every destination: items, panel links, the brand and actions with an href. Call `event.preventDefault()` to route in your app. */
  onNavigate?: (destination: SiteHeaderDestination, event: MouseEvent<HTMLElement>) => void;
  /** A quiet action before the primary one, e.g. `{ label: "Sign in", href: "/login" }`. Hidden in the narrow layout's bar. */
  secondaryAction?: SiteHeaderAction | null;
  /** The one primary action at the end, e.g. `{ label: "Start free trial", href: "/signup" }`. */
  primaryAction?: SiteHeaderAction | null;
  /** Sticks to the top of its scroll container (default true). */
  sticky?: boolean;
  /** The element that scrolls, when it is not the window. The header turns solid once it scrolls. */
  scrollContainer?: RefObject<HTMLElement | null>;
  /** Pixels of scroll before the background turns solid (default 8). */
  scrollThreshold?: number;
  /** Names the navigation landmark (default "Main"). */
  navLabel?: string;
  /** Replaces the words the header writes itself, e.g. `{ openMenu: "Menü öffnen" }`. */
  labels?: Partial<SiteHeaderLabels>;
}

/** Narrower than this (the header's own width), the links fold into a menu sheet. */
const COLLAPSE_BELOW = 760;
const HOVER_INTENT = 70;
const LEAVE_GRACE = 180;
const TRAVEL = 32;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const insetRing = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal";

/** The panel's content slides in from the side of the item you moved to; opened from closed, it drops in from the bar. */
const faceVariants: Variants = {
  hidden: (direction: number) => ({ opacity: 0, x: direction * TRAVEL, y: direction ? 0 : -6 }),
  shown: { opacity: 1, x: 0, y: 0, transition: { x: springs.glide, y: springs.glide, opacity: { duration: durations.fast, ease: easings.out } } },
  gone: (direction: number) => ({ opacity: 0, x: direction * -TRAVEL * 0.6, transition: { x: springs.glide, opacity: { duration: durations.instant } } }),
};
const fadeVariants: Variants = { hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: durations.fast } }, gone: { opacity: 0, transition: { duration: 0 } } };

/** A panel face reports its natural height while it is current; a leaving face floats out of flow and turns inert. */
function Face({ direction, reduce, onHeight, children }: { direction: number; reduce: boolean; onHeight: (height: number) => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !present) return;
    onHeight(node.offsetHeight);
    const observer = new ResizeObserver(() => onHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, [present, onHeight]);
  return (
    <motion.div
      ref={ref}
      data-face=""
      data-leaving={present ? undefined : ""}
      inert={!present}
      custom={direction}
      variants={reduce ? fadeVariants : faceVariants}
      initial="hidden"
      animate="shown"
      exit="gone"
      className={`p-3 ${present ? "relative" : "pointer-events-none absolute inset-x-0 top-0"}`}
    >
      {children}
    </motion.div>
  );
}

function Action({ action, kind, onNavigate, className = "" }: { action: SiteHeaderAction; kind: "primary" | "secondary"; onNavigate: (event: MouseEvent<HTMLElement>) => void; className?: string }) {
  const skin = useSkin("button", kind === "primary" ? "primary" : "ghost");
  const onClick = (event: MouseEvent<HTMLElement>) => {
    action.onClick?.(event);
    if (action.href) onNavigate(event);
  };
  if (!action.href)
    return (
      <Button size="sm" variant={kind === "primary" ? "primary" : "ghost"} data-header-action="" onClick={onClick} className={className}>
        {action.label}
      </Button>
    );
  const look =
    kind === "primary"
      ? "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary hover:opacity-90"
      : "text-ink hover:bg-ink/[0.06]";
  return (
    <SiteLink {...skin?.host} href={action.href} data-header-action="" onClick={onClick} className={`inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3 text-label font-medium leading-[18px] transition-[opacity,background-color] motion-safe:active:scale-[0.97] ${focusRing} ${look} ${className}`}>
      {skin?.layer}
      {action.label}
    </SiteLink>
  );
}

/**
 * A website header in three layouts. It sticks to the top and turns solid once the page scrolls, marks the current
 * section with an indicator that glides between links, opens mega menu panels whose content slides in from the side
 * you moved toward, and folds into a menu sheet when its own width is narrow.
 */
/** Every word the header writes itself, for translation. */
export interface SiteHeaderLabels {
  /** Names the menu button while the sheet is closed: "Open menu". */
  openMenu: string;
  /** Names it while the sheet is open: "Close menu". */
  closeMenu: string;
}

const DEFAULT_LABELS: SiteHeaderLabels = { openMenu: "Open menu", closeMenu: "Close menu" };

export function SiteHeader({
  variant = "mega",
  brand,
  items,
  value,
  defaultValue,
  onValueChange,
  onNavigate,
  secondaryAction,
  primaryAction,
  sticky = true,
  scrollContainer,
  scrollThreshold = 8,
  navLabel = "Main",
  labels,
  className = "",
  ref,
  ...rest
}: SiteHeaderProps) {
  const id = useId();
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const [current, setCurrent] = useControllableState<string | null>(value, defaultValue ?? null, (next) => {
    if (next !== null) onValueChange?.(next);
  });
  const scrolled = useScrolledPast(scrollThreshold, scrollContainer);
  const rootRef = useRef<HTMLElement>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const narrow = useNarrowerThan(rootRef, COLLAPSE_BELOW);
  const [hovered, setHovered] = useState<string | null>(null);
  const [open, setOpen] = useState<{ value: string; direction: number } | null>(null);
  const [panel, setPanel] = useState<{ height: number | null; grow: boolean }>({ height: null, grow: true });
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const triggers = useRef(new Map<string, HTMLElement>());
  const panelRef = useRef<HTMLDivElement>(null);
  const panelSkin = useSkin("popover", "panel");
  const marker = useSkin("lens", "selection");
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const focusFirst = useRef(false);
  const mega = variant === "mega";
  const hasPanel = (item: SiteHeaderItem) => mega && !!item.links?.length;
  const openItem = open ? items.find((item) => item.value === open.value) : undefined;
  const panelId = `${id}-panel`;
  const sheetId = `${id}-sheet`;

  const clearTimers = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const openPanel = useCallback(
    (next: string | null) => {
      setOpen((was) => {
        if (!next) return null;
        if (was?.value === next) return was;
        const from = was ? items.findIndex((item) => item.value === was.value) : -1;
        const to = items.findIndex((item) => item.value === next);
        return { value: next, direction: from < 0 ? 0 : Math.sign(to - from) };
      });
      if (!next) setPanel({ height: null, grow: true });
    },
    [items],
  );

  const closePanel = useCallback(
    (restoreFocus = false) => {
      clearTimers();
      const was = open?.value;
      openPanel(null);
      if (restoreFocus && was) triggers.current.get(was)?.focus();
    },
    [open, openPanel, clearTimers],
  );

  const closeMenu = useCallback((restoreFocus = false) => {
    setMenuOpen(false);
    setExpanded(null);
    if (restoreFocus) menuButtonRef.current?.focus();
  }, []);

  const choose = (destination: SiteHeaderDestination, event: MouseEvent<HTMLElement>) => {
    if (destination.section) setCurrent(destination.section);
    onNavigate?.(destination, event);
    closePanel();
    closeMenu();
  };

  // A press outside closes whichever layer is open. Escape closes it too, read on the window after the page's own
  // handlers (a menu open inside a panel closes first); a dialog the header is not in keeps its own Escape.
  useEffect(() => {
    if (!open && !menuOpen) return;
    const onPointer = (event: globalThis.PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      closePanel();
      closeMenu();
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const dialog = event.target instanceof Element ? event.target.closest("dialog[open]") : null;
      if (dialog && !dialog.contains(rootRef.current)) return;
      event.preventDefault();
      const inside = rootRef.current?.contains(document.activeElement) ?? false;
      if (open) closePanel(inside);
      else closeMenu(inside);
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, menuOpen, closePanel, closeMenu]);

  // The sheet belongs to the narrow layout and the panels to the wide one: crossing the width closes the other.
  useEffect(() => {
    if (narrow) setOpen(null);
    else {
      setMenuOpen(false);
      setExpanded(null);
    }
  }, [narrow]);

  // While the sheet is open the page behind it holds still.
  useEffect(() => {
    if (!menuOpen) return;
    const scroller: HTMLElement = scrollContainer?.current ?? document.documentElement;
    const previous = scroller.style.getPropertyValue("overflow");
    scroller.style.setProperty("overflow", "hidden");
    return () => {
      if (previous) scroller.style.setProperty("overflow", previous);
      else scroller.style.removeProperty("overflow");
    };
  }, [menuOpen, scrollContainer]);

  const panelLinks = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>("[data-face]:not([data-leaving]) [data-panel-link]") ?? []);

  useEffect(() => {
    if (!open || !focusFirst.current) return;
    focusFirst.current = false;
    const frame = requestAnimationFrame(() => panelLinks()[0]?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const onTriggerPointerEnter = (event: PointerEvent, item: string) => {
    if (event.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(openTimer.current);
    if (open) openPanel(item);
    else openTimer.current = window.setTimeout(() => openPanel(item), HOVER_INTENT);
  };
  const onRegionPointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    window.clearTimeout(openTimer.current);
    closeTimer.current = window.setTimeout(() => openPanel(null), LEAVE_GRACE);
  };
  const onRegionPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === "mouse") window.clearTimeout(closeTimer.current);
  };
  // Focus that leaves the header (Tab past the last action, a click elsewhere) closes the panel.
  const onRegionBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (open && !event.currentTarget.contains(event.relatedTarget as Node | null)) closePanel();
  };

  const navItems = () => Array.from(navRef.current?.querySelectorAll<HTMLElement>("[data-nav-item]") ?? []);

  // ← and → move between the top-level items; with a panel open, it follows to the item you land on.
  const onNavKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const all = navItems();
    const index = all.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    event.preventDefault();
    const next = (index + (logicalKey(event.key, isRtl(event.currentTarget)) === "ArrowRight" ? 1 : -1) + all.length) % all.length;
    all[next]?.focus();
    if (open) {
      const item = items[next];
      openPanel(item && hasPanel(item) ? item.value : null);
    }
  };

  const onTriggerKeyDown = (event: KeyboardEvent, item: string) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (open?.value === item) panelLinks()[0]?.focus();
      else {
        focusFirst.current = true;
        openPanel(item);
      }
    }
    // The panel sits after the whole bar in the DOM; Tab from its open trigger goes into it, as if it came next.
    if (event.key === "Tab" && !event.shiftKey && open?.value === item) {
      const first = panelLinks()[0];
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const links = panelLinks();
    const index = links.indexOf(document.activeElement as HTMLElement);
    if (index < 0 || !open) return;
    if (event.key === "Tab") {
      // Shift+Tab from the first link returns to the trigger; Tab from the last goes on to the next item.
      const trigger = triggers.current.get(open.value);
      if (event.shiftKey && index === 0) {
        event.preventDefault();
        trigger?.focus();
      } else if (!event.shiftKey && index === links.length - 1) {
        const all = navItems();
        const after = all[all.indexOf(trigger as HTMLElement) + 1] ?? rootRef.current?.querySelector<HTMLElement>("[data-header-action]");
        if (after) {
          event.preventDefault();
          closePanel();
          after.focus();
        }
      }
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? links.length - 1 : event.key === "ArrowDown" ? Math.min(index + 1, links.length - 1) : index - 1;
    if (next < 0) closePanel(true);
    else links[next]?.focus();
  };

  // Growing carries a little life; shrinking settles without overshoot.
  const onHeight = useCallback((height: number) => setPanel((was) => (was.height === height ? was : { height, grow: was.height === null || height > was.height })), []);

  const glide: Transition = reduce ? { duration: 0 } : springs.glide;
  const solid = scrolled || menuOpen || !!open;
  const centered = variant === "centered";

  const brandNode = brand && (
    <SiteLink
      href={brand.href}
      onClick={(event) => {
        onNavigate?.({ label: brand.name, href: brand.href }, event);
        closePanel();
        closeMenu();
      }}
      className={`inline-flex min-w-0 items-center gap-2 rounded-control-sm py-1.5 pe-2 text-body-lg font-semibold leading-6 tracking-[-0.01em] text-ink [&_svg]:shrink-0 ${focusRing}`}
    >
      {brand.mark}
      <span className="truncate">{brand.name}</span>
    </SiteLink>
  );

  const actionNav = (event: MouseEvent<HTMLElement>, action: SiteHeaderAction) => {
    onNavigate?.({ label: action.label, href: action.href }, event);
    closeMenu();
  };

  return (
    <header
      ref={rootRefs}
      {...rest}
      data-variant={variant}
      data-solid={solid || undefined}
      className={`@container z-20 w-full border-b text-ink transition-[background-color,border-color] duration-200 motion-reduce:transition-none ${sticky ? "sticky top-0" : "relative"} ${solid ? "border-line bg-page kiln-glass-bar" : "border-transparent bg-transparent"} ${className}`}
    >
      <div className="relative mx-auto max-w-[1200px] px-6 @max-[759px]:px-4" onPointerLeave={onRegionPointerLeave} onPointerEnter={onRegionPointerEnter} onBlur={onRegionBlur}>
        <div className={`h-16 items-center gap-2 ${centered ? "flex @min-[760px]:grid @min-[760px]:grid-cols-[1fr_auto_1fr]" : "flex"}`}>
          <div className="flex min-w-0">{brandNode}</div>

          <LayoutGroup id={id}>
            <nav ref={navRef} aria-label={navLabel} onKeyDown={onNavKeyDown} onPointerLeave={() => setHovered(null)} className={`min-w-0 @max-[759px]:hidden ${centered ? "" : "ms-4"}`}>
              <ul className={`m-0 flex list-none items-center gap-0.5 p-0 ${centered ? "rounded-full bg-inset p-[3px] shadow-[inset_0_0_0_1px_var(--kiln-line-soft)]" : ""}`}>
                {items.map((item) => {
                  const isCurrent = current === item.value;
                  const withPanel = hasPanel(item);
                  const isOpen = open?.value === item.value;
                  const look = `relative isolate inline-flex items-center gap-1 whitespace-nowrap font-medium transition-colors ${
                    centered ? "h-8 rounded-full px-3.5 text-label leading-5" : "h-9 rounded-control px-3 text-body leading-5"
                  } ${isCurrent || isOpen ? "text-ink" : "text-ink-muted hover:text-ink"} ${focusRing}`;
                  const decorations = (
                    <>
                      {hovered === item.value && !centered && (
                        <motion.span layoutId={`${id}-hover`} transition={glide} aria-hidden className="absolute inset-0 -z-10 rounded-[inherit] bg-ink/[0.05]" />
                      )}
                      {isCurrent && (
                        <motion.span
                          {...(centered && marker?.host)}
                          layoutId={`${id}-current`}
                          transition={glide}
                          aria-hidden
                          className={centered ? "absolute inset-0 -z-10 rounded-full bg-panel shadow-button dark:bg-float" : `absolute bottom-1 start-3 h-0.5 rounded-full bg-signal ${withPanel ? "end-[30px]" : "end-3"}`}
                        >
                          {centered && marker?.layer}
                        </motion.span>
                      )}
                    </>
                  );
                  const pointer = {
                    onPointerEnter: (event: PointerEvent) => {
                      if (event.pointerType === "mouse") setHovered(item.value);
                      if (withPanel) onTriggerPointerEnter(event, item.value);
                      else if (event.pointerType === "mouse" && open) closeTimer.current = window.setTimeout(() => openPanel(null), LEAVE_GRACE);
                    },
                    onFocus: () => setHovered(null),
                  };
                  return (
                    <li key={item.value} className="flex">
                      {withPanel ? (
                        <button
                          {...pointer}
                          ref={(node) => {
                            if (node) triggers.current.set(item.value, node);
                            else triggers.current.delete(item.value);
                          }}
                          type="button"
                          data-nav-item=""
                          aria-expanded={isOpen}
                          aria-controls={isOpen ? panelId : undefined}
                          onClick={() => {
                            clearTimers();
                            openPanel(isOpen ? null : item.value);
                          }}
                          onKeyDown={(event) => onTriggerKeyDown(event, item.value)}
                          className={look}
                        >
                          {decorations}
                          <span className="relative">{item.label}</span>
                          <ChevronDown aria-hidden size={14} strokeWidth={2} className={`relative text-ink-faint transition-transform duration-200 motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`} />
                        </button>
                      ) : (
                        <SiteLink
                          {...pointer}
                          href={item.href}
                          data-nav-item=""
                          aria-current={isCurrent ? "page" : undefined}
                          onClick={(event) => choose({ label: item.label, href: item.href, section: item.value }, event)}
                          className={look}
                        >
                          {decorations}
                          <span className="relative">{item.label}</span>
                        </SiteLink>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          </LayoutGroup>

          <div className={`ms-auto flex items-center gap-2 ${centered ? "@min-[760px]:justify-self-end" : ""}`}>
            {secondaryAction && <Action action={secondaryAction} kind="secondary" onNavigate={(event) => actionNav(event, secondaryAction)} className="@max-[759px]:hidden" />}
            {primaryAction && <Action action={primaryAction} kind="primary" onNavigate={(event) => actionNav(event, primaryAction)} />}
            <IconButton
              ref={menuButtonRef}
              aria-label={menuOpen ? t.closeMenu : t.openMenu}
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? sheetId : undefined}
              onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
              className="@min-[760px]:hidden"
            >
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={menuOpen ? "close" : "open"}
                  className="grid place-items-center"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, rotate: menuOpen ? -45 : 45, scale: 0.8 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, rotate: menuOpen ? 45 : -45, scale: 0.8 }}
                  transition={reduce ? { duration: 0 } : springs.snap}
                >
                  {menuOpen ? <X strokeWidth={1.75} /> : <Menu strokeWidth={1.75} />}
                </motion.span>
              </AnimatePresence>
            </IconButton>
          </div>
        </div>

        {mega && (
          <AnimatePresence>
            {openItem?.links && (
              <motion.div
                key="panel"
                {...panelSkin?.host}
                onAnimationStart={panelSkin?.moved && (() => { if (panelRef.current) panelSkin.moved?.(panelRef.current); })}
                id={panelId}
                ref={panelRef}
                role="region"
                aria-label={openItem.label}
                {...{ [ESCAPE_LAYER]: "" }}
                onKeyDown={onPanelKeyDown}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1, height: panel.height ?? "auto" }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4, scale: 0.99, transition: { duration: durations.base, ease: easings.out } }}
                transition={reduce ? { duration: 0 } : { height: panel.grow ? springs.glide : { ...springs.glide, damping: 40 }, y: springs.glide, scale: springs.glide, opacity: { duration: durations.fast } }}
                className="absolute inset-x-6 top-[calc(100%-4px)] origin-top overflow-hidden rounded-panel bg-float shadow-floating @max-[759px]:hidden"
              >
                {panelSkin?.layer}
                <AnimatePresence initial={false} custom={open?.direction ?? 0}>
                  <Face key={openItem.value} direction={open?.direction ?? 0} reduce={reduce} onHeight={onHeight}>
                    <div className={`grid gap-2 ${openItem.feature ? "grid-cols-[minmax(0,1fr)_minmax(200px,260px)]" : ""}`}>
                      <ul className="m-0 grid list-none grid-cols-2 gap-0.5 p-0">
                        {openItem.links.map((link) => (
                          <li key={link.label}>
                            <SiteLink
                              href={link.href}
                              data-panel-link=""
                              onClick={(event) => choose({ label: link.label, href: link.href, section: openItem.value }, event)}
                              className={`flex size-full items-start gap-3 rounded-nested p-3 text-start transition-colors hover:bg-ink/[0.05] focus-visible:bg-ink/[0.05] ${insetRing}`}
                            >
                              {link.icon && <span className="mt-0.5 flex shrink-0 text-ink-muted [&_svg]:size-4">{link.icon}</span>}
                              <span className="grid min-w-0 gap-0.5">
                                <span className="text-body font-medium leading-5 text-ink">{link.label}</span>
                                {link.description && <span className="text-label leading-5 text-ink-muted">{link.description}</span>}
                              </span>
                            </SiteLink>
                          </li>
                        ))}
                      </ul>
                      {openItem.feature && (
                        <SiteLink
                          href={openItem.feature.href}
                          data-panel-link=""
                          onClick={(event) => choose({ label: openItem.feature!.title, href: openItem.feature!.href, section: openItem.value }, event)}
                          className={`group grid content-start gap-1.5 rounded-nested bg-inset p-2 pb-3 text-start ${insetRing}`}
                        >
                          {openItem.feature.image && (
                            <span className="relative mb-1 block aspect-[16/10] overflow-hidden rounded-control bg-rail">
                              <img src={openItem.feature.image.src} alt={openItem.feature.image.alt} className="size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.03]" />
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 px-1 text-body font-medium leading-5 text-ink">
                            {openItem.feature.title}
                            <ArrowRight aria-hidden size={14} strokeWidth={2} className="text-ink-faint transition-transform duration-150 motion-safe:group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:motion-safe:group-hover:-translate-x-0.5" />
                          </span>
                          {openItem.feature.description && <span className="px-1 text-label leading-5 text-ink-muted">{openItem.feature.description}</span>}
                        </SiteLink>
                      )}
                    </div>
                  </Face>
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="scrim"
              aria-hidden
              onClick={() => closeMenu()}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.base } }}
              transition={{ duration: reduce ? 0 : durations.base }}
              className="absolute inset-x-0 top-full h-dvh bg-scrim/40 @min-[760px]:hidden"
            />
            <motion.div
              key="sheet"
              id={sheetId}
              {...{ [ESCAPE_LAYER]: "" }}
              initial={reduce ? { opacity: 0 } : { height: 0 }}
              animate={reduce ? { opacity: 1 } : { height: "auto" }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, transition: { ...springs.glide, damping: 40 } }}
              transition={reduce ? { duration: 0 } : springs.glide}
              className="absolute inset-x-0 top-full overflow-hidden border-b border-line bg-page kiln-glass-rail @min-[760px]:hidden"
            >
              <nav aria-label={navLabel} className="max-h-[var(--site-header-sheet-max,calc(100dvh-65px))] overflow-y-auto overscroll-contain px-4 pb-5 pt-2">
                <ul className="m-0 list-none p-0">
                  {items.map((item, index) => {
                    const isCurrent = current === item.value;
                    const group = hasPanel(item);
                    const isExpanded = expanded === item.value;
                    const groupId = `${id}-group-${index}`;
                    const row = `flex min-h-13 w-full items-center justify-between gap-3 px-1 text-start text-lead font-medium leading-6 text-ink ${insetRing}`;
                    return (
                      <motion.li
                        key={item.value}
                        initial={reduce ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: durations.base, ease: easings.out, delay: reduce ? 0 : 0.04 + index * 0.035 }}
                        className="border-b border-line-soft"
                      >
                        {group ? (
                          <>
                            <button type="button" aria-expanded={isExpanded} aria-controls={isExpanded ? groupId : undefined} onClick={() => setExpanded(isExpanded ? null : item.value)} className={row}>
                              <span>{item.label}</span>
                              <ChevronDown aria-hidden size={18} strokeWidth={1.75} className={`text-ink-faint transition-transform duration-200 motion-reduce:transition-none ${isExpanded ? "rotate-180" : ""}`} />
                            </button>
                            <AnimatePresence initial={false}>
                              {isExpanded && (
                                <motion.div
                                  key="group"
                                  id={groupId}
                                  initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                                  animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
                                  transition={reduce ? { duration: 0 } : { height: springs.glide, opacity: { duration: durations.fast } }}
                                  className="overflow-hidden"
                                >
                                  <ul className="m-0 grid list-none p-0 pb-3">
                                    {item.links!.map((link) => (
                                      <li key={link.label}>
                                        <SiteLink
                                          href={link.href}
                                          onClick={(event) => choose({ label: link.label, href: link.href, section: item.value }, event)}
                                          className={`flex min-h-11 w-full items-center gap-3 rounded-control px-2 text-start text-body leading-5 text-ink-muted active:bg-ink/[0.05] active:text-ink [&_svg]:size-4 [&_svg]:shrink-0 ${insetRing}`}
                                        >
                                          {link.icon}
                                          <span>{link.label}</span>
                                        </SiteLink>
                                      </li>
                                    ))}
                                  </ul>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </>
                        ) : (
                          <SiteLink
                            href={item.href}
                            aria-current={isCurrent ? "page" : undefined}
                            onClick={(event) => choose({ label: item.label, href: item.href, section: item.value }, event)}
                            className={row}
                          >
                            <span>{item.label}</span>
                            {isCurrent && <span aria-hidden className="size-1.5 rounded-full bg-signal" />}
                          </SiteLink>
                        )}
                      </motion.li>
                    );
                  })}
                </ul>
                {(secondaryAction || primaryAction) && (
                  <motion.div
                    initial={reduce ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: durations.base, ease: easings.out, delay: reduce ? 0 : 0.04 + items.length * 0.035 }}
                    className="mt-5 grid grid-cols-2 gap-2 [&>*]:h-9 [&>*]:w-full"
                  >
                    {secondaryAction && <Action action={secondaryAction} kind="secondary" onNavigate={(event) => actionNav(event, secondaryAction)} className="shadow-[inset_0_0_0_1px_var(--kiln-line)]" />}
                    {primaryAction && <Action action={primaryAction} kind="primary" onNavigate={(event) => actionNav(event, primaryAction)} />}
                  </motion.div>
                )}
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
