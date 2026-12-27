/*!
 * Kiln · core · micro-action helpers
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/click-burst.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/share-button.tsx, resend-button.tsx,
 * send-button.tsx and follow-button.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: one toggle hook, one task hook, one label roll and one press feel for the whole family, in place of
 * each button's own copy (beUI's TextMorph and DigitSwap are not ported: the roll here is Kiln's own); pure helpers take
 * their randomness as an argument so they can be tested; no Tailwind classes, since core is not a Tailwind source.
 */
"use client";

// Shared by Porcelain's micro actions: Like, Icon toggle, Upvote, Follow, Clap, Share, Send, Download, Refresh, Add to
// cart, Resend, Back to top and Click burst. Pure helpers are tested in
// packages/kiln/test/micro-actions.test.ts.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { springs } from "./motion.js";
import { useControllableState } from "./state.js";

/* Press feel ---------------------------------------------------------------------------------------------------- */

/** The spring every micro action presses and swaps its glyphs on. */
export const microActionsSpring = springs.snap;

/**
 * The press every micro action shares: a pill dips to 95 %, a round button to 92 %. It stays mounted while the button
 * is busy or disabled (at full size), so a press that starts work never leaves the button scaled down.
 */
export function microActionsTap(reduce: boolean, inactive = false, round = false) {
  return reduce ? undefined : { scale: inactive ? 1 : round ? 0.92 : 0.95 };
}

/** An accelerating curve for things that leave: a plane taking off, a ribbon lifted out, a pin pulled up. */
export const microActionsEaseIn = [0.55, 0, 1, 0.45] as const;

/** A box that is read by screen readers but not drawn (Tailwind's sr-only, as a style, since core has no classes). */
export const microActionsHidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  borderWidth: 0,
};

/* State --------------------------------------------------------------------------------------------------------- */

/**
 * An on/off value the caller may control (`value`) or leave to the button (`defaultValue`), plus how many times it
 * has turned on and off since mount, from a press or from the caller. A count changing is the cue to play that turn's
 * moment once (a burst, a pulse); nothing plays on mount.
 */
export function useMicroActionsToggle(value: boolean | undefined, defaultValue: boolean, onChange?: (next: boolean) => void) {
  const [on, set] = useControllableState(value, defaultValue, onChange);
  const [seen, setSeen] = useState(on);
  const [turns, setTurns] = useState({ on: 0, off: 0 });
  // Worked out while rendering, so a turn's moment starts in the same commit as the new state.
  if (seen !== on) {
    setSeen(on);
    setTurns((t) => (on ? { ...t, on: t.on + 1 } : { ...t, off: t.off + 1 }));
  }
  const toggle = useCallback(() => set(!on), [on, set]);
  return { on, toggle, turnedOn: turns.on, turnedOff: turns.off } as const;
}

/** True when the main pointer can hover, so a hover-only face (Follow's Unfollow) never sticks on touch screens. */
export function useMicroActionsCanHover(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(hover: hover)") : null;
      query?.addEventListener?.("change", onChange);
      return () => query?.removeEventListener?.("change", onChange);
    },
    () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(hover: hover)").matches : false),
    () => false,
  );
}

/**
 * Timers that die with the component: `later(fn, ms)` runs `fn` once unless the component has unmounted, and
 * `clear()` drops every pending one.
 */
export function useMicroActionsTimers() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const id of pending) clearTimeout(id);
      pending.clear();
    };
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  }, []);
  const clear = useCallback(() => {
    for (const id of timers.current) clearTimeout(id);
    timers.current.clear();
  }, []);
  return { later, clear } as const;
}

export type MicroActionsTaskPhase = "idle" | "busy" | "done";

export interface MicroActionsTaskOptions {
  /** The busy face shows at least this long (ms), so a quick task still reads as one. */
  minBusy: number;
  /** How long the done face holds before the button is ready again (ms). */
  doneFor: number;
  /** The phase, when the parent controls it, e.g. "idle" again after a send that failed. */
  status?: MicroActionsTaskPhase;
  /** Called with each phase the round moves to, controlled or not. */
  onStatusChange?: (status: MicroActionsTaskPhase) => void;
  /** Called each time the done face appears, however it got there, e.g. to announce "Sent". */
  onDone?: () => void;
}

