/*!
 * Kiln · core · AI agent helpers
 * Ported from beUI (https://github.com/starc007/ui-components), lib/hooks/use-status-open.ts @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/agents/agent-disclosure.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: the disclosure eases its height (as Kiln's other folds do) and is `hidden` once folded, so nothing
 * inside it stays focusable; reduced motion folds at once; no Tailwind classes, since core is not a Tailwind source.
 */
"use client";

// Shared by Porcelain's AI agent and chat parts: Tool call, File diff, Agent activity, Todo list, Citations and Context meter.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
  type ExtendedRefs,
  type Placement,
  type ReferenceType,
  type UseInteractionsReturn,
} from "@floating-ui/react";
import { easings, springs } from "./motion.js";
import { claimEscape, useLayerHost, type LayerHost } from "./layer.js";

/** A value that is controlled when `value` is set and kept inside otherwise; `set` always reports the change. */
export function useControllableState<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void) {
  const [inner, setInner] = useState(defaultValue);
  const current = value === undefined ? inner : value;
  const set = useCallback(
    (next: T) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set, setInner] as const;
}

/**
 * Open state for a fold that opens or closes itself when a status changes: a tool call that opens while it runs, a
 * plan that folds once every item is done. Controlled through `open`, or uncontrolled from `defaultOpen`.
 *
 * `decide(previous, next)` runs in the render that first sees a new status and returns `true` to open, `false` to
 * close, or `undefined` to leave it. An uncontrolled fold flips in that same render, so it never shows one commit in
 * the old state; `onOpenChange` waits for the commit.
 */
