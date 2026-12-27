/*!
 * Kiln · Porcelain · Reactions
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/reactions/reactions.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; the add button opens Reaction picker's tray (Floating
 * UI, mounted through the layer host) instead of a Radix popover; the count rolls with Kiln's label roll; a `size` axis
 * for dense rows such as comments; options default to Reaction picker's set; the toggle is a shared pure helper; Kiln's
 * motion tokens and reduced-motion hook. The hover tips are left out: each pill is named for screen readers, and the
 * tray's caption names every reaction.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from "react";
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue, type AnimationPlaybackControls, type Transition } from "motion/react";
import { SmilePlus, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { socialToggleReaction } from "../../../../core/social.js";
import { MicroActionsRoll } from "../../../../core/micro-actions.js";
import { REACTION_PICKER_OPTIONS, ReactionPickerGlyph, ReactionPickerTray, type ReactionPickerOption } from "./reaction-picker.js";

/** One reaction under a post: which option, how many people chose it, and whether the viewer is one of them. */
export interface ReactionsEntry {
  /** The option's id, e.g. "love". */
  id: string;
  /** Everyone who chose it, the viewer included, e.g. 3. A count of 0 leaves the bar. */
  count: number;
  /** The viewer chose it: the pill is pressed and takes the accent. */
  reacted: boolean;
}

/** What one press changed: the reaction and whether the viewer now has it. */
export interface ReactionsChange {
  id: string;
  reacted: boolean;
}

export type ReactionsSize = "sm" | "md";

export interface ReactionsProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** Every reaction the picker offers, in order, e.g. `[{ id: "ship", label: "Ship it", icon: "🚀" }]`. Defaults to
   *  Reaction picker's like, love, haha, fire and party. */
  options?: ReactionPickerOption[];
  /** The reactions so far, for controlled use. Pills keep this order. */
  value?: ReactionsEntry[];
  /** The starting reactions when uncontrolled, e.g. `[{ id: "love", count: 3, reacted: true }]`. */
  defaultValue?: ReactionsEntry[];
  /** Called with the next list and the change that made it, e.g. `(next, { id, reacted }) => save(id, reacted)`. */
  onValueChange?: (next: ReactionsEntry[], change: ReactionsChange) => void;
  /** 28 px pills for dense rows such as comments, or 32 px. */
  size?: ReactionsSize;
  /** Where the picker opens; it flips when there is no room. */
  side?: "top" | "bottom";
  /** Names the bar, e.g. "Reactions to the rye loaf". Default `labels.group`. */
  "aria-label"?: string;
  /** Formats the counts, e.g. "de-DE" for 1.284 (default "en-US"). */
  locale?: string;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<ReactionsLabels>;
}

/** Every word the bar reads out. `{reaction}` and `{count}` are filled in. */
export const reactionsLabels = {
  /** Names the bar. */
  group: "Reactions",
  /** Names the add button. */
  add: "Add reaction",
  /** Names a pill. */
  pillOne: "{reaction}, {count} reaction",
  pillOther: "{reaction}, {count} reactions",
  /** Added to a pill's name when the viewer is among them. */
  yours: ", including yours",
  /** Read out after a press. */
  addedOne: "Added {reaction}. {count} reaction.",
  addedOther: "Added {reaction}. {count} reactions.",
  removedOne: "Removed {reaction}. {count} reaction.",
  removedOther: "Removed {reaction}. {count} reactions.",
  removedAll: "Removed {reaction}.",
};

export type ReactionsLabels = typeof reactionsLabels;

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));

/** Follows the natural size of `content` on one axis: after `key` changes the size springs to it; any other resize
 *  (a late font, a reflow) jumps, so nothing wobbles on load. */
function useFollowSize(content: RefObject<HTMLElement | null>, key: string, reduce: boolean, transition: Transition) {
  const size = useMotionValue<number | "auto">("auto");
  const lastKey = useRef(key);
  const armedUntil = useRef(0);
  useLayoutEffect(() => {
    if (lastKey.current === key) return;
    lastKey.current = key;
    armedUntil.current = performance.now() + 700;
  }, [key]);
  useEffect(() => {
    const node = content.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    let measured = false;
    let sizing: AnimationPlaybackControls | undefined;
    // Border-box sizes ignore transforms, so a pill that is still scaling in reports its real size.
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight;
      sizing?.stop();
      if (!measured || reduce || performance.now() > armedUntil.current) {
        measured = true;
        size.jump(next);
        return;
      }
      sizing = animate(size, next, transition);
    });
    observer.observe(node, { box: "border-box" });
    return () => {
      observer.disconnect();
      sizing?.stop();
    };
  }, [content, reduce, size, transition]);
  return size;
}

