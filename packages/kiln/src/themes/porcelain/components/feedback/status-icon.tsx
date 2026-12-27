/*!
 * Kiln · Porcelain · Status icon
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/feedback/status-icon.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/status-icon.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: sync states from beUI's status icon ("idle", "syncing", "success", "warning", "error") that morph into each
 * other: the arc spins and breathes while syncing, then closes into a filled ring whose check, "!" or cross draws in.
 * They fill in the -ink status colours, so the marks keep AA contrast.
 */
"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { AnimatePresence, animate, motion, useAnimationFrame, useMotionValue, useMotionValueEvent, type AnimationPlaybackControls, type Variants } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { fillLabel } from "../../../../core/controls.js";

export type WorkflowStatus = "backlog" | "todo" | "in-progress" | "in-review" | "ready" | "done" | "canceled" | "blocked";
export type StatusIconSize = 14 | 16;

/** The workflow order, Backlog to Done, then the two side exits. */
export const WORKFLOW_STATUSES: WorkflowStatus[] = ["backlog", "todo", "in-progress", "in-review", "ready", "done", "canceled", "blocked"];

export const STATUS_LABELS: Record<WorkflowStatus, string> = {
  backlog: "Backlog",
  todo: "Todo",
  "in-progress": "In progress",
  "in-review": "In review",
  ready: "Ready",
  done: "Done",
  canceled: "Canceled",
  blocked: "Blocked",
};

/** States for work that runs on its own, such as saving, syncing or a build. One icon morphs between them. */
export type StatusIconSyncStatus = "idle" | "syncing" | "success" | "warning" | "error";

/** The sync states in order: idle, syncing, then the three ways it can settle. */
export const STATUS_ICON_SYNC_STATUSES: StatusIconSyncStatus[] = ["idle", "syncing", "success", "warning", "error"];

export const STATUS_ICON_SYNC_LABELS: Record<StatusIconSyncStatus, string> = {
  idle: "Idle",
  syncing: "Syncing",
  success: "Done",
  warning: "Needs attention",
  error: "Failed",
};

export interface StatusIconProps extends Omit<ComponentProps<"svg">, "children"> {
  /**
   * A workflow stage, e.g. "in-review", or a sync state that morphs: "syncing" spins an arc, and "success", "warning"
   * or "error" closes it into a filled ring whose check, "!" or cross draws in; "idle" is a faint ring.
   */
  status?: WorkflowStatus | StatusIconSyncStatus;
  /** 16 for rows, menus and boards; 14 for badges, chips and mentions. */
  size?: StatusIconSize;
  /**
   * The accessible name and hover tooltip, "Status: In review" by default. Pass `null` when a visible label already
   * says it; the glyph is then hidden from assistive tech.
   */
  label?: string | null;
  /** The words it writes itself, to translate them, e.g. `{ "in-review": "In Prüfung", name: "Status: {status}" }`. */
  labels?: Partial<StatusIconLabels>;
}

/** Every word Status icon writes itself: each state's word, and the name made from it. */
export interface StatusIconLabels {
  /** "Backlog". */
  backlog: string;
  /** "Todo". */
  todo: string;
  /** "In progress". */
  "in-progress": string;
  /** "In review". */
  "in-review": string;
  /** "Ready". */
  ready: string;
  /** "Done". */
  done: string;
  /** "Canceled". */
  canceled: string;
  /** "Blocked". */
  blocked: string;
  /** The idle sync state: "Idle". */
  idle: string;
  /** The syncing state: "Syncing". */
  syncing: string;
  /** The success sync state: "Done". */
  success: string;
  /** The warning sync state: "Needs attention". */
  warning: string;
  /** The error sync state: "Failed". */
  error: string;
  /** The name; `{status}` is the state's word: "Status: {status}". */
  name: string;
}

const DEFAULT_LABELS: StatusIconLabels = { ...STATUS_LABELS, ...STATUS_ICON_SYNC_LABELS, name: "Status: {status}" };