/**
 * The idle → busy → done → idle round of a button that runs a task (Send, Refresh, Download). `run(work)` starts a
 * round unless one is going; `work` may return a promise. A rejected promise returns the button to idle at once, so
 * the caller can show its own error. `settle` runs between busy and done when given (Refresh coasts its arrows to a
 * stop there). Returns whether the task finished.
 */
export function useMicroActionsTask({ minBusy, doneFor, status, onStatusChange, onDone }: MicroActionsTaskOptions) {
  const [own, setOwn] = useState<MicroActionsTaskPhase>("idle");
  const phase = status ?? own;
  const now = useRef<MicroActionsTaskPhase>(phase);
  const alive = useRef(true);
  const { later, clear } = useMicroActionsTimers();
  const report = useRef(onStatusChange);
  report.current = onStatusChange;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  // A controlled phase is the truth: a parent that moves it also ends any round in progress.
  useEffect(() => {
    if (status === undefined || status === now.current) return;
    now.current = status;
    clear();
  }, [status, clear]);
  const seen = useRef(phase);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (phase === "done" && seen.current !== "done") done.current?.();
    seen.current = phase;
  }, [phase]);
  const go = useCallback((next: MicroActionsTaskPhase) => {
    now.current = next;
    if (!alive.current) return;
    setOwn(next);
    report.current?.(next);
  }, []);
  const run = useCallback(
    async (work?: () => unknown, settle?: () => Promise<unknown> | void): Promise<boolean> => {
      if (now.current !== "idle") return false;
      go("busy");
      const started = Date.now();
      try {
        await work?.();
      } catch {
        go("idle");
        return false;
      }
      const wait = Math.max(0, minBusy - (Date.now() - started));
      if (wait > 0) await new Promise<void>((resolve) => later(resolve, wait));
      if (!alive.current || (now.current as MicroActionsTaskPhase) !== "busy") return false;
      await settle?.();
      go("done");
      later(() => go("idle"), doneFor);
      return true;
    },
    [doneFor, go, later, minBusy],
  );
  return { phase, run } as const;
}

/**
 * A polite announcement: `say(line)` puts the line in the live region the component renders. The same line twice in a
 * row is told apart by a trailing space, so it is read again.
 */
export function useMicroActionsAnnounce() {
  const [said, setSaid] = useState("");
  const say = useCallback((line: string) => setSaid((prev) => line + (prev.endsWith(" ") ? "" : " ")), []);
  return [said, say] as const;
}

/* The label roll ------------------------------------------------------------------------------------------------ */

export interface MicroActionsRollSlot {
  /** Stable for a position: counted from the start of the text, or from its end for numbers. */
  key: string;
  char: string;
}

/**
 * Splits a label into one slot per character. Words line up from the start, so "Save" → "Saved" keeps "Save" and adds
 * "d"; numbers line up from the end, so 99 → 100 rolls the last two digits and adds a third in front.
 */
export function microActionsRollSlots(text: string, align: "start" | "end"): MicroActionsRollSlot[] {
  const chars = Array.from(text);
  return chars.map((char, i) => ({ key: align === "start" ? `s${i}` : `e${chars.length - 1 - i}`, char }));
}

export interface MicroActionsRollProps {
  /** What to show. When it changes, each character that differs rolls through its slot. */
  text: string;
  /** "up": new characters rise in from below (a count going up, a step forward); "down" the other way. */
  direction?: "up" | "down";
  /** "start" for words, "end" for numbers. */
  align?: "start" | "end";
  /** Reduced motion: the text changes in place. */
  reduce: boolean;
  /** Also render the text for screen readers (off when the control is named another way). */
  speak?: boolean;
  /** Every other text it will show, e.g. ["Sending", "Sent"]: it keeps the widest one's width, centred, so the
   *  control around it never changes size. */
  reserve?: readonly string[];
}

const rollSlotStyle: CSSProperties = { position: "relative", display: "inline-block", overflow: "hidden", whiteSpace: "pre", verticalAlign: "bottom" };
const rollCharStyle: CSSProperties = { display: "inline-block", whiteSpace: "pre" };

/**
 * A label or number that rolls when it changes: characters that stay put stand still, changed ones roll through their
 * slot, new ones grow in and old ones fold away, so the control around it resizes smoothly. It is drawn for the eye
 * only; with `speak` a hidden copy carries the text for screen readers.
 */
