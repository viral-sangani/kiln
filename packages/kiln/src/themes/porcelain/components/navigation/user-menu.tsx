/*!
 * Kiln · Porcelain · User menu
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/user-menu/user-menu.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; placed by Floating UI and mounted on the layer host
 * instead of hand placement on the body; Kiln's Avatar (its status dot), Badge, Kbd and Bottom sheet for phones in place
 * of local copies; the status row names the current status beside its dots, so it never rests on colour; a keyboard
 * focus ring on top of the gliding highlight; the sign-out label rolls with Kiln's label roll; motion tokens and the
 * shared reduced-motion hook.
 */
"use client";

import { SkinFrame, useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentProps, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { FloatingPortal } from "@floating-ui/react";
import { ChevronDown, LoaderCircle, LogOut, Monitor, Moon, Sun, SunMoon } from "lucide-react";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";
import { usePickerLayer } from "../../../../core/date-time.js";
import { ariaKeyShortcuts, originOf, towardAnchor } from "../../../../core/menus.js";
import { isRtl, logicalKey } from "../../../../core/controls.js";
import { MicroActionsRoll } from "../../../../core/micro-actions.js";
import { Avatar, type AvatarStatus } from "../data-display/avatar.js";
import { Badge } from "../feedback/badge.js";
import { KbdCombo } from "../data-display/kbd.js";
import { BottomSheet } from "../overlays/bottom-sheet.js";

export type UserMenuStatus = "available" | "busy" | "away";
export type UserMenuTheme = "light" | "dark" | "system";

/** The presence names in English, as `labels.statuses` has them by default. */
const DEFAULT_STATUS_LABELS: Record<UserMenuStatus, string> = { available: "Available", busy: "Busy", away: "Away" };

/** Statuses in menu order, with the Avatar dot each one shows. */
export const USER_MENU_STATUSES: { value: UserMenuStatus; label: string; dot: AvatarStatus }[] = [
  { value: "available", label: DEFAULT_STATUS_LABELS.available, dot: "online" },
  { value: "busy", label: DEFAULT_STATUS_LABELS.busy, dot: "busy" },
  { value: "away", label: DEFAULT_STATUS_LABELS.away, dot: "away" },
];

// Their names come from `labels.themes`.
const THEMES: { value: UserMenuTheme; icon: ReactNode }[] = [
  { value: "light", icon: <Sun /> },
  { value: "dark", icon: <Moon /> },
  { value: "system", icon: <Monitor /> },
];

export interface UserMenuUser {
  /** Full name, e.g. "Maya Chen". */
  name: string;
  /** Shown under the name, e.g. "maya@northwind.app". */
  email: string;
  /** A short plan or role chip beside the name, e.g. "Pro". */
  plan?: string;
  /** Portrait URL; initials show without one. */
  avatar?: string;
}

export interface UserMenuItem {
  /** e.g. "Settings". */
  label: string;
  /** A 16 px icon, e.g. <Settings />. */
  icon?: ReactNode;
  /** Shortcut keys shown on the right, e.g. ["⌘", ","]; bind them yourself. */
  keys?: string[];
  /** Runs as the menu closes, with focus already back on the trigger. */
  onSelect?: () => void;
}

export interface UserMenuProps extends Omit<ComponentProps<"button">, "children" | "onSelect"> {
  /** Who is signed in. */
  user: UserMenuUser;
  /** Controlled presence; passing `status` or `onStatusChange` shows the dot and the status switch. */
  status?: UserMenuStatus;
  /** The starting presence when uncontrolled. */
  defaultStatus?: UserMenuStatus;
  /** Called with the chosen presence. */
  onStatusChange?: (status: UserMenuStatus) => void;
  /** Controlled theme choice. */
  theme?: UserMenuTheme;
  /** The starting theme choice when uncontrolled. */
  defaultTheme?: UserMenuTheme;
  /** Called with the choice; applying it to the page is up to the app. */
  onThemeChange?: (theme: UserMenuTheme) => void;
  /** Shows the inline Light, Dark and System switch. */
  showTheme?: boolean;
  /** Account destinations; keep it to three or four, e.g. Profile, Settings, Billing. */
  items?: UserMenuItem[];
  /** Signs out; when it returns a promise the row shows progress and the menu closes once it settles. */
  onSignOut?: () => void | Promise<unknown>;
  /** Shortcut keys for sign out, e.g. ["⇧", "⌘", "Q"]. */
  signOutKeys?: string[];
  /** The panel edge that lines up with the trigger. */
  align?: "start" | "center" | "end";
  /** Shows the name and a chevron beside the photo from 640 px up. */
  showName?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Below 640 px the menu rises as a Bottom sheet with larger rows. */
  sheetOnPhones?: boolean;
  /** The words it writes itself, e.g. { signOut: "Se déconnecter" }. Pass `statuses` or `themes` whole. */
  labels?: Partial<UserMenuLabels>;
}

/** The words User menu writes itself. */
export interface UserMenuLabels {
  /** Names the status switch. */
  status: string;
  /** Names the theme switch. */
  theme: string;
  /** The presence names, e.g. { available: "Available", busy: "Busy", away: "Away" }. */
  statuses: Record<UserMenuStatus, string>;
  /** The theme names, e.g. { light: "Light", dark: "Dark", system: "System" }. */
  themes: Record<UserMenuTheme, string>;
  /** The sign out row. */
  signOut: string;
  /** The sign out row while it waits. */
  signingOut: string;
  /** Names the trigger, e.g. (name, status) => `Account menu, ${name}, ${status}`; status is there when the dot shows. */
  account: (name: string, status?: string) => string;
}

const LABELS: UserMenuLabels = {
  status: "Status",
  theme: "Theme",
  statuses: DEFAULT_STATUS_LABELS,
  themes: { light: "Light", dark: "Dark", system: "System" },
  signOut: "Sign out",
  signingOut: "Signing out",
  account: (name, status) => `Account menu, ${name}${status ? `, ${status}` : ""}`,
};

type Reason = "first" | "last" | "pointer" | null;
type Lit = { top: number; height: number; glide: boolean };

const PHONE = "(max-width: 639px)";
const noSubscribe = () => () => {};
const subscribePhone = (notify: () => void) => {
  const mq = window.matchMedia?.(PHONE);
  mq?.addEventListener?.("change", notify);
  return () => mq?.removeEventListener?.("change", notify);
};
const RING = "focus:ring-2 focus:ring-inset focus:ring-signal dark:focus:ring-signal-ink";
const rowMotion: Variants = { closed: { opacity: 0, y: 3 }, open: { opacity: 1, y: 0, transition: { duration: durations.base, ease: easings.out } } };

const stopsOf = (root: HTMLElement | null) => Array.from(root?.querySelectorAll<HTMLElement>("[data-stop]") ?? []);
/** A switch is one stop: focus lands on its chosen segment. */
function focusStop(stop: HTMLElement | undefined) {
  if (!stop) return;
  const target = stop.dataset.stop === "group" ? (stop.querySelector<HTMLElement>('[aria-checked="true"]') ?? stop.querySelector<HTMLElement>("button")) : stop;
  target?.focus({ preventScroll: true });
}

interface SwitchRowProps<T extends string> {
  label: string;
  shown: ReactNode;
  icon: ReactNode;
  value: T;
  options: { value: T; label: string; icon: ReactNode }[];
  onChange: (value: T) => void;
  large: boolean;
  keyboard: boolean;
  reduce: boolean;
}

/** A compact inline switch: one stop in the menu; up and down pass over it, left and right choose within it. */
function SwitchRow<T extends string>({ label, shown, icon, value, options, onChange, large, keyboard, reduce }: SwitchRowProps<T>) {
  const lensSkin = useSkin("lens", "selection");
  const lens = useRef<HTMLSpanElement>(null);
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const seg = large ? 40 : 28;
  return (
    <motion.div variants={reduce ? undefined : rowMotion} data-stop="group" data-label={label} className={`relative flex items-center gap-2.5 ps-2.5 pe-1 ${large ? "h-14" : "h-10"}`}>
      <span aria-hidden className="grid w-4 shrink-0 place-items-center text-ink-muted [&_svg]:size-4">
        {icon}
      </span>
      <span aria-hidden className={`min-w-0 flex-1 truncate leading-5 text-ink ${large ? "text-body-lg" : "text-body"}`}>
        {shown}
      </span>
      <div role="group" aria-label={label} className="relative isolate inline-flex shrink-0 rounded-control-sm bg-tint p-0.5 dark:bg-inset">
        {/* Mirrored in right to left, so the same x moves the highlight toward the inline end either way. */}
        <span aria-hidden className="absolute inset-0.5 -z-10 rtl:-scale-x-100">
          <motion.span
            {...lensSkin?.host}
            ref={lens}
            onAnimationStart={lensSkin?.moved && (() => lens.current && lensSkin.moved?.(lens.current))}
            className="absolute inset-y-0 left-0 rounded-control-xs bg-panel shadow-button dark:bg-float"
            style={{ width: seg }}
            initial={false}
            animate={{ x: index * seg }}
            transition={reduce ? { duration: 0 } : springs.glide}
          >{lensSkin?.layer}</motion.span>
        </span>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="menuitemradio"
            tabIndex={-1}
            aria-checked={option.value === value}
            aria-label={option.label}
            title={option.label}
            onClick={() => onChange(option.value)}
            style={{ width: seg }}
            className={`grid place-items-center rounded-control-xs outline-none transition-colors duration-150 [&_svg]:size-4 ${large ? "h-9" : "h-7"} ${option.value === value ? "text-ink" : "text-ink-muted hover:text-ink"} ${keyboard ? RING : ""}`}
          >
            {option.icon}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

/** Avatar's dot on its own, for the status switch. */
function Dot({ status }: { status: UserMenuStatus }) {
  const tone = status === "busy" ? "bg-critical" : status === "away" ? "bg-caution" : "bg-positive";
  return (
    <span aria-hidden className={`relative block size-2.5 rounded-full ${tone}`}>
      {status === "busy" && <span className="absolute inset-x-[22%] top-1/2 h-[1.5px] -translate-y-1/2 rounded-full bg-white" />}
    </span>
  );
}

/**
 * The account menu behind a person's photo in an app's top bar: an identity header, a short list of destinations with
 * shortcuts, inline Status and Theme switches, and Sign out. One highlight glides between rows under the pointer and
 * the keyboard; letters jump to rows. Status and theme keep it open; everything else closes it and returns focus.
 */
export function UserMenu({
  user,
  status: statusProp,
  defaultStatus = "available",
  onStatusChange,
  theme: themeProp,
  defaultTheme = "system",
  onThemeChange,
  showTheme = true,
  items = [],
  onSignOut,
  signOutKeys,
  align = "end",
  showName = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  sheetOnPhones = true,
  labels: labelsProp,
  className = "",
  ref,
  onClick,
  onKeyDown: onTriggerKeyDownProp,
  ...rest
}: UserMenuProps) {
  const menuSkin = useSkin("menu", "float");
  const uid = useId();
  const menuId = `${uid}-menu`;
  const triggerId = `${uid}-trigger`;
  const reduce = useReduceMotion();
  const phone = useSyncExternalStore(sheetOnPhones ? subscribePhone : noSubscribe, () => (sheetOnPhones ? Boolean(window.matchMedia?.(PHONE).matches) : false), () => false);
  const [open, setOpenState] = useControllableState(openProp, defaultOpen, onOpenChange);
  const [status, setStatus] = useControllableState(statusProp, defaultStatus, onStatusChange);
  const [theme, setTheme] = useControllableState(themeProp, defaultTheme, onThemeChange);
  const [signingOut, setSigningOut] = useState(false);
  const [lit, setLit] = useState<Lit | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const showStatus = statusProp !== undefined || onStatusChange !== undefined;
  const labels = { ...LABELS, ...labelsProp };
  const statusInfo = USER_MENU_STATUSES.find((entry) => entry.value === status) ?? USER_MENU_STATUSES[0]!;
  const statusLabel = labels.statuses[statusInfo.value];
  const trigger = useRef<HTMLButtonElement | null>(null);
  const surface = useRef<HTMLDivElement | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const reason = useRef<Reason>(null);
  const typed = useRef({ text: "", timer: 0 });
  const mounted = useRef(true);
  const pending = useRef(false);
  const placement = align === "start" ? "bottom-start" : align === "center" ? "bottom" : "bottom-end";

  const setOpen = (next: boolean, why: Reason = null) => {
    reason.current = next ? why : null;
    if (next) setSigningOut(pending.current);
    setLit(null);
    setOpenState(next);
  };
  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) trigger.current?.focus({ preventScroll: true });
  };
  const layer = usePickerLayer({ open: open && !phone, onOpenChange: (next) => setOpen(next), trigger, placement });

  useEffect(() => {
    mounted.current = true;
    const memory = typed.current;
    return () => {
      mounted.current = false;
      window.clearTimeout(memory.timer);
    };
  }, []);

  // Focus moves in only when a person opened the menu, so a menu that starts open never steals focus.
  useEffect(() => {
    if (!open) return;
    const why = reason.current;
    reason.current = null;
    if (!why) return;
    setKeyboard(why !== "pointer");
    const frame = requestAnimationFrame(() => {
      const stops = stopsOf(list.current);
      if (why === "first") focusStop(stops[0]);
      else if (why === "last") focusStop(stops.at(-1));
      else if (!phone) surface.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, phone]);

  const signOut = () => {
    if (pending.current) return;
    const result = onSignOut?.();
    if (!result || typeof result.then !== "function") {
      close(true);
      return;
    }
    // An async sign out keeps the menu open with progress on the row, then closes once it settles.
    pending.current = true;
    setSigningOut(true);
    const done = () => {
      pending.current = false;
      if (!mounted.current) return;
      setSigningOut(false);
      close(false);
    };
    result.then(done, done);
  };

  const onListFocus = (event: FocusEvent<HTMLDivElement>) => {
    const stop = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>("[data-stop]") : null;
    if (!stop) {
      setLit(null);
      return;
    }
    setLit((current) => ({ top: stop.offsetTop, height: stop.offsetHeight, glide: current !== null }));
  };
  // Focus follows a mouse or pen, so the keyboard carries on from wherever the pointer left the highlight.
  const onRowPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    setKeyboard(false);
    if (document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
  };
  // The switches are not rows, so the pointer over them releases the highlight instead of dragging it along.
  const onListPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch" || !lit) return;
    const group = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('[data-stop="group"]') : null;
    if (!group || group.contains(document.activeElement)) return;
    setLit(null);
    surface.current?.focus({ preventScroll: true });
  };
  const onListPointerLeave = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch" || phone) return;
    setLit(null);
    surface.current?.focus({ preventScroll: true });
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const stops = stopsOf(list.current);
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const current = active?.closest<HTMLElement>("[data-stop]") ?? null;
    const index = current ? stops.indexOf(current) : -1;
    const step = (to: HTMLElement | undefined) => {
      event.preventDefault();
      setKeyboard(true);
      focusStop(to);
    };
    switch (event.key) {
      case "ArrowDown":
        return step(stops[(index + 1) % stops.length]);
      case "ArrowUp":
        return step(stops[index <= 0 ? stops.length - 1 : index - 1]);
      case "Home":
        return step(stops[0]);
      case "End":
        return step(stops.at(-1));
      case "Escape":
      case "Tab":
        // The sheet is a modal dialog: it closes on Escape itself and keeps Tab inside.
        if (phone) return;
        event.preventDefault();
        return close(true);
      case "ArrowLeft":
      case "ArrowRight": {
        if (current?.dataset.stop !== "group") return;
        event.preventDefault();
        setKeyboard(true);
        const segments = Array.from(current.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));
        const at = Math.max(
          0,
          segments.findIndex((segment) => segment.getAttribute("aria-checked") === "true"),
        );
        const next = segments[(at + (logicalKey(event.key, isRtl(event.currentTarget)) === "ArrowRight" ? 1 : -1) + segments.length) % segments.length];
        next?.focus({ preventScroll: true });
        next?.click();
        return;
      }
    }
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || event.key === " ") return;
    // Typeahead: letters jump to the next row whose label starts with what was typed.
    const memory = typed.current;
    window.clearTimeout(memory.timer);
    memory.text += event.key.toLowerCase();
    memory.timer = window.setTimeout(() => {
      memory.text = "";
    }, 500);
    const ordered = [...stops.slice(index + 1), ...stops.slice(0, index + 1)];
    const search = memory.text.length > 1 && current?.dataset.label?.toLowerCase().startsWith(memory.text) ? [current] : ordered;
    const match = search.find((stop) => stop.dataset.label?.toLowerCase().startsWith(memory.text));
    if (match) step(match);
  };

  const onTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (open) close(false);
    else setOpen(true, event.detail === 0 ? "first" : "pointer");
  };
  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onTriggerKeyDownProp?.(event);
    if (event.defaultPrevented || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    event.preventDefault();
    setOpen(true, event.key === "ArrowDown" ? "first" : "last");
  };

  const large = phone;
  const row = reduce ? undefined : rowMotion;
  const rowClass = `relative flex w-full select-none items-center gap-2.5 rounded-control-sm px-2.5 text-start text-ink outline-none ${large ? "h-12 text-body-lg" : "h-9 text-body"} ${keyboard ? RING : ""}`;
  const separator = <div role="separator" className={`h-px shrink-0 bg-line-soft ${large ? "-mx-1 my-1.5" : "-mx-1.5 my-1"}`} />;

  const header = (
    <motion.div variants={row} className={`flex items-center gap-2.5 ${large ? "px-1 pb-2" : "p-2"}`}>
      <Avatar name={user.name} src={user.avatar} size="sm" status={showStatus ? statusInfo.dot : undefined} aria-label="" />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="min-w-0 truncate text-body font-medium leading-5 text-ink">{user.name}</span>
          {user.plan && (
            <Badge size="sm" variant="outline" className="min-w-0 max-w-[55%] shrink-[100] truncate">
              {user.plan}
            </Badge>
          )}
        </div>
        <span title={user.email} className="truncate text-caption leading-4 text-ink-muted">
          {user.email}
        </span>
      </div>
    </motion.div>
  );

  const body = (
    <div ref={list} className="relative" onFocus={onListFocus} onPointerMove={onListPointerMove} onPointerLeave={onListPointerLeave}>
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 rounded-control-sm bg-ink/[0.06]"
        initial={false}
        animate={lit ? { y: lit.top, height: lit.height, opacity: 1 } : { opacity: 0 }}
        transition={{ default: lit?.glide && !reduce ? springs.snap : { duration: 0 }, opacity: { duration: reduce ? 0 : durations.fast } }}
      />
      {items.length > 0 && (
        <>
          {separator}
          {items.map((item) => (
            <motion.button
              key={item.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              data-stop="item"
              data-label={item.label}
              aria-keyshortcuts={item.keys ? ariaKeyShortcuts(item.keys) : undefined}
              variants={row}
              onPointerMove={onRowPointerMove}
              onClick={() => {
                close(true);
                item.onSelect?.();
              }}
              className={rowClass}
            >
              <span aria-hidden className="grid w-4 shrink-0 place-items-center text-ink-muted [&_svg]:size-4">
                {item.icon}
              </span>
              <span className="min-w-0 flex-1 truncate leading-5">{item.label}</span>
              {item.keys && !large && <KbdCombo aria-hidden keys={item.keys} className="shrink-0" />}
            </motion.button>
          ))}
        </>
      )}
      {(showTheme || showStatus) && (
        <>
          {separator}
          {showStatus && (
            <SwitchRow
              label={labels.status}
              shown={<MicroActionsRoll text={statusLabel} reduce={reduce} />}
              icon={<Dot status={status} />}
              value={status}
              onChange={setStatus}
              options={USER_MENU_STATUSES.map((entry) => ({ value: entry.value, label: labels.statuses[entry.value], icon: <Dot status={entry.value} /> }))}
              large={large}
              keyboard={keyboard}
              reduce={reduce}
            />
          )}
          {showTheme && <SwitchRow label={labels.theme} shown={labels.theme} icon={<SunMoon />} value={theme} onChange={setTheme} options={THEMES.map((entry) => ({ ...entry, label: labels.themes[entry.value] }))} large={large} keyboard={keyboard} reduce={reduce} />}
        </>
      )}
      {separator}
      <motion.button
        type="button"
        role="menuitem"
        tabIndex={-1}
        data-stop="item"
        data-label={labels.signOut}
        aria-busy={signingOut || undefined}
        aria-keyshortcuts={signOutKeys ? ariaKeyShortcuts(signOutKeys) : undefined}
        variants={row}
        onPointerMove={onRowPointerMove}
        onClick={signOut}
        className={rowClass}
      >
        <span aria-hidden className="grid w-4 shrink-0 place-items-center text-ink-muted [&_svg]:size-4">
          {signingOut ? (
            <motion.span className="grid" animate={{ rotate: 360 }} transition={{ duration: reduce ? 2.4 : 0.8, repeat: Infinity, ease: "linear" }}>
              <LoaderCircle />
            </motion.span>
          ) : (
            <LogOut />
          )}
        </span>
        <span className="min-w-0 flex-1 leading-5">
          <MicroActionsRoll text={signingOut ? labels.signingOut : labels.signOut} reduce={reduce} speak />
        </span>
        {signOutKeys && !large && <KbdCombo aria-hidden keys={signOutKeys} className="shrink-0" />}
      </motion.button>
    </div>
  );

  const menuProps = { id: menuId, role: "menu", "aria-labelledby": triggerId, tabIndex: -1, onKeyDown: onMenuKeyDown };
  const from = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94, ...towardAnchor(layer.placement, 4) };

  return (
    <>
      <button
        {...rest}
        ref={(node) => {
          trigger.current = node;
          layer.setAnchor(node);
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        {...layer.getReferenceProps()}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={labels.account(user.name, showStatus ? statusLabel : undefined)}
        data-state={open ? "open" : "closed"}
        onClick={onTriggerClick}
        onKeyDown={onTriggerKeyDown}
        className={`group/trigger inline-flex h-10 shrink-0 items-center gap-2 rounded-full p-1 text-body text-ink outline-none transition-colors duration-150 hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page active:bg-inset data-[state=open]:bg-tint ${showName ? "sm:pe-2.5" : ""} ${className}`}
      >
        <Avatar name={user.name} src={user.avatar} size="sm" status={showStatus ? statusInfo.dot : undefined} aria-label="" />
        {showName && (
          <>
            <span className="hidden max-w-44 truncate font-medium leading-none sm:inline">{user.name}</span>
            <motion.span aria-hidden className="-ms-0.5 hidden text-ink-muted group-hover/trigger:text-ink sm:grid" initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : springs.snap}>
              <ChevronDown className="size-4" strokeWidth={1.75} />
            </motion.span>
          </>
        )}
      </button>

      {phone ? (
        <BottomSheet open={open} onOpenChange={(next) => setOpen(next)} title={user.name} description={user.email} snapPoints={[0.62, 0.92]}>
          <motion.div {...menuProps} className="outline-none" initial="closed" animate="open" variants={reduce ? undefined : { open: { transition: { delayChildren: 0.06, staggerChildren: 0.02 } } }}>
            {body}
          </motion.div>
        </BottomSheet>
      ) : (
        <FloatingPortal root={layer.host.root}>
          <AnimatePresence>
            {open && (
              <div ref={layer.setFloating} style={layer.floatingStyles} {...layer.getFloatingProps()} className={`z-50 flex ${layer.host.dark ? "dark" : ""}`}>
                <SkinFrame skin={menuSkin} className="w-62 max-w-[calc(100vw-24px)] max-h-[inherit] rounded-menu bg-float shadow-floating">
                  <motion.div
                    ref={surface}
                    {...menuProps}
                    variants={{
                      closed: from,
                      open: { opacity: 1, scale: 1, x: 0, y: 0, transition: reduce ? { duration: durations.fast } : { ...springs.snap, opacity: { duration: durations.fast }, delayChildren: 0.03, staggerChildren: 0.016 } },
                      exit: reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.97, transition: { duration: 0.12 } },
                    }}
                    initial="closed"
                    animate="open"
                    exit="exit"
                    style={{ transformOrigin: originOf(layer.placement) }}
                    className={`w-62 max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain rounded-menu p-1.5 text-start text-ink outline-none ${menuSkin ? "" : "bg-float shadow-floating"}`}
                  >
                    {header}
                    {body}
                  </motion.div>
                </SkinFrame>
              </div>
            )}
          </AnimatePresence>
        </FloatingPortal>
      )}
    </>
  );
}