// The kit's glyphs on their own grids (Figma UI / Status icon): every state has its own shape (dashed, empty, quarter,
// arrow in, dashed check, check, cross, bar), so it reads without colour.
const GRID = {
  16: {
    c: 8,
    r: 6.4,
    ring: 1.2,
    mark: 1.5,
    disc: 7,
    pie: 2,
    backlogDash: "3.351 3.351",
    readyDash: "2.247 3.498",
    review: "M8 14.4C4.465 14.4 1.6 11.535 1.6 8C1.6 4.465 4.465 1.6 8 1.6M11.671 2.757C12.591 3.402 13.326 4.277 13.8 5.295M13.8 10.705C13.326 11.723 12.591 12.598 11.671 13.243",
    arrow: "M5.9 8H10.567M8.234 5.667 10.567 8 8.234 10.333",
    readyCheck: "M5.75 7.872 7.334 9.457 10.251 6.54",
    doneCheck: "M4.93 7.828 7.092 9.988 11.07 6.01",
    cross: "M5.67 5.67 10.337 10.337M10.337 5.67 5.67 10.337",
    bar: "M5.32 8H10.687",
  },
  14: {
    c: 7,
    r: 5.5,
    ring: 1,
    mark: 1.3,
    disc: 6,
    pie: 1.75,
    backlogDash: "2.88 2.88",
    readyDash: "1.962 2.975",
    review: "M7 12.5C3.961 12.5 1.5 10.038 1.5 7C1.5 3.961 3.961 1.5 7 1.5M10.154 2.495C10.945 3.047 11.576 3.801 11.984 4.676M11.984 9.323C11.576 10.198 10.945 10.952 10.154 11.505",
    arrow: "M5.2 7H9.2M7.2 5 9.2 7 7.2 9",
    readyCheck: "M5.07 6.891 6.428 8.25 8.928 5.75",
    doneCheck: "M4.37 6.847 6.223 8.7 9.633 5.29",
    cross: "M5 5 9 9M9 5 5 9",
    bar: "M4.7 7H9.3",
  },
} as const;

const TONE: Record<WorkflowStatus, string> = {
  backlog: "text-ink-faint",
  todo: "text-ink-muted",
  "in-progress": "text-ink",
  "in-review": "text-ink",
  ready: "text-ink",
  done: "text-positive",
  canceled: "text-ink-faint",
  blocked: "text-critical",
};

const ease = [0.22, 1, 0.36, 1] as const;
// The glyph turns in; then its mark draws (check, cross, arrow, bar) or the quarter sweeps.
const glyph: Variants = {
  hidden: { opacity: 0, scale: 0.55, rotate: -50 },
  shown: { opacity: 1, scale: 1, rotate: 0, transition: { type: "spring", stiffness: 480, damping: 28 } },
  gone: { opacity: 0, scale: 0.7, transition: { duration: 0.12 } },
};
const drawIn: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  shown: { pathLength: 1, opacity: 1, transition: { delay: 0.07, duration: 0.26, ease } },
};
const sweepIn: Variants = {
  hidden: { pathLength: 0 },
  shown: { pathLength: 0.25, transition: { delay: 0.07, duration: 0.3, ease } },
};
const fade: Variants = { hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: 0.12 } }, gone: { opacity: 0, transition: { duration: 0.08 } } };

