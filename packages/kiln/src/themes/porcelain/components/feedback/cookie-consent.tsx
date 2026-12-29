/*!
 * Kiln · Porcelain · Cookie consent
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/cookie-consent/cookie-consent.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of a CSS module; Kiln's Button, IconButton and Switch; the choice is a
 * `value` / `defaultValue` / `onValueChange` pair and the imperative handle is gone (`preferencesOpen` opens the panel
 * and `cookieConsentClear` forgets the choice, even for a mounted banner); the bar is a labelled region rather than a
 * dialog, since it never takes focus on its own; each switch is named by its category; the corner rounds on the
 * theme's radius; the motion tokens and the kit's reduced-motion setting. Kept from Arc: one surface that springs
 * between the bar, the preferences panel and a small button that reopens it; optional categories start off; refusing
 * is one press, like accepting; the choice is stored with a version, so a new policy asks again.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useTransform, type Variants } from "motion/react";
import { Cookie, X } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { guidanceStorageGet, guidanceStorageSet, useGuidanceHydrated } from "../../../../core/guidance.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { Button } from "../actions/button.js";
import { IconButton } from "../actions/icon-button.js";
import { Switch } from "../choice/switch.js";

/** One group of cookies a visitor can allow or refuse. */
export interface CookieConsentCategory {
  /** Stable key in the saved value, e.g. "analytics". */
  id: string;
  /** The category's name, e.g. "Analytics". */
  label: string;
  /** What it is for, in a sentence, e.g. "Count visits and see which pages help, only in aggregate." */
  description?: string;
  /** Needed for the site to work: always on, with no switch. */
  required?: boolean;
  /** The switch's position before a choice is saved. Optional categories start off unless this is true. */
  defaultEnabled?: boolean;
}

/** Category id to allowed, e.g. { necessary: true, analytics: false }. */
export type CookieConsentValue = Record<string, boolean>;

/** What changed the value: one of the three buttons, or `cookieConsentClear`. */
export type CookieConsentAction = "accept-all" | "reject-all" | "save" | "reset";

/** What is written to localStorage under `storageKey`. */
export interface CookieConsentStored {
  /** The saved choice. */
  value: CookieConsentValue;
  /** The `version` it was saved under. */
  version: string;
  /** When it was saved, as an ISO string. */
  updatedAt: string;
}

export interface CookieConsentLabels {
  /** The bar's sentence. */
  message: ReactNode;
  /** The bar's spoken name. */
  bar: string;
  customize: string;
  acceptAll: string;
  rejectAll: string;
  save: string;
  preferencesTitle: string;
  preferencesDescription: ReactNode;
  /** The spoken name of the button that reopens the panel after a choice. */
  reopen: string;
  /** Shown instead of a switch on required categories. */
  alwaysOn: string;
  /** The spoken name of the panel's close button. */
  close: string;
  /** Read with Save, e.g. "2 of 3 optional categories allowed". `{allowed}` and `{total}` are filled in. */
  allowed: string;
  /** Announced once a choice is saved. */
  saved: string;
  /** Shown when `action` fails without a message of its own. */
  failed: string;
}

export interface CookieConsentProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  /** The groups a visitor chooses between, in order. Defaults to necessary, preferences, analytics and marketing. */
  categories?: CookieConsentCategory[];
  /** The saved choice (controlled). `null` means the visitor has not decided, so the bar shows. */
  value?: CookieConsentValue | null;
  /** The saved choice on first render (uncontrolled). With `storageKey`, a stored choice wins once the page hydrates. */
  defaultValue?: CookieConsentValue | null;
  /** Called with each new choice and how it was made, e.g. (value, { action: "reject-all", updatedAt }). */
  onValueChange?: (value: CookieConsentValue | null, detail: { action: CookieConsentAction; updatedAt: Date }) => void;
  /** Remembers the choice in localStorage under this key, e.g. "shop-consent". Read it elsewhere with `cookieConsentRead`. */
  storageKey?: string;
  /** Change it when the categories or the policy change, to ask again, e.g. "2". */
  version?: string;
  /** Whether the preferences panel is open (controlled), e.g. from a "Cookie settings" link in the footer. */
  preferencesOpen?: boolean;
  /** The panel is open on first render (uncontrolled). */
  defaultPreferencesOpen?: boolean;
  /** Called when the panel opens or closes. */
  onPreferencesOpenChange?: (open: boolean) => void;
  /** A link to the full policy, shown in the bar and the panel, e.g. { label: "Cookie policy", href: "/cookies" }. */
  policy?: { label: string; href?: string; onClick?: () => void };
  /** Where the bar sits. */
  position?: "bottom" | "bottom-left" | "bottom-right";
  /** Fixed pins it to the viewport; Absolute fills the nearest positioned ancestor, for previews. */
  strategy?: "fixed" | "absolute";
  /** After a choice, keep a small button that reopens the panel. */
  showReopenButton?: boolean;
  /** The reopen button's corner. Defaults to the bar's side, or left when the bar is centred. */
  reopenSide?: "left" | "right";
  /** Replace any of the words, e.g. { acceptAll: "Allow all" }. */
  labels?: Partial<CookieConsentLabels>;
  /**
   * Sends each choice to your server before it is kept, e.g. a server action that sets a cookie. It gets a FormData
   * with `choice` ("accept-all", "reject-all" or "save") and one `name` entry per allowed category. While it runs
   * the buttons wait; if it throws, the bar stays open with the error's message and nothing is saved.
   */
  action?: (formData: FormData) => unknown;
  /** The field name for the allowed categories in `action`'s FormData. Default "consent". */
  name?: string;
  /** A message from the server, shown in the bar and the panel, e.g. from your action's state. */
  error?: ReactNode;
}

