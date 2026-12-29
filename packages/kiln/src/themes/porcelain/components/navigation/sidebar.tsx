/*!
 * Kiln · Porcelain · Sidebar
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/animated-sidebar.tsx and
 * components/motion/animated-sidebar/ @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens and motion tokens; React 19 refs; Kiln's Icon button, Badge and Tooltip; folding
 * items own their open state (open / defaultOpen / onOpenChange) and wire aria-expanded and aria-controls; the phone
 * sheet is a native modal <dialog> that mounts where useLayerHost says; labels stay in the accessibility tree in the
 * icon rail, which shows tooltips instead; an off-canvas sidebar is inert while hidden; the ⌘B / Ctrl+B shortcut
 * leaves rich text alone and can be turned off; the inset content area is a <div> on request, for a page that already
 * has a <main>.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useIsPresent, type Variants } from "motion/react";
import { ChevronRight, PanelLeft } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useLayerHost } from "../../../../core/layer.js";
import { useModal } from "../../../../core/modal.js";
import { useControllableState } from "../../../../core/state.js";
import { modifierKeyLabel, useViewportBelow } from "../../../../core/sidebars-data.js";
import { IconButton } from "../actions/icon-button.js";
import { Badge } from "../feedback/badge.js";
import { Tooltip } from "../overlays/tooltip.js";

export type SidebarSide = "left" | "right";
export type SidebarVariant = "sidebar" | "floating" | "inset";
export type SidebarCollapsible = "icon" | "offcanvas" | "none";

type MotionClash = "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd";

/* ---------------------------------------------------------------------------------------------- */
/* Context                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

interface SidebarContextValue {
  id: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  mobile: boolean;
  toggle: () => void;
  reduce: boolean;
  shortcut: string | false;
  mobileWidth: string;
  root: RefObject<HTMLDivElement | null>;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

/** What a part inside the panel needs: whether it is folded to the icon rail and which edge it is on. */
interface PanelContextValue {
  collapsed: boolean;
  side: SidebarSide;
}

const PanelContext = createContext<PanelContextValue>({ collapsed: false, side: "left" });

interface MenuContextValue {
  hover: string | null;
  setHover: (key: string | null) => void;
  layoutId: string;
}

const MenuContext = createContext<MenuContextValue | null>(null);

interface ItemContextValue {
  folding: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  subId: string;
}

const ItemContext = createContext<ItemContextValue | null>(null);

/** The sidebar's state, for your own parts: e.g. `const { open, toggle, mobile } = useSidebar()`. Use it inside SidebarProvider. */
export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) throw new Error("useSidebar must be used inside <SidebarProvider>.");
  const { id: _id, root: _root, mobileWidth: _width, ...state } = context;
  return state;
}

function useSidebarContext(part: string) {
  const context = useContext(SidebarContext);
  if (!context) throw new Error(`<${part}> must be used inside <SidebarProvider>.`);
  return context;
}

/* ---------------------------------------------------------------------------------------------- */
/* Provider                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

export interface SidebarProviderProps extends ComponentProps<"div"> {
  /** Whether the sidebar is expanded on a wide screen, when you control it, e.g. from a saved preference. */
  open?: boolean;
  /** Whether it starts expanded, uncontrolled (default true). */
  defaultOpen?: boolean;
  /** Called with the next state when it expands or folds, e.g. to save it in a cookie. */
  onOpenChange?: (open: boolean) => void;
  /** Whether the phone sheet is open, when you control it. */
  openMobile?: boolean;
  /** Whether the phone sheet starts open, uncontrolled (default false). */
  defaultOpenMobile?: boolean;
  /** Called with the next state when the phone sheet opens or closes. */
  onOpenMobileChange?: (open: boolean) => void;
  /** The key that toggles it with ⌘ or Ctrl, outside rich text (default "b"). false turns it off. Give it to one sidebar per page. */
  shortcut?: string | false;
  /** Below this viewport width in px the sidebar becomes a sheet that slides over the page (default 768). false keeps it docked. */
  mobileBelow?: number | false;
  /** Forces the layout: true always uses the sheet, false always docks, e.g. from a container query of your own. Leave it out to go by `mobileBelow`. */
  mobile?: boolean;
  /** The expanded width, any CSS length (default "16rem"). */
  width?: string;
  /** The width of the folded icon rail (default "3.5rem"). */
  railWidth?: string;
  /** The width of the phone sheet, never more than 85% of the screen (default "18rem"). */
  mobileWidth?: string;
  /** The sidebar and the content beside it: `<Sidebar>` then `<SidebarInset>`. Give the provider a height, e.g. `className="h-svh"`. */
  children?: ReactNode;
}