function Marks({ status, g, still }: { status: WorkflowStatus; g: (typeof GRID)[StatusIconSize]; still: boolean }) {
  const { c, r } = g;
  // With reduced motion the marks are simply there (the glyph cross-fades).
  const draw = still ? undefined : drawIn;
  const sweep = still ? undefined : sweepIn;
  const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (status) {
    case "backlog":
      return <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeWidth={g.ring} strokeDasharray={g.backlogDash} transform={`rotate(-105 ${c} ${c})`} />;
    case "todo":
      return <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeWidth={g.ring} />;
    case "in-progress":
      return (
        <>
          <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeWidth={g.ring} />
          {/* The quarter: a stroke as wide as the wedge's radius, drawn a quarter of the way round from 12 o'clock. */}
          {sweep ? (
            <motion.circle variants={sweep} cx={c} cy={c} r={g.pie} fill="none" stroke="currentColor" strokeWidth={g.pie * 2} transform={`rotate(-90 ${c} ${c})`} />
          ) : (
            <path d={`M${c} ${c}V${c - g.pie * 2}A${g.pie * 2} ${g.pie * 2} 0 0 1 ${c + g.pie * 2} ${c}Z`} fill="currentColor" />
          )}
        </>
      );
    case "in-review":
      return (
        <>
          <path d={g.review} fill="none" stroke="currentColor" strokeWidth={g.ring} />
          <motion.path variants={draw} d={g.arrow} strokeWidth={g.ring} {...stroke} />
        </>
      );
    case "ready":
      return (
        <>
          <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeWidth={g.ring} strokeDasharray={g.readyDash} strokeLinecap="round" transform={`rotate(-100 ${c} ${c})`} />
          <motion.path variants={draw} d={g.readyCheck} strokeWidth={g.mark} {...stroke} />
        </>
      );
    case "done":
    case "canceled":
      // The mark is drawn in the surface colour (not a true cut-out), so it stays crisp on Light and Dark cards.
      return (
        <>
          <circle cx={c} cy={c} r={g.disc} fill="currentColor" />
          <motion.path variants={draw} d={status === "done" ? g.doneCheck : g.cross} strokeWidth={g.mark} {...stroke} stroke="var(--kiln-panel)" />
        </>
      );
    case "blocked":
      return (
        <>
          <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeWidth={g.ring} />
          <motion.path variants={draw} d={g.bar} strokeWidth={g.mark} {...stroke} />
        </>
      );
  }
}

// The sync states fill in the -ink status colours, so the marks drawn on them in the surface colour keep AA contrast.
const SYNC_TONE: Record<StatusIconSyncStatus, string> = {
  idle: "text-ink-faint",
  syncing: "text-ink",
  success: "text-positive-ink",
  warning: "text-caution-ink",
  error: "text-critical-ink",
};

const isSync = (status: WorkflowStatus | StatusIconSyncStatus): status is StatusIconSyncStatus => (STATUS_ICON_SYNC_STATUSES as string[]).includes(status);

// The arc turns like a wheel: syncing spins it up to a steady speed while its length breathes. When the work settles it
// coasts on with the speed it had and eases to rest as the ring closes, the fill swells in and the mark draws.
const SPEED = 420; // degrees per second at full spin
// An ease-out quad leaves at twice its average speed, so coasting COAST seconds over speed × COAST / 2 degrees hands
// the wheel's speed on without a jolt.
const COAST = 0.42;
const ARC_SHORT = 0.16;
const ARC_LONG = 0.62;
const OUT = { duration: 0.14, ease: easings.out };