/** A glyph that kicks on each new reaction: it starts at rest with velocity, overshoots and settles, and a quick second
 *  press adds to the motion instead of restarting it. */
function KickGlyph({ option, pop, reduce, size }: { option: ReactionPickerOption; pop: number; reduce: boolean; size: 16 | 20 }) {
  const scale = useMotionValue(1);
  const rotate = useMotionValue(0);
  const seen = useRef(0);
  useEffect(() => {
    if (pop <= seen.current) return;
    seen.current = pop;
    if (reduce) return;
    const kick = { type: "spring", stiffness: 420, damping: 39 } as const;
    animate(scale, 1, { ...kick, velocity: scale.getVelocity() + 11 });
    animate(rotate, 0, { ...kick, velocity: rotate.getVelocity() - 420 });
  }, [pop, reduce, rotate, scale]);
  useEffect(
    () => () => {
      scale.stop();
      rotate.stop();
    },
    [rotate, scale],
  );
  return (
    <motion.span aria-hidden className="inline-grid" style={{ scale, rotate }}>
      <ReactionPickerGlyph icon={option.icon} size={size} />
    </motion.span>
  );
}

const PILL_IN = { opacity: 0, scale: 0.5 };
const PILL_OUT = { opacity: 0, scale: 0.6, transition: { duration: durations.fast, ease: easings.out } };
const REST = { opacity: 1, scale: 1 };

/**
 * A reaction bar for comments, posts and release notes, as in Slack or GitHub. Each pill shows one reaction and how many
 * people chose it, the viewer's own in the accent; pressing a pill adds or takes back the viewer's reaction, and the add
 * button opens a tray of every reaction. New pills pop in, counts roll, and the bar's height follows when it wraps.
 */