/**
 * Holds the sidebar's state for everything inside it: whether it is expanded, whether the phone sheet is open, the
 * keyboard shortcut and the widths. Lays out `<Sidebar>` and `<SidebarInset>` side by side.
 */
export function SidebarProvider({
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  openMobile: openMobileProp,
  defaultOpenMobile = false,
  onOpenMobileChange,
  shortcut = "b",
  mobileBelow = 768,
  mobile: mobileProp,
  width = "16rem",
  railWidth = "3.5rem",
  mobileWidth = "18rem",
  style,
  className = "",
  children,
  ref,
  ...rest
}: SidebarProviderProps) {
  const id = useId();
  const reduce = useReduceMotion();
  const viewportMobile = useViewportBelow(mobileProp === undefined ? mobileBelow : false);
  const mobile = mobileProp ?? viewportMobile;
  const root = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const [openMobile, setOpenMobile] = useControllableState(openMobileProp, defaultOpenMobile, onOpenMobileChange);
  const toggle = useCallback(() => {
    if (mobile) setOpenMobile(!openMobile);
    else setOpen(!open);
  }, [mobile, open, openMobile, setOpen, setOpenMobile]);

  // Leaving the phone layout closes the sheet, so it does not spring open again on the way back.
  useEffect(() => {
    if (!mobile && openMobile) setOpenMobile(false);
  }, [mobile, openMobile, setOpenMobile]);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.shiftKey || !(event.metaKey || event.ctrlKey)) return;
      if (event.key.toLowerCase() !== shortcut.toLowerCase()) return;
      // ⌘B means bold in rich text; leave it there.
      if (event.target instanceof HTMLElement && event.target.isContentEditable) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut, toggle]);

  // Stable, so React does not detach it on every render: the sheet reads it from a layout effect that runs first.
  const setRoot = useCallback(
    (node: HTMLDivElement | null) => {
      root.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  return (
    <SidebarContext.Provider value={{ id, open, setOpen, openMobile, setOpenMobile, mobile, toggle, reduce, shortcut, mobileWidth, root }}>
      <div
        ref={setRoot}
        {...rest}
        data-state={open ? "expanded" : "collapsed"}
        style={{ "--sidebar-width": width, "--sidebar-width-icon": railWidth, ...style } as CSSProperties}
        className={`group/sidebar-wrapper kiln-glass-canvas flex w-full min-w-0 bg-page text-ink has-[>[data-variant=inset]]:bg-backdrop has-[>[data-variant=inset]]:p-2 ${className}`}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Sidebar                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

export interface SidebarProps extends Omit<ComponentProps<"aside">, MotionClash> {
  /** The edge it sits on (default "left"). */
  side?: SidebarSide;
  /** sidebar: a panel with a hairline edge. floating: a card with a margin. inset: on the backdrop, with the content as the card. */
  variant?: SidebarVariant;
  /** icon: folds to a rail of icons. offcanvas: slides away completely. none: always expanded. */
  collapsible?: SidebarCollapsible;
  /** Names the sidebar landmark and the phone sheet, e.g. "Workspace" (default "Sidebar"). */
  label?: string;
  /** Classes for the inner panel that holds the content. */
  panelClassName?: string;
  /** The parts: `<SidebarHeader>`, `<SidebarContent>` with groups and menus, `<SidebarFooter>`, `<SidebarRail>`. */
  children?: ReactNode;
}

const PANEL: Record<SidebarVariant, string> = {
  sidebar: "inset-y-0 bg-panel group-data-[side=left]/sidebar:left-0 group-data-[side=left]/sidebar:border-r group-data-[side=right]/sidebar:right-0 group-data-[side=right]/sidebar:border-l border-line-soft",
  floating: "inset-y-2 rounded-panel bg-panel shadow-resting group-data-[side=left]/sidebar:left-2 group-data-[side=right]/sidebar:right-2",
  inset: "inset-y-0 rounded-nested bg-panel shadow-resting group-data-[side=left]/sidebar:left-0 group-data-[side=right]/sidebar:right-0",
};

/**
 * The sidebar itself. On a wide screen it sits beside the content and folds to an icon rail (or away); below
 * `mobileBelow` it becomes a sheet that the trigger slides over the page.
 */
export function Sidebar({ side = "left", variant = "sidebar", collapsible = "icon", label = "Sidebar", panelClassName = "", className = "", children, ...rest }: SidebarProps) {
  const panelSkin = useSkin("panel", variant === "floating" ? "rail" : "plain");
  const context = useSidebarContext("Sidebar");
  const { reduce } = context;
  const collapsed = collapsible !== "none" && !context.open;
  const offcanvas = collapsed && collapsible === "offcanvas";
  // The provider owns the perimeter. The inset rail contributes just the inner gutter, even on the right.
  const gutter = variant === "inset" && !offcanvas ? (side === "left" ? "me-2" : "ms-2") : "";
  const width = offcanvas ? "0px" : collapsed ? "var(--sidebar-width-icon)" : "var(--sidebar-width)";

  if (context.mobile) {
    return (
      <SidebarSheet label={label} side={side} className={panelClassName}>
        {children}
      </SidebarSheet>
    );
  }

  return (
    <motion.aside
      {...rest}
      id={`${context.id}-panel`}
      aria-label={label}
      data-state={collapsed ? "collapsed" : "expanded"}
      data-collapsible={collapsible}
      data-variant={variant}
      data-side={side}
      initial={false}
      animate={{ width }}
      transition={reduce ? { duration: 0 } : springs.glide}
      className={`group/sidebar peer relative shrink-0 ${gutter} ${side === "right" ? "order-last" : ""} ${className}`}
    >
      <motion.div
        {...panelSkin?.host}
        initial={false}
        inert={offcanvas}
        animate={{ opacity: offcanvas ? 0 : 1, x: offcanvas ? (side === "left" ? "-100%" : "100%") : "0%" }}
        transition={reduce ? { duration: 0 } : { duration: durations.slow, ease: easings.out }}
        // An off-canvas panel keeps its full width while the column narrows, so it slides out rather than squashing.
        style={{ width: `calc(${collapsible === "offcanvas" ? "var(--sidebar-width)" : "100%"}${variant === "floating" ? " - 1rem" : ""})` }}
        className={`absolute kiln-glass-rail flex flex-col overflow-hidden ${PANEL[variant]} ${panelClassName}`}
      >
        {panelSkin?.layer}
        <PanelContext.Provider value={{ collapsed, side }}>{children}</PanelContext.Provider>
      </motion.div>
    </motion.aside>
  );
}

/** The phone layout: a native modal sheet from the sidebar's edge, over a scrim. */
function SidebarSheet({ label, side, className, children }: { label: string; side: SidebarSide; className: string; children: ReactNode }) {
  const context = useSidebarContext("Sidebar");
  const host = useLayerHost(context.root, context.openMobile);
  return host.root
    ? createPortal(
        <AnimatePresence>
          {context.openMobile && (
            <SheetFrame key="sheet" label={label} side={side} dark={host.dark} className={className}>
              {children}
            </SheetFrame>
          )}
        </AnimatePresence>,
        host.root,
      )
    : null;
}

function SheetFrame({ label, side, dark, className, children }: { label: string; side: SidebarSide; dark: boolean; className: string; children: ReactNode }) {
  const dialogSkin = useSkin("dialog", "panel");
  const context = useSidebarContext("Sidebar");
  const { reduce, setOpenMobile } = context;
  const present = useIsPresent();
  const dialog = useRef<HTMLDialogElement>(null);
  const pressed = useRef(false);
  const close = useCallback(() => setOpenMobile(false), [setOpenMobile]);
  const modal = useModal(dialog, { active: present, onEscape: close });
  const offscreen = side === "left" ? "-100%" : "100%";
  const fadeOut = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  return (
    <dialog
      ref={dialog}
      id={`${context.id}-sheet`}
      aria-label={label}
      aria-modal="true"
      tabIndex={-1}
      data-closing={present ? undefined : ""}
      onKeyDown={modal.onKeyDown}
      className={`fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-ink outline-none backdrop:bg-transparent data-[closing]:pointer-events-none ${dark ? "dark" : ""}`}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-scrim backdrop-blur-xs"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: fadeOut }}
        transition={{ duration: reduce ? durations.instant : durations.base, ease: easings.out }}
      />
      <div
        className="absolute inset-0 overflow-hidden"
        onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
          pressed.current = e.target === e.currentTarget;
        }}
        onClick={(e: MouseEvent<HTMLDivElement>) => {
          if (pressed.current && e.target === e.currentTarget) close();
          pressed.current = false;
        }}
      >
        <motion.div
          {...dialogSkin?.host}
          onUpdate={dialogSkin?.moved && (() => dialog.current && dialogSkin.moved?.(dialog.current))}
          data-side={side}
          initial={reduce ? { opacity: 0 } : { x: offscreen }}
          animate={reduce ? { opacity: 1 } : { x: 0 }}
          exit={reduce ? { opacity: 0, transition: fadeOut } : { x: offscreen, transition: { duration: durations.base, ease: easings.out } }}
          transition={reduce ? { duration: durations.instant } : springs.glide}
          style={{ width: context.mobileWidth }}
          className={`absolute inset-y-0 flex h-full max-w-[85%] flex-col overflow-hidden bg-panel shadow-floating dark:bg-float ${side === "left" ? "left-0 rounded-r-panel-lg" : "right-0 rounded-l-panel-lg"} ${className}`}
        >
          {dialogSkin?.layer}
          <PanelContext.Provider value={{ collapsed: false, side }}>{children}</PanelContext.Provider>
        </motion.div>
      </div>
    </dialog>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Trigger, rail and inset                                                                        */
/* ---------------------------------------------------------------------------------------------- */

export interface SidebarTriggerProps extends Omit<ComponentProps<"button">, MotionClash | "children"> {
  /** Names the button (default "Toggle sidebar"). */
  "aria-label"?: string;
  /** Your own glyph in place of the panel icon. */
  children?: ReactNode;
  /** The hint on hover and focus, with the shortcut keys; null hides it (default "Toggle sidebar"). */
  tooltip?: string | null;
}

/** The button that folds and unfolds the sidebar on a wide screen, and opens the sheet on a phone. Put it in the content's header. */
export function SidebarTrigger({ "aria-label": label = "Toggle sidebar", tooltip = "Toggle sidebar", children, onClick, className = "", ...rest }: SidebarTriggerProps) {
  const context = useSidebarContext("SidebarTrigger");
  const expanded = context.mobile ? context.openMobile : context.open;
  const [mod, setMod] = useState("⌘");
  useEffect(() => setMod(modifierKeyLabel()), []);
  const button = (
    <IconButton
      {...rest}
      aria-label={label}
      aria-expanded={expanded}
      aria-controls={context.mobile ? (context.openMobile ? `${context.id}-sheet` : undefined) : `${context.id}-panel`}
      aria-keyshortcuts={context.shortcut ? `${mod === "⌘" ? "Meta" : "Control"}+${context.shortcut.toUpperCase()}` : undefined}
      data-state={expanded ? "expanded" : "collapsed"}
      size="sm"
      shape="square"
      variant="ghost"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) context.toggle();
      }}
      className={className}
    >
      {children ?? <PanelLeft strokeWidth={1.75} />}
    </IconButton>
  );
  if (tooltip === null) return button;
  return (
    <Tooltip content={tooltip} shortcut={context.shortcut ? [mod, context.shortcut.toUpperCase()] : undefined} side="bottom">
      {button}
    </Tooltip>
  );
}