/** Four common groups; replace them with the ones the site really uses. */
export const COOKIE_CONSENT_CATEGORIES: CookieConsentCategory[] = [
  { id: "necessary", label: "Strictly necessary", description: "Sign-in, security and your basket. The site can’t work without these.", required: true },
  { id: "preferences", label: "Preferences", description: "Remember your language, region and display settings." },
  { id: "analytics", label: "Analytics", description: "Count visits and see which pages help, only in aggregate." },
  { id: "marketing", label: "Marketing", description: "Measure campaigns and show relevant ads on other sites." },
];

const LABELS: CookieConsentLabels = {
  message: "We use essential cookies to run this site. With your OK, we’d also use optional ones to remember settings and learn what helps.",
  bar: "Cookie consent",
  customize: "Customize",
  acceptAll: "Accept all",
  rejectAll: "Reject all",
  save: "Save choices",
  preferencesTitle: "Cookie preferences",
  preferencesDescription: "Choose which optional cookies we can use. You can change this any time.",
  reopen: "Cookie preferences",
  alwaysOn: "Always on",
  close: "Close preferences",
  allowed: "{allowed} of {total} optional categories allowed",
  saved: "Cookie choices saved",
  failed: "Your choice couldn’t be saved. Try again.",
};

const CLEARED = "kiln-cookie-consent-clear";

/** The saved choice, or `null` when there is none or it was saved under another version. Safe on the server. */
export function cookieConsentRead(storageKey: string, version = "1"): CookieConsentStored | null {
  const raw = guidanceStorageGet(storageKey);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentStored> | null;
    if (!parsed || typeof parsed.value !== "object" || parsed.value === null || parsed.version !== version) return null;
    return { value: parsed.value, version: parsed.version, updatedAt: String(parsed.updatedAt ?? "") };
  } catch {
    return null;
  }
}

/** Forgets the saved choice, so the bar asks again. A mounted CookieConsent with this `storageKey` shows its bar at once. */
export function cookieConsentClear(storageKey: string): void {
  guidanceStorageSet(storageKey, null);
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CLEARED, { detail: storageKey }));
}

type Mode = "bar" | "panel" | "chip";
type Side = "left" | "right" | "center";
const BAR_MAX = 660;
const PANEL_MAX = 420;
const CHIP = 44;
/** Below this the bar's sentence and buttons stack. */
const STACK_BELOW = 560;

const faceMotion: Variants = {
  hidden: { opacity: 0, y: 10, filter: "blur(4px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { y: springs.glide, opacity: { duration: durations.base, ease: easings.out, delay: 0.04 }, filter: { duration: durations.slow, ease: easings.out, delay: 0.04 } } },
  gone: { opacity: 0, y: 4, filter: "blur(4px)", transition: { duration: durations.instant, ease: easings.out } },
};
const faceFade: Variants = { hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: durations.fast } }, gone: { opacity: 0, transition: { duration: 0 } } };
const SIDE: Record<Side, string> = { left: "left-0", right: "right-0", center: "left-1/2 -translate-x-1/2" };

interface FaceProps extends Omit<ComponentProps<"div">, "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd" | "ref"> {
  id: Mode;
  width: number;
  side: Side;
  reduce: boolean;
  focusOnMount: boolean;
  onSize: (id: Mode, height: number) => void;
  /** The tallest it may be, in px: the room the layer has above its bottom edge. */
  maxHeight?: number;
}

