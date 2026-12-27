/*!
 * Kiln · Porcelain · Timeline
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/data-display/timeline.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Paperclip } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { fillLabel } from "../../../../core/controls.js";

export type TimelineTone = "neutral" | "select" | "success" | "warning" | "danger";

export interface TimelineAttachment {
  name: string;
  /** Small text after the name, e.g. "240 KB". */
  meta?: string;
  /** 16 px icon; a paperclip by default. */
  icon?: ReactNode;
  /** Makes the chip a link. */
  href?: string;
}

export interface TimelineEvent {
  id: string;
  title: ReactNode;
  /** Shown on the right, e.g. "10:42 AM". */
  time?: string;
  /** Machine-readable time for the <time> element. */
  dateTime?: string;
  /** Events in a row with the same day share one day label ("Today", "Nov 6"). */
  day?: string;
  /** 16 px lucide icon in the dot. Without one the dot is a small filled circle. */
  icon?: ReactNode;
  /** Colours the dot; keep it neutral unless the event means something (paid, failed). */
  tone?: TimelineTone;
  body?: ReactNode;
  attachments?: TimelineAttachment[];
}

/** Every word Timeline writes itself. `{name}` slots are filled in. */
export interface TimelineLabels {
  /** "Show 3 more": the fold button while closed. */
  more: (hidden: number) => string;
  /** "Show less": the fold button while open. */
  less: string;
  /** "New: {title}": announced for an event added with a text title. */
  newEvent: string;
  /** "New: {title}, {time}": the same, with a time. */
  newEventAt: string;
  /** "2 new events": announced for events added without text titles. */
  newEvents: (count: number) => string;
}

const DEFAULT_LABELS: TimelineLabels = {
  more: (n) => `Show ${n} more`,
  less: "Show less",
  newEvent: "New: {title}",
  newEventAt: "New: {title}, {time}",
  newEvents: (count) => `${count} new ${count === 1 ? "event" : "events"}`,
};

export interface TimelineProps extends Omit<ComponentProps<"div">, "children"> {
  /** In display order, newest first or oldest first. */
  events: TimelineEvent[];
  /** Events shown before the "Show N more" fold. Leave it out to show them all. */
  visible?: number;
  /** Whether the fold is open. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Fold button text for the hidden count. Defaults to `labels.more`. */
  moreLabel?: (hidden: number) => string;
  /** Fold button text while open. Defaults to `labels.less`. */
  lessLabel?: string;
  /** Every word the timeline writes itself, e.g. `{ less: "Afficher moins", newEvent: "Nouveau : {title}" }`. */
  labels?: Partial<TimelineLabels>;
  "aria-label"?: string;
}

const spring = { type: "spring", stiffness: 420, damping: 38 } as const;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

const TONES: Record<TimelineTone, string> = {
  neutral: "bg-panel text-ink-muted shadow-control",
  select: "bg-signal-wash text-signal-ink",
  success: "bg-positive-wash text-positive-ink",
  warning: "bg-caution-wash text-caution-ink",
  danger: "bg-critical-wash text-critical-ink",
};

type Group = { day?: string; events: TimelineEvent[] };

/** Runs of events with the same day label. */
function groupByDay(events: TimelineEvent[]) {
  const groups: Group[] = [];
  for (const e of events) {
    const last = groups[groups.length - 1];
    if (last && last.day === e.day) last.events.push(e);
    else groups.push({ day: e.day, events: [e] });
  }
  return groups;
}

function Chip({ a }: { a: TimelineAttachment }) {
  const inner = (
    <>
      <span aria-hidden className="flex shrink-0 text-ink-muted [&_svg]:size-4">
        {a.icon ?? <Paperclip strokeWidth={1.5} />}
      </span>
      <span className="min-w-0 truncate text-ink">{a.name}</span>
      {a.meta && <span className="shrink-0 text-ink-muted">{a.meta}</span>}
    </>
  );
  const cls = "inline-flex h-7 max-w-full items-center gap-1.5 rounded-full bg-panel px-2.5 text-caption leading-4 shadow-control";
  return a.href ? (
    <a href={a.href} className={`${cls} transition-colors hover:bg-inset ${focusRing}`}>
      {inner}
    </a>
  ) : (
    <span className={cls}>{inner}</span>
  );
}

/** A key that stays unique when two entries share a name. */
const keyAt = (ids: string[], i: number) => `${ids[i]}\u0000${ids.slice(0, i).filter((x) => x === ids[i]).length}`;