export interface SidebarRailProps extends Omit<ComponentProps<"button">, "children"> {
  /** Names the strip (default "Toggle sidebar"). */
  "aria-label"?: string;
}

/**
 * A thin strip on the sidebar's inner edge that folds or unfolds it on click, with a hairline on hover. It is for
 * pointers only and skips the Tab order: the trigger and the shortcut cover the keyboard.
 */
export function SidebarRail({ "aria-label": label = "Toggle sidebar", onClick, className = "", ...rest }: SidebarRailProps) {
  const context = useSidebarContext("SidebarRail");
  const panel = useContext(PanelContext);
  if (context.mobile) return null;
  return (
    <button
      {...rest}
      type="button"
      tabIndex={-1}
      aria-label={label}
      data-side={panel.side}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) context.toggle();
      }}
      className={`absolute inset-y-0 z-20 w-3 outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-transparent after:transition-colors hover:after:bg-line ${
        panel.side === "left" ? "right-0 translate-x-1/2 cursor-w-resize" : "left-0 -translate-x-1/2 cursor-e-resize"
      } ${panel.collapsed ? (panel.side === "left" ? "cursor-e-resize" : "cursor-w-resize") : ""} ${className}`}
    />
  );
}

export interface SidebarInsetProps extends ComponentProps<"main"> {
  /** "main" (default) makes it the page's main landmark; "div" for a page that already has one, or a preview inside one. */
  as?: "main" | "div";
}