/** A face reports its natural height while it is current, then goes inert as it leaves. It sits on the surface's bottom
 *  edge on the side the surface is placed, so a centred bar and panel cross-fade in place. */
function Face({ id, width, side, reduce, focusOnMount, onSize, maxHeight, className = "", children, ...rest }: FaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !present) return;
    const report = () => onSize(id, node.offsetHeight);
    report();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => observer.disconnect();
  }, [id, onSize, present]);
  useEffect(() => {
    if (focusOnMount) ref.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
  }, [focusOnMount]);
  return (
    <motion.div
      {...rest}
      ref={ref}
      data-face={id}
      style={{ width, maxHeight }}
      variants={reduce ? faceFade : faceMotion}
      initial="hidden"
      animate="shown"
      exit="gone"
      inert={!present || undefined}
      className={`absolute bottom-0 box-border ${SIDE[side]} ${present ? "" : "pointer-events-none"} ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * A cookie consent bar that morphs into a preferences panel and, once a choice is saved, folds into a small floating
 * button that reopens it. One surface springs between the three shapes. Optional categories start off, refusing is as
 * easy as accepting, and the choice is reported through `onValueChange` and can be kept in localStorage.
 */
export function CookieConsent({
  categories = COOKIE_CONSENT_CATEGORIES,
  value,
  defaultValue = null,
  onValueChange,
  storageKey,
  version = "1",
  preferencesOpen,
  defaultPreferencesOpen = false,
  onPreferencesOpenChange,
  policy,
  position = "bottom",
  strategy = "fixed",
  showReopenButton = true,
  reopenSide,
  labels: overrides,
  action,
  name = "consent",
  error,
  className = "",
  ref,
  ...rest
}: CookieConsentProps) {
  const popoverSkin = useSkin("popover", "panel");
  const labels = { ...LABELS, ...overrides };
  const reduce = useReduceMotion();
  const hydrated = useGuidanceHydrated();
  const uid = useId();
  const titleId = `${uid}-title`;
  const descriptionId = `${uid}-description`;
  const messageId = `${uid}-message`;
  const countId = `${uid}-count`;

  // The saved choice: controlled, or the component's own, seeded from storage once on the client.
  const [own, setOwn] = useState<CookieConsentValue | null>(defaultValue);
  const [loaded, setLoaded] = useState(!storageKey || value !== undefined);
  useEffect(() => {
    if (loaded || !storageKey) return;
    const stored = cookieConsentRead(storageKey, version);
    if (stored) setOwn(stored.value);
    setLoaded(true);
  }, [loaded, storageKey, version]);
  const consent = value !== undefined ? value : own;
  const decided = consent != null;

  const [panelOwn, setPanelOwn] = useState(defaultPreferencesOpen);
  const panelOpen = preferencesOpen ?? panelOwn;
  const setPanel = useCallback(
    (next: boolean) => {
      if (preferencesOpen === undefined) setPanelOwn(next);
      onPreferencesOpenChange?.(next);
    },
    [onPreferencesOpenChange, preferencesOpen],
  );

  const baseline = useCallback(
    (from: CookieConsentValue | null) => Object.fromEntries(categories.map((category) => [category.id, category.required ? true : (from?.[category.id] ?? category.defaultEnabled ?? false)])),
    [categories],
  );
  const [draft, setDraft] = useState<CookieConsentValue>(() => baseline(consent));
  const [focusTarget, setFocusTarget] = useState<Mode | null>(null);
  // The panel opens on the saved choice, however it was opened (a press here or `preferencesOpen` from outside).
  const [wasOpen, setWasOpen] = useState(panelOpen);
  if (wasOpen !== panelOpen) {
    setWasOpen(panelOpen);
    if (panelOpen) setDraft(baseline(consent));
  }

  const mode: Mode | null = !hydrated || !loaded ? null : panelOpen ? "panel" : !decided ? "bar" : showReopenButton ? "chip" : null;

  const openPanel = () => {
    setDraft(baseline(consent));
    setFocusTarget("panel");
    setPanel(true);
  };
  const closePanel = () => {
    setFocusTarget(decided ? "chip" : "bar");
    setPanel(false);
  };

  const latest = useRef({ value, onValueChange, storageKey, version });
  latest.current = { value, onValueChange, storageKey, version };
  const commit = useCallback((next: CookieConsentValue | null, action: CookieConsentAction) => {
    const now = latest.current;
    const updatedAt = new Date();
    if (now.value === undefined) setOwn(next);
    if (now.storageKey && action !== "reset") guidanceStorageSet(now.storageKey, next ? JSON.stringify({ value: next, version: now.version, updatedAt: updatedAt.toISOString() } satisfies CookieConsentStored) : null);
    now.onValueChange?.(next, { action, updatedAt });
  }, []);

  // `cookieConsentClear` reaches a mounted banner, so a "Reset cookie choices" link works without a ref. An open panel
  // closes, so the bar asks again at once.
  const panelNow = useRef(panelOpen);
  panelNow.current = panelOpen;
  useEffect(() => {
    if (!storageKey) return;
    const onClear = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== storageKey) return;
      setFocusTarget(null);
      setSaid("");
      if (panelNow.current) setPanel(false);
      commit(null, "reset");
    };
    window.addEventListener(CLEARED, onClear);
    return () => window.removeEventListener(CLEARED, onClear);
  }, [commit, setPanel, storageKey]);

  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const problem = failed ?? error;
  const choose = async (choice: "accept-all" | "reject-all" | "save") => {
    if (pending) return;
    const next = choice === "save" ? { ...draft } : Object.fromEntries(categories.map((category) => [category.id, category.required ? true : choice === "accept-all"]));
    if (action) {
      const data = new FormData();
      data.set("choice", choice);
      for (const id of Object.keys(next)) if (next[id]) data.append(name, id);
      setPending(true);
      setFailed(null);
      try {
        await action(data);
      } catch (err) {
        setFailed(err instanceof Error && err.message ? err.message : labels.failed);
        return;
      } finally {
        setPending(false);
      }
    }
    // Focus stays on the page: the surface folds into its reopen button, which takes focus when there is one.
    setFocusTarget(showReopenButton ? "chip" : null);
    setFailed(null);
    setSaid(labels.saved);
    commit(next, choice);
    if (panelOpen) setPanel(false);
  };
  const problemLine = problem ? (
    <p role="alert" className="m-0 text-label leading-5 text-critical-ink">
      {problem}
    </p>
  ) : null;

  // Geometry: the layer is measured, each face gets an explicit width and reports its height, and the surface springs to it.
  const layerRef = useRef<HTMLDivElement>(null);
  const setLayer = useMergedRefs(layerRef, ref);
  const [layerWidth, setLayerWidth] = useState(0);
  // The room above the layer's bottom edge: the viewport, or the positioned box it fills, less the 16 px margins.
  const [room, setRoom] = useState<number>();
  useLayoutEffect(() => {
    const node = layerRef.current;
    if (!node) return;
    const read = () => {
      setLayerWidth(node.clientWidth);
      const box = strategy === "fixed" ? null : (node.offsetParent as HTMLElement | null);
      const height = box ? box.clientHeight : window.innerHeight;
      setRoom(height > 0 ? Math.max(160, height - 32) : undefined);
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(node);
    const box = node.offsetParent;
    if (strategy !== "fixed" && box) observer.observe(box);
    window.addEventListener("resize", read);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", read);
    };
  }, [strategy]);

  const align: Side = position === "bottom-left" ? "left" : position === "bottom-right" ? "right" : "center";
  const chipSide: Side = reopenSide ?? (align === "right" ? "right" : "left");
  const widths = { bar: Math.min(layerWidth, BAR_MAX), panel: Math.min(layerWidth, PANEL_MAX), chip: CHIP };
  const place = (width: number, side: Side) => (side === "left" ? 0 : side === "right" ? layerWidth - width : (layerWidth - width) / 2);
  // Reopened preferences grow out of the corner button, so once a choice exists the panel opens on its side.
  const panelSide: Side = decided && showReopenButton ? chipSide : align;

  const x = useMotionValue(0);
  const width = useMotionValue(0);
  const height = useMotionValue(0);
  // 0 is the theme's large panel corner, 1 a full circle round the reopen button.
  const round = useMotionValue(0);
  const borderRadius = useTransform(round, (t) => `calc(var(--radius-panel-lg) * ${1 - t} + ${(t * CHIP) / 2}px)`);
  const heights = useRef<Record<Mode, number>>({ bar: 0, panel: 0, chip: CHIP });
  const shape = useRef({ ready: false });
  const [measured, setMeasured] = useState(0);
  const onSize = useCallback((id: Mode, h: number) => {
    if (heights.current[id] === h) return;
    heights.current[id] = h;
    setMeasured((count) => count + 1);
  }, []);

  useLayoutEffect(() => {
    if (!mode || !layerWidth) {
      shape.current.ready = false;
      return;
    }
    const w = widths[mode];
    const h = mode === "chip" ? CHIP : heights.current[mode];
    if (!h) return;
    const next = { x: place(w, mode === "chip" ? chipSide : mode === "panel" ? panelSide : align), w, h, r: mode === "chip" ? 1 : 0 };
    if (!shape.current.ready || reduce) {
      x.jump(next.x);
      width.jump(next.w);
      height.jump(next.h);
      round.jump(next.r);
      shape.current.ready = true;
      return;
    }
    const playing = [animate(x, next.x, springs.glide), animate(width, next.w, springs.glide), animate(height, next.h, springs.glide), animate(round, next.r, springs.glide)];
    return () => playing.forEach((p) => p.stop());
    // `measured` changes whenever a face reports a new height; widths and place follow layerWidth.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, layerWidth, measured, reduce, align, chipSide, panelSide]);

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    // Claimed, so a modal around the page leaves this key to the panel.
    event.preventDefault();
    closePanel();
  };

  const linkClass =
    "rounded-micro text-ink underline decoration-ink-faint underline-offset-[3px] outline-none transition-[text-decoration-color] duration-150 hover:decoration-current focus-visible:ring-2 focus-visible:ring-signal";
  const policyLink = policy ? (
    policy.href ? (
      <a href={policy.href} onClick={policy.onClick} className={linkClass}>
        {policy.label}
      </a>
    ) : (
      <button type="button" onClick={policy.onClick} className={`${linkClass} cursor-pointer border-0 bg-transparent p-0 [font:inherit]`}>
        {policy.label}
      </button>
    )
  ) : null;
  const optional = categories.filter((category) => !category.required);
  const allowed = optional.filter((category) => draft[category.id]).length;
  const stack = widths.bar < STACK_BELOW;

  return (
    <div
      {...rest}
      ref={setLayer}
      data-position={position}
      // The layer spans the bottom edge and lets clicks through; only the surface takes pointer input.
      className={`pointer-events-none inset-x-4 bottom-4 h-0 ${strategy === "absolute" ? "absolute z-10" : "fixed z-50"} ${className}`}
    >
      <AnimatePresence>
        {mode && (
          <motion.div
            {...popoverSkin?.host}
            key="surface"
            style={{ x, width, height, borderRadius }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: reduce ? { duration: durations.fast } : { y: springs.glide, scale: springs.glide, opacity: { duration: durations.base, ease: easings.out } } }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 12, scale: 0.96, transition: { duration: durations.base, ease: easings.out } }}
            className="pointer-events-auto absolute bottom-0 left-0 origin-bottom overflow-hidden bg-panel text-ink shadow-floating dark:bg-float"
          >
            {popoverSkin?.layer}
            <AnimatePresence initial={false}>
              {mode === "bar" && (
                <Face
                  key="bar"
                  id="bar"
                  width={widths.bar}
                  side={align}
                  reduce={reduce}
                  onSize={onSize}
                  focusOnMount={focusTarget === "bar"}
                  role="region"
                  aria-label={labels.bar}
                  aria-describedby={messageId}
                  className={`@container py-2.5 ps-[18px] ${stack ? "pe-[18px] pt-4" : "pe-2.5"}`}
                >
                  <div className={stack ? "grid gap-3" : "flex items-center gap-4"}>
                    <div className="grid min-w-0 flex-auto gap-1">
                      <p id={messageId} className="m-0 text-body leading-5 text-ink-muted text-pretty">
                        {labels.message}
                        {policyLink && <> {policyLink}</>}
                      </p>
                      {problemLine}
                    </div>
                    {/* Narrow bars keep refusing and accepting side by side, with Customize on the row under them. */}
                    <div className={stack ? "grid grid-cols-[auto_1fr_1fr] gap-1.5 @max-[300px]:grid-cols-2 @max-[300px]:[&>:first-child]:order-1 @max-[300px]:[&>:first-child]:col-span-2" : "flex flex-none items-center gap-1.5"}>
                      <Button size="sm" variant="ghost" data-autofocus="" onClick={openPanel}>
                        {labels.customize}
                      </Button>
                      <Button size="sm" variant="secondary" aria-disabled={pending || undefined} onClick={() => choose("reject-all")}>
                        {labels.rejectAll}
                      </Button>
                      <Button size="sm" variant="secondary" aria-disabled={pending || undefined} onClick={() => choose("accept-all")}>
                        {labels.acceptAll}
                      </Button>
                    </div>
                  </div>
                </Face>
              )}

              {mode === "panel" && (
                <Face
                  key="panel"
                  id="panel"
                  width={widths.panel}
                  side={panelSide}
                  reduce={reduce}
                  onSize={onSize}
                  focusOnMount={focusTarget === "panel"}
                  role="dialog"
                  aria-modal={false}
                  aria-labelledby={titleId}
                  aria-describedby={descriptionId}
                  onKeyDown={onPanelKeyDown}
                  maxHeight={room}
                  className="@container flex flex-col gap-3 p-[18px]"
                >
                  <div className="-my-1 flex shrink-0 items-center justify-between gap-3">
                    <h2 id={titleId} tabIndex={-1} data-autofocus="" className="m-0 rounded-micro text-body-lg font-medium leading-6 outline-none focus-visible:ring-2 focus-visible:ring-signal">
                      {labels.preferencesTitle}
                    </h2>
                    <IconButton aria-label={labels.close} variant="ghost" shape="circle" size="sm" className="-me-2" onClick={closePanel}>
                      <X strokeWidth={1.75} />
                    </IconButton>
                  </div>
                  <p id={descriptionId} className="m-0 shrink-0 text-body leading-5 text-ink-muted text-pretty">
                    {labels.preferencesDescription}
                    {policyLink && <> {policyLink}</>}
                  </p>
                  {/* The list gives way first when the panel runs out of room, and scrolls. */}
                  <ul className="-mx-1.5 m-0 grid max-h-[min(46vh,300px)] min-h-0 flex-1 list-none overflow-y-auto overscroll-contain p-0 [scrollbar-width:thin]">
                    {categories.map((category) => {
                      const switchId = `${uid}-${category.id}`;
                      const labelId = `${switchId}-label`;
                      const hintId = `${switchId}-hint`;
                      return (
                        <li key={category.id} className="flex items-center justify-between gap-4 border-t border-line-faint px-1.5 py-2.5 first:border-t-0">
                          <div className="grid min-w-0 gap-0.5">
                            <label id={labelId} htmlFor={category.required ? undefined : switchId} className={`text-body font-medium leading-5 text-ink ${category.required ? "" : "cursor-pointer"}`}>
                              {category.label}
                            </label>
                            {category.description && (
                              <p id={hintId} className="m-0 text-caption leading-4 text-ink-muted">
                                {category.description}
                              </p>
                            )}
                          </div>
                          {category.required ? (
                            <span className="flex-none whitespace-nowrap text-caption text-ink-muted">{labels.alwaysOn}</span>
                          ) : (
                            <Switch
                              id={switchId}
                              aria-labelledby={labelId}
                              aria-describedby={category.description ? hintId : undefined}
                              checked={!!draft[category.id]}
                              onCheckedChange={(checked) => setDraft((current) => ({ ...current, [category.id]: checked }))}
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {problemLine}
                  <div className="grid shrink-0 grid-cols-2 gap-1.5 border-t border-line-faint pt-2 @[340px]:grid-cols-[auto_auto_1fr]">
                    <Button size="sm" variant="secondary" aria-disabled={pending || undefined} onClick={() => choose("reject-all")}>
                      {labels.rejectAll}
                    </Button>
                    <Button size="sm" variant="secondary" aria-disabled={pending || undefined} onClick={() => choose("accept-all")}>
                      {labels.acceptAll}
                    </Button>
                    <Button size="sm" variant="primary" aria-disabled={pending || undefined} aria-describedby={countId} className="col-span-2 @[340px]:col-span-1" onClick={() => choose("save")}>
                      {labels.save}
                    </Button>
                    <span id={countId} className="sr-only">{fillLabel(labels.allowed, { allowed, total: optional.length })}</span>
                  </div>
                </Face>
              )}

              {mode === "chip" && (
                <Face key="chip" id="chip" width={CHIP} side={chipSide} reduce={reduce} onSize={onSize} focusOnMount={focusTarget === "chip"} className="h-11">
                  <button
                    type="button"
                    aria-label={labels.reopen}
                    aria-haspopup="dialog"
                    data-autofocus=""
                    onClick={openPanel}
                    className="grid size-11 place-items-center rounded-full text-ink outline-none transition-colors duration-150 [-webkit-tap-highlight-color:transparent] hover:bg-tint focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
                  >
                    <Cookie aria-hidden size={20} strokeWidth={1.75} />
                  </button>
                </Face>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