export function Timeline({
  events,
  visible,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  moreLabel: moreLabelProp,
  lessLabel: lessLabelProp,
  labels,
  "aria-label": ariaLabel = "Activity",
  className = "",
  ...rest
}: TimelineProps) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const moreLabel = moreLabelProp ?? text.more;
  const lessLabel = lessLabelProp ?? text.less;
  const uid = useId();
  const reduce = useReduceMotion();
  const [inner, setInner] = useState(defaultExpanded);
  const expanded = expandedProp ?? inner;
  const folds = visible !== undefined && events.length > visible;
  const shown = folds && !expanded ? events.slice(0, visible) : events;
  const hidden = events.length - (visible ?? events.length);
  const groups = groupByDay(shown);
  // Keyed by day, so a new event at the top of "Today" slides in without remounting the day.
  const seen = new Map<string, number>();
  const keys = groups.map((g) => {
    const k = g.day ?? "";
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    return `${k}#${n}`;
  });
  const lastId = shown[shown.length - 1]?.id;

  // Events added after mount are read out once (string titles by name, others as a count).
  const ids = events.map((e) => e.id).join("|");
  const [known, setKnown] = useState(ids);
  const [said, setSaid] = useState("");
  if (known !== ids) {
    const before = known.split("|");
    setKnown(ids);
    const news = events.filter((e) => !before.includes(e.id));
    if (news.length) {
      const named = news.every((e) => typeof e.title === "string");
      setSaid(named ? news.map((e) => fillLabel(e.time ? text.newEventAt : text.newEvent, { title: String(e.title), time: e.time ?? "" })).join(". ") : text.newEvents(news.length));
    }
  }

  const setExpanded = (next: boolean) => {
    if (expandedProp === undefined) setInner(next);
    onExpandedChange?.(next);
  };

  // Height and fade in and out; the overflow is only clipped while it moves, so the dot's ring stays whole.
  const fold = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, height: 0, overflow: "hidden" },
        animate: { opacity: 1, height: "auto", transitionEnd: { overflow: "visible" } },
        exit: { opacity: 0, height: 0, overflow: "hidden" },
      };

  return (
    <div role="region" aria-label={ariaLabel} {...rest} className={`flex min-w-0 flex-col ${className}`}>
      <AnimatePresence initial={false}>
        {groups.map((g, gi) => (
          <motion.section key={keys[gi]} {...fold} transition={spring} aria-labelledby={g.day ? `${uid}-d${gi}` : undefined}>
            {g.day && (
              // The pill sits on the rail and hides it; the gap above and below matches the dots.
              <h3 id={`${uid}-d${gi}`} className="flex pb-3">
                <span className="inline-flex h-6 items-center rounded-full bg-tint px-2.5 text-caption font-medium leading-4 text-ink-muted">{g.day}</span>
              </h3>
            )}
            <ol className="flex flex-col">
              <AnimatePresence initial={false}>
                {g.events.map((e) => (
                  <motion.li key={e.id} {...fold} transition={spring} className="relative">
                    {e.id !== lastId && <span aria-hidden className="absolute bottom-1.5 start-[13.5px] top-[34px] w-px bg-line" />}
                    <div className={`grid grid-cols-[28px_minmax(0,1fr)] gap-3 ${e.id === lastId ? "" : "pb-5"}`}>
                      <span aria-hidden className={`grid size-7 place-items-center rounded-full [&_svg]:size-4 ${TONES[e.tone ?? "neutral"]}`}>
                        {e.icon ?? <span className="size-1.5 rounded-full bg-current" />}
                      </span>
                      <div className="min-w-0 pt-1">
                        <div className="flex min-w-0 items-start justify-between gap-3">
                          <p className="min-w-0 text-body leading-5 text-ink">{e.title}</p>
                          {e.time && (
                            <time dateTime={e.dateTime} className="shrink-0 whitespace-nowrap text-caption leading-5 tabular-nums text-ink-muted">
                              {e.time}
                            </time>
                          )}
                        </div>
                        {e.body && <div className="mt-1 text-label leading-5 text-ink-muted">{e.body}</div>}
                        {e.attachments && e.attachments.length > 0 && (
                          <div className="mt-2 flex min-w-0 flex-wrap gap-1.5">
                            {e.attachments.map((a, ai, all) => (
                              <Chip key={keyAt(all.map((x) => x.name), ai)} a={a} />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          </motion.section>
        ))}
      </AnimatePresence>
      {folds && (
        <div className="mt-4 ps-10">
          <motion.button
            type="button"
            whileTap={reduce ? undefined : { scale: 0.97 }}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-panel ps-3 pe-2.5 text-label font-medium leading-5 text-ink shadow-button dark:bg-float relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 ${focusRing}`}
          >
            {expanded ? lessLabel : moreLabel(hidden)}
            <motion.span aria-hidden animate={{ rotate: expanded ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring} className="flex text-ink-muted">
              <ChevronDown size={16} strokeWidth={1.5} />
            </motion.span>
          </motion.button>
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