export function useStatusOpen<Status>({
  status,
  initialStatus = status,
  decide,
  open,
  defaultOpen,
  onOpenChange,
}: {
  status: Status;
  /** The status treated as already seen at mount. Pass another value to let the first render count as a change. */
  initialStatus?: Status;
  decide: (previous: Status, next: Status) => boolean | undefined;
  open?: boolean;
  defaultOpen: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [current, set, setInner] = useControllableState(open, defaultOpen, onOpenChange);
  const [seen, setSeen] = useState(initialStatus);
  const [request, setRequest] = useState<{ open: boolean; from: boolean } | null>(null);

  if (status !== seen) {
    setSeen(status);
    const wanted = decide(seen, status);
    if (wanted !== undefined) {
      if (open === undefined) setInner(wanted);
      setRequest({ open: wanted, from: current });
    }
  }

  const notify = useRef(onOpenChange);
  useLayoutEffect(() => {
    notify.current = onOpenChange;
  });
  useEffect(() => {
    if (request && request.open !== request.from) notify.current?.(request.open);
  }, [request]);

  return [current, set] as const;
}

export interface AgentDisclosureProps extends Omit<ComponentProps<"div">, "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd" | "hidden"> {
  open: boolean;
  /** From `useReduceMotion()`: fold and unfold at once. */
  reduce: boolean;
}

/**
 * The fold under a disclosure button. It eases its height and fades; once folded it is `hidden`, so the button's
 * `aria-controls` always points at an element and nothing inside can take focus. While it folds it is inert.
 */
export function AgentDisclosure({ open, reduce, style, children, ...rest }: AgentDisclosureProps) {
  const [folded, setFolded] = useState(!open);
  if (open && folded) setFolded(false);
  if (!open && reduce && !folded) setFolded(true);
  return (
    <motion.div
      {...rest}
      hidden={folded}
      inert={!open}
      initial={false}
      animate={open ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
      transition={reduce ? { duration: 0 } : { height: { type: "spring", stiffness: 380, damping: 38 }, opacity: { duration: open ? 0.2 : 0.12, ease: easings.out } }}
      onAnimationComplete={() => {
        if (!open) setFolded(true);
      }}
      style={{ ...style, overflow: "hidden" }}
    >
      {children}
    </motion.div>
  );
}

/** One run of code from a tokenizer such as Code block's `tokenize`: a keyword, a string, a comment or plain text. */
export interface AgentCodeToken {
  k: "kw" | "str" | "com" | "plain";
  v: string;
}

// Inline colours, so they work wherever this renders. Comments take ink-muted, not ink-faint: they also sit on the
// green and red diff washes, where ink-faint drops under 4.5:1.
const TOKEN_COLOR: Record<AgentCodeToken["k"], string | undefined> = {
  kw: "var(--kiln-code-keyword)",
  str: "var(--kiln-code-string)",
  com: "var(--kiln-ink-muted)",
  plain: undefined,
};

/** A line of code tokens in Kiln's code colours. */
export function AgentCodeTokens({ tokens }: { tokens: AgentCodeToken[] }) {
  return (
    <>
      {tokens.map((t, i) =>
        t.k === "plain" ? (
          t.v
        ) : (
          <span key={i} style={{ color: TOKEN_COLOR[t.k] }}>
            {t.v}
          </span>
        ),
      )}
    </>
  );
}

/** A duration in milliseconds, short: "0.4s", "2.6s", "14s", "1m 5s", "2m". */
export function formatAgentDuration(ms: number): string {
  const safe = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  if (safe < 10_000) return `${(Math.floor(safe / 100) / 10).toFixed(1)}s`;
  const seconds = Math.floor(safe / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest ? `${minutes}m ${rest}s` : `${minutes}m`;
}

/** Scrolls a viewport to its end on the next frame, when it overflows: output that streams in stays in view. */
export function followEnd(viewport: HTMLElement | null, reduce: boolean) {
  if (!viewport || typeof requestAnimationFrame === "undefined") return () => {};
  const frame = requestAnimationFrame(() => {
    if (viewport.scrollHeight <= viewport.clientHeight) return;
    if (typeof viewport.scrollTo === "function") viewport.scrollTo({ top: viewport.scrollHeight, behavior: reduce ? "auto" : "smooth" });
    else viewport.scrollTop = viewport.scrollHeight;
  });
  return () => cancelAnimationFrame(frame);
}

/**
 * Text for a polite live region. `say` sets the next line; saying the same line twice still reads it again (a
 * trailing space toggles), and `quiet` clears it.
 */
export function useAnnouncer() {
  const [text, setText] = useState("");
  const say = useCallback((line: string) => setText((prev) => line + (prev.endsWith(" ") ? "" : " ")), []);
  const quiet = useCallback(() => setText(""), []);
  return [text, say, quiet] as const;
}

/**
 * A clock that counts milliseconds up from when `running` turned true, ticking every `every` ms. A new `key` (the
 * id of the step that is running, say) starts it again from zero.
 */
export function useRunClock(running: boolean, every = 100, key?: string) {
  const [elapsed, setElapsed] = useState(0);
  const [was, setWas] = useState({ running, key });
  if (running !== was.running || key !== was.key) {
    setWas({ running, key });
    if (running) setElapsed(0);
  }
  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const timer = window.setInterval(() => setElapsed(Date.now() - start), every);
    return () => window.clearInterval(timer);
  }, [running, every, key]);
  return elapsed;
}

/** What `useAgentPreview` returns, and what `AgentPreview` takes. */
export interface AgentPreviewState {
  open: boolean;
  setOpen: (open: boolean) => void;
  refs: ExtendedRefs<ReferenceType>;
  floatingStyles: CSSProperties;
  getReferenceProps: UseInteractionsReturn["getReferenceProps"];
  getFloatingProps: UseInteractionsReturn["getFloatingProps"];
  host: LayerHost;
}

/**
 * A preview anchored to a trigger, shown on hover and on keyboard focus, and on tap for touch: a citation's source
 * card, the context meter's breakdown. It is a tooltip (it describes the trigger and holds nothing to press), placed
 * with Floating UI and mounted where `useLayerHost` says, so it works inside an open modal dialog too.
 */
export function useAgentPreview({ placement = "top", delay = 150 }: { placement?: Placement; delay?: number } = {}): AgentPreviewState {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (next, event, reason) => {
      claimEscape(event, reason);
      setOpen(next);
    },
    placement,
    middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });
  const hover = useHover(context, { delay: { open: delay, close: 100 }, move: false });
  const focus = useFocus(context);
  // A tap opens it on touch screens, where there is no hover; the mouse already has hover.
  const click = useClick(context, { ignoreMouse: true, toggle: false });
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: "tooltip" });
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, focus, click, dismiss, role]);
  const host = useLayerHost(refs.domReference as RefObject<Element | null>, open);
  return { open, setOpen, refs, floatingStyles, getReferenceProps, getFloatingProps, host };
}

/** The layer for `useAgentPreview`: portalled to the host, `dark` when the trigger sits in a dark scope, with a short pop. */
export function AgentPreview({ preview, reduce, className, children }: { preview: AgentPreviewState; reduce: boolean; className?: string; children: ReactNode }) {
  const { open, host, refs, floatingStyles, getFloatingProps } = preview;
  return (
    <AnimatePresence>
      {open && host.root && (
        <FloatingPortal root={host.root}>
          <div ref={refs.setFloating} style={{ ...floatingStyles, zIndex: 50 }} {...getFloatingProps()} className={host.dark ? "dark" : undefined}>
            <motion.div
              className={className}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
              transition={reduce ? { duration: 0 } : springs.snap}
            >
              {children}
            </motion.div>
          </div>
        </FloatingPortal>
      )}
    </AnimatePresence>
  );
}