/** The content beside the sidebar. With the inset variant it becomes a card on the backdrop. */
export function SidebarInset({ as = "main", className = "", ...rest }: SidebarInsetProps) {
  const Tag = as as "div";
  return (
    <Tag
      {...(rest as ComponentProps<"div">)}
      className={`relative kiln-glass-panel flex min-w-0 flex-1 flex-col rounded-[inherit] bg-page peer-data-[variant=inset]:rounded-nested peer-data-[variant=inset]:bg-panel peer-data-[variant=inset]:shadow-resting ${className}`}
    />
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Sections                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

/** The top of the sidebar: a logo, a workspace switcher or a search. It stays put while the content scrolls. */
export function SidebarHeader({ className = "", ...rest }: ComponentProps<"div">) {
  return <div {...rest} className={`flex shrink-0 flex-col gap-2 p-2 group-data-[variant=inset]/sidebar:min-h-14 group-data-[variant=inset]/sidebar:justify-center ${className}`} />;
}

/** The scrolling middle, which holds the groups. */
export function SidebarContent({ className = "", ...rest }: ComponentProps<"div">) {
  return <div {...rest} className={`flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden overscroll-contain px-2 py-1 ${className}`} />;
}

/** The bottom: the signed-in person, a help link or a plan card. It stays put while the content scrolls. */
export function SidebarFooter({ className = "", ...rest }: ComponentProps<"div">) {
  return <div {...rest} className={`flex shrink-0 flex-col gap-2 border-t border-line-soft p-2 ${className}`} />;
}

export interface SidebarGroupProps extends Omit<ComponentProps<"div">, "title"> {
  /** A small heading over the group, e.g. "Projects". It names the group and fades out in the icon rail. */
  label?: ReactNode;
  /** One small control beside the heading, e.g. an icon button that adds a project. Hidden in the icon rail. */
  action?: ReactNode;
}

/** A titled run of menu items. */
export function SidebarGroup({ label, action, className = "", children, ...rest }: SidebarGroupProps) {
  const id = useId();
  const { collapsed } = useContext(PanelContext);
  return (
    <div {...rest} role={label ? "group" : undefined} aria-labelledby={label ? id : undefined} className={`flex w-full min-w-0 flex-col py-1 ${className}`}>
      {(label || action) && (
        <div className="flex h-8 min-w-0 items-center gap-2 ps-2.5 pe-1">
          <span id={id} className={`min-w-0 flex-1 truncate whitespace-nowrap text-caption font-medium leading-4 text-ink-muted transition-opacity duration-150 ${collapsed ? "opacity-0" : ""}`}>
            {label}
          </span>
          {action && !collapsed && <span className="flex shrink-0 items-center">{action}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Menus                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

/** A list of menu items. A soft highlight follows the pointer (and keyboard focus) from row to row. */
export function SidebarMenu({ className = "", onPointerLeave, onBlur, ...rest }: ComponentProps<"ul">) {
  const layoutId = useId();
  const [hover, setHover] = useState<string | null>(null);
  return (
    <MenuContext.Provider value={{ hover, setHover, layoutId }}>
      <ul
        {...rest}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          if (!event.currentTarget.contains(document.activeElement)) setHover(null);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setHover(null);
        }}
        className={`flex w-full min-w-0 list-none flex-col gap-0.5 ${className}`}
      />
    </MenuContext.Provider>
  );
}

export interface SidebarMenuItemProps extends ComponentProps<"li"> {
  /** Makes the item a folding group with a `<SidebarMenuSub>` inside: whether it is open, when you control it. */
  open?: boolean;
  /** Makes the item a folding group that starts open (true) or closed (false), uncontrolled. */
  defaultOpen?: boolean;
  /** Called when its button opens or closes the group. */
  onOpenChange?: (open: boolean) => void;
}

/** One row of a menu: a `<SidebarMenuButton>`, and for a folding group a `<SidebarMenuSub>` after it. */
export function SidebarMenuItem({ open: openProp, defaultOpen, onOpenChange, className = "", ...rest }: SidebarMenuItemProps) {
  const subId = useId();
  const folding = openProp !== undefined || defaultOpen !== undefined || onOpenChange !== undefined;
  const [open, setOpen] = useControllableState(openProp, defaultOpen ?? false, onOpenChange);
  return (
    <ItemContext.Provider value={{ folding, open, setOpen, subId }}>
      <li {...rest} data-state={folding ? (open ? "open" : "closed") : undefined} className={`relative min-w-0 ${className}`} />
    </ItemContext.Provider>
  );
}

type ButtonOrLink = Omit<ComponentProps<"button">, MotionClash | "children">;

export interface SidebarMenuButtonProps extends ButtonOrLink {
  /** The label, e.g. "Inbox". */
  children: ReactNode;
  /** A glyph before the label, e.g. `<Inbox />`. In the icon rail it is all that shows, so give top-level items one. */
  icon?: ReactNode;
  /** A count or short tag after the label, e.g. 3. A number or text shows as a badge. */
  badge?: ReactNode;
  /** Makes it a link, e.g. "/inbox". Without one it is a button. */
  href?: string;
  /** The link's target, e.g. "_blank". */
  target?: string;
  /** The link's rel; "_blank" links get "noreferrer noopener" by default. */
  rel?: string;
  /** The current page: highlighted, with aria-current="page". The highlight glides between items. */
  active?: boolean;
  /** The hint in the icon rail (defaults to the label when it is text). */
  tooltip?: string;
  /** Closes the phone sheet once chosen (default true; a folding group's button never does). */
  closeOnSelect?: boolean;
}

/** A row's button or link. Inside a folding item it opens and closes the group, with a chevron. */
export function SidebarMenuButton({ children, icon, badge, href, target, rel, active = false, tooltip, closeOnSelect = true, disabled, onClick, onPointerEnter, onFocus, className = "", ...rest }: SidebarMenuButtonProps) {
  const context = useSidebarContext("SidebarMenuButton");
  const { collapsed, side } = useContext(PanelContext);
  const menu = useContext(MenuContext);
  const item = useContext(ItemContext);
  const key = useId();
  const { reduce } = context;
  const folding = item?.folding ?? false;
  const hovered = menu?.hover === key;

  const select = (event: MouseEvent<HTMLElement>) => {
    onClick?.(event as MouseEvent<HTMLButtonElement>);
    if (event.defaultPrevented) return;
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (folding && item) {
      // A group cannot open inside the rail, so choosing one from there unfolds the sidebar that will hold it.
      if (collapsed && !context.mobile) {
        context.setOpen(true);
        item.setOpen(true);
      } else item.setOpen(!item.open);
      return;
    }
    if (context.mobile && closeOnSelect) context.setOpenMobile(false);
  };

  const fade = { opacity: collapsed ? 0 : 1, x: collapsed ? (side === "left" ? -4 : 4) : 0 };
  const fadeTransition = reduce ? { duration: 0 } : collapsed ? { duration: durations.instant, ease: easings.out } : { duration: durations.base, delay: 0.08, ease: easings.out };
  const content = (
    <>
      {active && <motion.span aria-hidden layoutId={`${context.id}-active`} transition={reduce ? { duration: 0 } : springs.glide} className="absolute inset-0 -z-10 rounded-control bg-tint" />}
      {hovered && !active && (
        <motion.span
          aria-hidden
          layoutId={menu?.layoutId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reduce ? { duration: 0 } : springs.glide}
          className="absolute inset-0 -z-20 rounded-control bg-tint/60"
        />
      )}
      {icon && (
        <span aria-hidden className="grid size-5 shrink-0 place-items-center [&_svg]:size-[18px] [&_svg]:stroke-[1.75]">
          {icon}
        </span>
      )}
      <motion.span initial={false} animate={fade} transition={fadeTransition} className="min-w-0 flex-1 truncate whitespace-nowrap">
        {children}
      </motion.span>
      {badge !== undefined && badge !== null && badge !== false && (
        <motion.span initial={false} animate={{ opacity: collapsed ? 0 : 1 }} transition={fadeTransition} className="flex shrink-0 items-center">
          {typeof badge === "number" || typeof badge === "string" ? (
            <Badge size="sm" variant="soft" className="tabular-nums">
              {badge}
            </Badge>
          ) : (
            badge
          )}
        </motion.span>
      )}
      {folding && (
        <motion.span
          aria-hidden
          initial={false}
          animate={{ opacity: collapsed ? 0 : 1, rotate: item?.open ? 90 : 0 }}
          transition={reduce ? { duration: 0 } : springs.snap}
          className="grid size-4 shrink-0 place-items-center text-ink-faint rtl:-scale-x-100"
        >
          <ChevronRight size={14} strokeWidth={2} />
        </motion.span>
      )}
    </>
  );

  const look = `relative isolate flex h-9 w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-control px-2.5 text-start text-body font-medium leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal ${
    active ? "text-ink" : "text-ink-muted hover:text-ink"
  } ${disabled ? "pointer-events-none opacity-[0.45]" : ""} ${className}`;
  const shared = {
    "aria-current": active ? ("page" as const) : undefined,
    "aria-expanded": folding ? item?.open : undefined,
    "aria-controls": folding && item?.open && !collapsed ? item.subId : undefined,
    "data-active": active || undefined,
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      onPointerEnter?.(event as PointerEvent<HTMLButtonElement>);
      menu?.setHover(key);
    },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      onFocus?.(event as React.FocusEvent<HTMLButtonElement>);
      menu?.setHover(key);
    },
    onClick: select,
    className: look,
  };
  const element =
    href && !folding ? (
      <motion.a
        {...(rest as Omit<ComponentProps<"a">, MotionClash>)}
        {...shared}
        href={disabled ? undefined : href}
        target={target}
        rel={rel ?? (target === "_blank" ? "noreferrer noopener" : undefined)}
        aria-disabled={disabled || undefined}
        role={disabled ? "link" : undefined}
        whileTap={reduce || disabled ? undefined : { scale: 0.98 }}
      >
        {content}
      </motion.a>
    ) : (
      <motion.button {...rest} {...shared} type="button" disabled={disabled} whileTap={reduce || disabled ? undefined : { scale: 0.98 }}>
        {content}
      </motion.button>
    );
  const hint = tooltip ?? (typeof children === "string" ? children : undefined);
  if (!hint) return element;
  return (
    <Tooltip content={hint} side={side === "left" ? "right" : "left"} disabled={!collapsed || context.mobile} delay={150} className="w-full">
      {element}
    </Tooltip>
  );
}

const SUB: Variants = {
  closed: { opacity: 0, clipPath: "inset(0 0 100% 0 round 10px)", transition: { duration: 0.14, ease: easings.out, staggerChildren: 0.025, staggerDirection: -1 } },
  open: { opacity: 1, clipPath: "inset(0 0 0% 0 round 10px)", transition: { duration: durations.base, ease: easings.out, delayChildren: 0.035, staggerChildren: 0.045 } },
};
const SUB_ITEM: Variants = {
  closed: { opacity: 0, y: -6, filter: "blur(3px)" },
  open: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.18, ease: easings.out } },
};
const SUB_STILL: Variants = { closed: { opacity: 0, transition: { duration: 0 } }, open: { opacity: 1, transition: { duration: 0 } } };

/** The nested list of a folding `<SidebarMenuItem>`. It unrolls with its rows following one by one, and hides in the icon rail. */
export function SidebarMenuSub({ className = "", children, ...rest }: Omit<ComponentProps<"ul">, MotionClash>) {
  const context = useSidebarContext("SidebarMenuSub");
  const { collapsed } = useContext(PanelContext);
  const item = useContext(ItemContext);
  const open = (item?.open ?? true) && !collapsed;
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.ul
          {...rest}
          key="sub"
          id={item?.subId}
          variants={context.reduce ? SUB_STILL : SUB}
          initial="closed"
          animate="open"
          exit="closed"
          className={`relative ms-5 mt-0.5 flex min-w-0 list-none flex-col gap-0.5 border-s border-line-soft ps-2.5 ${className}`}
        >
          {children}
        </motion.ul>
      )}
    </AnimatePresence>
  );
}