export function Reactions({
  options = REACTION_PICKER_OPTIONS,
  value,
  defaultValue = [],
  onValueChange,
  size = "md",
  side = "top",
  "aria-label": ariaLabel,
  locale = "en-US",
  labels,
  className = "",
  style,
  ...rest
}: ReactionsProps) {
  const text = { ...reactionsLabels, ...labels };
  const name = ariaLabel ?? text.group;
  const formatCount = (n: number) => new Intl.NumberFormat(locale).format(n);
  const reduce = useReduceMotion();
  const [list, setList] = useControllableState(value, defaultValue);
  const [pops, setPops] = useState<Record<string, number>>({});
  const [said, setSaid] = useState("");
  const [open, setOpen] = useState(false);
  const trayId = useId();
  const bar = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const refocus = useRef<string | null>(null);
  const byId = new Map(options.map((option) => [option.id, option]));
  const shown = list.filter((reaction) => reaction.count > 0 && byId.has(reaction.id));
  const sm = size === "sm";
  // Wrapping onto a new row changes the bar's height; the height follows on a spring instead of shoving what is below.
  const height = useFollowSize(bar, shown.map((reaction) => `${reaction.id}${reaction.count}`).join(), reduce, springs.glide);

  // A pill that leaves while focused hands focus to its neighbour, or to the add button.
  useLayoutEffect(() => {
    const target = refocus.current;
    if (!target) return;
    refocus.current = null;
    const next = target === "add" ? add.current : bar.current?.querySelector<HTMLElement>(`[data-reaction="${CSS.escape(target)}"]`);
    next?.focus({ preventScroll: true });
  });

  const toggle = (id: string) => {
    const option = byId.get(id);
    if (!option) return;
    const { next, reacted, count } = socialToggleReaction(list, id);
    if (count === 0) {
      const pill = bar.current?.querySelector(`[data-reaction="${CSS.escape(id)}"]`);
      if (pill && pill === document.activeElement) {
        const index = shown.findIndex((reaction) => reaction.id === id);
        refocus.current = shown[index + 1]?.id ?? shown[index - 1]?.id ?? "add";
      }
    }
    if (reacted) setPops((was) => ({ ...was, [id]: (was[id] ?? 0) + 1 }));
    setList(next);
    const values = { reaction: option.label, count: formatCount(count) };
    const line = fill(reacted ? (count === 1 ? text.addedOne : text.addedOther) : !count ? text.removedAll : count === 1 ? text.removedOne : text.removedOther, values);
    // A trailing space tells the same line apart, so it is read again.
    setSaid((was) => line + (was.endsWith(" ") ? "" : " "));
    onValueChange?.(next, { id, reacted });
  };

  return (
    <motion.div {...rest} className={`relative min-w-0 ${className}`} style={{ ...style, height }}>
      <div ref={bar} role="group" aria-label={name} className={`relative flex flex-wrap items-center ${sm ? "gap-1" : "gap-1.5"}`}>
        <LayoutGroup>
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((reaction) => {
              const option = byId.get(reaction.id)!;
              return (
                <motion.button
                  key={reaction.id}
                  layout="position"
                  type="button"
                  data-reaction={reaction.id}
                  aria-pressed={reaction.reacted}
                  aria-label={fill(reaction.count === 1 ? text.pillOne : text.pillOther, { reaction: option.label, count: formatCount(reaction.count) }) + (reaction.reacted ? text.yours : "")}
                  onClick={() => toggle(reaction.id)}
                  initial={reduce ? { opacity: 0 } : PILL_IN}
                  animate={REST}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : PILL_OUT}
                  whileTap={reduce ? undefined : { scale: 0.96 }}
                  transition={reduce ? { duration: durations.fast, layout: { duration: 0 } } : { layout: springs.glide, scale: springs.snap, opacity: { duration: durations.fast } }}
                  className={`relative inline-flex shrink-0 select-none items-center rounded-full font-medium tabular-nums transition-[background-color,color,box-shadow] duration-150 ${focusRing} ${
                    sm ? "h-7 gap-1 ps-1.5 pe-2 text-caption" : "h-8 gap-1.5 ps-2 pe-2.5 text-label"
                  } ${
                    reaction.reacted
                      ? "bg-signal-wash text-signal-ink ring-1 ring-inset ring-signal/40 hover:ring-signal/70 [&_svg]:fill-signal/20"
                      : "bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] hover:bg-tint hover:text-ink dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)]"
                  }`}
                >
                  <KickGlyph option={option} pop={pops[reaction.id] ?? 0} reduce={reduce} size={16} />
                  <MicroActionsRoll text={formatCount(reaction.count)} align="end" reduce={reduce} />
                </motion.button>
              );
            })}
          </AnimatePresence>
          {/* The add button anchors the tray, so it answers a press with colour and never scales. */}
          <motion.button
            ref={add}
            layout="position"
            transition={reduce ? { layout: { duration: 0 } } : { layout: springs.glide }}
            type="button"
            aria-label={text.add}
            aria-expanded={open}
            aria-controls={open ? trayId : undefined}
            data-state={open ? "open" : "closed"}
            onClick={() => setOpen(!open)}
            onKeyDown={(event) => {
              if (event.key !== (side === "top" ? "ArrowUp" : "ArrowDown") || open) return;
              event.preventDefault();
              setOpen(true);
            }}
            className={`relative inline-grid shrink-0 select-none place-items-center rounded-full bg-panel text-ink-muted shadow-[0_0_0_1px_var(--kiln-line-soft)] transition-[background-color,color] duration-150 hover:bg-tint hover:text-ink data-[state=open]:bg-tint data-[state=open]:text-ink dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)] ${focusRing} ${
              sm ? "h-7 w-8" : "h-8 w-9"
            }`}
          >
            <span aria-hidden className="grid size-4 place-items-center">
              <AnimatePresence initial={false}>
                <motion.span
                  key={open ? "close" : "add"}
                  className="col-start-1 row-start-1 grid place-items-center"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                  animate={REST}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6, transition: { duration: durations.fast } }}
                  transition={reduce ? { duration: durations.fast } : springs.snap}
                >
                  {open ? <X className="size-4" strokeWidth={1.75} /> : <SmilePlus className="size-4" strokeWidth={1.75} />}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.button>
        </LayoutGroup>
      </div>
      <ReactionPickerTray
        id={trayId}
        open={open}
        onOpenChange={setOpen}
        anchor={add}
        options={options}
        isChosen={(id) => shown.some((reaction) => reaction.id === id && reaction.reacted)}
        side={side}
        label={name}
        onPick={(option) => {
          setOpen(false);
          add.current?.focus({ preventScroll: true });
          toggle(option.id);
        }}
      />
      <span className="sr-only" role="status">
        {said}
      </span>
    </motion.div>
  );
}