export function MicroActionsRoll({ reserve, ...props }: MicroActionsRollProps) {
  if (!reserve?.length) return <Roll {...props} />;
  // The texts share one grid cell: the cell is as wide as the widest, and the visible one sits in its middle.
  return (
    <span style={{ display: "inline-grid", justifyItems: "center", alignItems: "center" }}>
      {[...new Set([props.text, ...reserve])].map((s) => (
        <span key={s} aria-hidden style={{ gridArea: "1 / 1", visibility: "hidden", whiteSpace: "pre" }}>
          {s}
        </span>
      ))}
      <span style={{ gridArea: "1 / 1", display: "inline-flex" }}>
        <Roll {...props} />
      </span>
    </span>
  );
}

function Roll({ text, direction = "up", align = "start", reduce, speak = false }: Omit<MicroActionsRollProps, "reserve">) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);
  const spoken = speak ? <span style={microActionsHidden}>{text}</span> : null;
  if (reduce) {
    return (
      <>
        {spoken}
        <span aria-hidden style={{ whiteSpace: "pre" }}>
          {text}
        </span>
      </>
    );
  }
  const from = direction === "up" ? "100%" : "-100%";
  const to = direction === "up" ? "-100%" : "100%";
  const slots = microActionsRollSlots(text, align);
  return (
    <>
      {spoken}
      <span aria-hidden style={{ display: "inline-flex", whiteSpace: "pre" }}>
        <AnimatePresence initial={false}>
          {slots.map((slot) => (
            <motion.span
              key={slot.key}
              style={rollSlotStyle}
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "auto", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={microActionsSpring}
            >
              {/* The exiting character pops out of flow, so the slot takes the new one's width at once. */}
              <AnimatePresence initial={mounted.current} mode="popLayout">
                <motion.span
                  key={slot.char}
                  style={rollCharStyle}
                  initial={{ y: from, opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={{ y: to, opacity: 0 }}
                  transition={microActionsSpring}
                >
                  {slot.char}
                </motion.span>
              </AnimatePresence>
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </>
  );
}

/** A count as people read it: 1,284. */
export const microActionsFormatCount = (count: number, locale = "en-US") => new Intl.NumberFormat(locale).format(count);

/* Pure geometry and time ---------------------------------------------------------------------------------------- */

/**
 * Where item `index` of `count` sits on an arc around a button's centre, `radius` px out, from `from` to `to` degrees
 * (0 is to the right, 90 straight up). One item sits at the arc's middle.
 */
export function microActionsArc(index: number, count: number, radius: number, from = 158, to = 22) {
  const angle = count <= 1 ? (from + to) / 2 : from - ((from - to) * index) / (count - 1);
  const radians = (angle * Math.PI) / 180;
  const round = (n: number) => Math.round(n * 100) / 100 + 0;
  return { x: round(Math.cos(radians) * radius), y: round(-Math.sin(radians) * radius) };
}

/** Seconds as m:ss, for a countdown: 90 → "1:30", 5 → "0:05". Negative counts read as 0. */
export function microActionsFormatCountdown(total: number) {
  const seconds = Math.max(0, Math.ceil(total));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export interface MicroActionsBurstPiece {
  id: number;
  /** Where it lands, from the burst's centre, in px. */
  x: number;
  y: number;
  /** A four-point star, or a dot. */
  star: boolean;
  /** Width and height in px. */
  size: number;
  /** Degrees it turns on the way. */
  spin: number;
  color: string;
  /** Seconds before it leaves. */
  delay: number;
}

/**
 * The pieces of one click burst: `count` stars and dots at even angles with a little jitter, flying `spread` px give
 * or take, two stars to every dot. `random` returns numbers in [0, 1); pass a seeded one for repeatable bursts.
 */
export function microActionsBurst(count: number, spread: number, colors: readonly string[], random: () => number = Math.random): MicroActionsBurstPiece[] {
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + (random() - 0.5) * 0.5;
    const distance = spread * (0.55 + random() * 0.55);
    const star = index % 3 !== 2;
    return {
      id: index,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      star,
      size: star ? 7 + random() * 4 : 3 + random() * 1.5,
      spin: (random() - 0.5) * 160,
      color: colors.length > 0 ? colors[index % colors.length]! : "currentColor",
      delay: random() * 0.06,
    };
  });
}