/** One row of a `<SidebarMenuSub>`. */
export function SidebarMenuSubItem({ className = "", ...rest }: Omit<ComponentProps<"li">, MotionClash>) {
  const context = useSidebarContext("SidebarMenuSubItem");
  return <motion.li {...rest} variants={context.reduce ? SUB_STILL : SUB_ITEM} className={`relative min-w-0 ${className}`} />;
}

export interface SidebarMenuSubButtonProps extends ButtonOrLink {
  /** The label, e.g. "Billing". */
  children: ReactNode;
  /** A glyph before the label (default a small dot). */
  icon?: ReactNode;
  /** Makes it a link, e.g. "/settings/billing". Without one it is a button. */
  href?: string;
  /** The current page: highlighted, with aria-current="page". */
  active?: boolean;
  /** Closes the phone sheet once chosen (default true). */
  closeOnSelect?: boolean;
}

/** A nested row's button or link. */
export function SidebarMenuSubButton({ children, icon, href, active = false, closeOnSelect = true, disabled, onClick, className = "", ...rest }: SidebarMenuSubButtonProps) {
  const context = useSidebarContext("SidebarMenuSubButton");
  const look = `flex h-8 w-full min-w-0 items-center gap-2 rounded-control-sm px-2.5 text-start text-label leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-signal ${
    active ? "bg-tint font-medium text-ink" : "text-ink-muted hover:bg-tint/60 hover:text-ink"
  } ${disabled ? "pointer-events-none opacity-[0.45]" : ""} ${className}`;
  const select = (event: MouseEvent<HTMLElement>) => {
    onClick?.(event as MouseEvent<HTMLButtonElement>);
    if (event.defaultPrevented || disabled) return;
    if (context.mobile && closeOnSelect) context.setOpenMobile(false);
  };
  const content = (
    <>
      <span aria-hidden className="grid size-4 shrink-0 place-items-center [&_svg]:size-3.5">
        {icon ?? <span className={`size-1 rounded-full ${active ? "bg-ink" : "bg-ink-faint"}`} />}
      </span>
      <span className="min-w-0 flex-1 truncate whitespace-nowrap">{children}</span>
    </>
  );
  return href ? (
    <a {...(rest as ComponentProps<"a">)} href={disabled ? undefined : href} role={disabled ? "link" : undefined} aria-disabled={disabled || undefined} aria-current={active ? "page" : undefined} onClick={select} className={look}>
      {content}
    </a>
  ) : (
    <button {...rest} type="button" disabled={disabled} aria-current={active ? "page" : undefined} onClick={select} className={look}>
      {content}
    </button>
  );
}