function SyncGlyph({ status, size, still }: { status: StatusIconSyncStatus; size: StatusIconSize; still: boolean }) {
  const syncing = status === "syncing";
  const settled = status === "success" || status === "warning" || status === "error";
  const arc = useRef<SVGGElement>(null);
  const rotate = useMotionValue(0);
  const speed = useMotionValue(0);
  const spinning = useRef(false);
  const length = useMotionValue(settled ? 1 : ARC_SHORT);
  const arcOpacity = useMotionValue(syncing || settled ? 1 : 0);
  const running = useRef<AnimationPlaybackControls[]>([]);
  const session = useRef(0);

  // A <g> would turn round its own box, which moves as the arc grows; the angle goes in an attribute, round the centre.
  useMotionValueEvent(rotate, "change", (angle) => arc.current?.setAttribute("transform", `rotate(${angle % 360} 12 12)`));
  useAnimationFrame((_, delta) => {
    if (spinning.current) rotate.set(rotate.get() + (speed.get() * Math.min(delta, 50)) / 1000);
  });

  useEffect(() => {
    const current = ++session.current;
    for (const controls of running.current) controls.stop();
    running.current = [];
    const run = (controls: AnimationPlaybackControls) => running.current.push(controls);
    const coast = () => {
      const velocity = spinning.current ? speed.get() : 0;
      spinning.current = false;
      speed.set(0);
      if (velocity > 0) run(animate(rotate, rotate.get() + (velocity * COAST) / 2, { duration: COAST, ease: [0.5, 1, 0.89, 1] }));
    };
    if (syncing) {
      run(animate(arcOpacity, 1, OUT));
      if (still) {
        length.set(0.3);
        return;
      }
      // Spin up from whatever speed it has, never from a standing jolt; a closed ring first opens to the short arc.
      speed.set(spinning.current ? speed.get() : Math.max(0, rotate.getVelocity()));
      spinning.current = true;
      run(animate(speed, SPEED, { duration: 0.4, ease: easings.out }));
      run(
        animate(length, ARC_SHORT, {
          duration: 0.3,
          ease: easings.out,
          onComplete: () => {
            if (current === session.current) run(animate(length, [ARC_SHORT, ARC_LONG], { duration: 1.4, ease: easings.inOut, repeat: Infinity, repeatType: "reverse" }));
          },
        }),
      );
    } else if (settled) {
      run(animate(arcOpacity, 1, OUT));
      if (still) {
        length.set(1);
        return;
      }
      coast();
      run(animate(length, 1, { type: "spring", duration: 0.5, bounce: 0, velocity: length.getVelocity() }));
    } else {
      run(animate(arcOpacity, 0, OUT));
      if (!still) coast();
    }
    return () => {
      for (const controls of running.current) controls.stop();
    };
  }, [syncing, settled, still, rotate, speed, length, arcOpacity]);

  useEffect(
    () => () => {
      spinning.current = false;
    },
    [],
  );

  // A mark draws while its state shows and fades when it leaves; with reduced motion it fades in place.
  const mark = (shown: boolean) => ({
    initial: false as const,
    animate: still ? { opacity: shown ? 1 : 0 } : { pathLength: shown ? 1 : 0, opacity: shown ? 1 : 0 },
    transition: still ? { duration: shown ? 0.12 : 0 } : shown ? { duration: 0.24, ease: easings.out, delay: 0.18 } : OUT,
  });
  const ink = { fill: "none", stroke: "var(--kiln-panel)", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" overflow="visible" className={`transition-colors duration-200 ${SYNC_TONE[status]}`}>
      <g ref={arc}>
        <motion.circle cx={12} cy={12} r={9.5} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" transform="rotate(-90 12 12)" style={{ pathLength: length, opacity: arcOpacity }} />
      </g>
      <motion.circle cx={12} cy={12} r={9.5} fill="none" stroke="currentColor" strokeWidth={2} initial={false} animate={{ opacity: status === "idle" ? 0.9 : 0 }} transition={still ? { duration: 0 } : OUT} />
      <motion.circle
        cx={12}
        cy={12}
        r={10.5}
        fill="currentColor"
        initial={false}
        animate={still ? { opacity: settled ? 1 : 0 } : { opacity: settled ? 1 : 0, scale: settled ? 1 : 0.6 }}
        transition={still ? { duration: settled ? 0.12 : 0 } : settled ? { ...springs.snap, delay: 0.1 } : OUT}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />
      <motion.path d="M7.8 12.3l2.8 2.8 5.6-5.8" {...ink} {...mark(status === "success")} />
      <motion.path d="M12 7.4v5.2" {...ink} {...mark(status === "warning")} />
      <motion.path d="M12 16.3v.01" {...ink} strokeWidth={2.6} {...mark(status === "warning")} />
      <motion.path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6" {...ink} {...mark(status === "error")} />
    </svg>
  );
}

export function StatusIcon({ status = "backlog", size = 16, label, labels, className = "", ...rest }: StatusIconProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const g = GRID[size];
  const name = label === undefined ? fillLabel(t.name, { status: t[status] }) : label;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      role={name ? "img" : undefined}
      aria-hidden={name ? undefined : true}
      data-status={status}
      className={`shrink-0 ${className}`}
      {...rest}
    >
      {name && <title>{name}</title>}
      {/* No entrance on first paint; a new status turns in and draws its mark (a cross-fade with reduced motion). The sync
          states share one glyph that morphs from state to state. */}
      <AnimatePresence initial={false}>
        {isSync(status) ? (
          <motion.g key="sync" variants={fade} initial="hidden" animate="shown" exit="gone">
            <SyncGlyph status={status} size={size} still={reduce} />
          </motion.g>
        ) : (
          <motion.g
            key={status}
            variants={reduce ? fade : glyph}
            initial="hidden"
            animate="shown"
            exit="gone"
            className={TONE[status]}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
          >
            <Marks status={status} g={g} still={reduce} />
          </motion.g>
        )}
      </AnimatePresence>
    </svg>
  );
}
