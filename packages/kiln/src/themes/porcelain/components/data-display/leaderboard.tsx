/*!
 * Kiln · Porcelain · Leaderboard
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/data-display/leaderboard.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, animate, motion } from "motion/react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export interface LeaderboardRow {
  id: string;
  name: string;
  /** Photo URL; without one the first letter shows. */
  avatar?: string;
  /** Under the name, e.g. "Enterprise · West". */
  meta?: string;
  score: number;
  /** Places moved since the last period: 2 is up two, -1 down one, 0 the same. Left out, no arrow. */
  delta?: number;
}

export interface LeaderboardPeriod {
  id: string;
  /** Segmented control text, e.g. "Week". */
  label: string;
  /** In any order; ranked by score, high to low. */
  rows: LeaderboardRow[];
}

/** Every string the leaderboard writes itself. `{rank}`, `{name}` and the rest are filled in. */
export interface LeaderboardLabels {
  /** "Leaderboard": the card's name when it has no title. */
  title: string;
  /** "You": the pill on your row. */
  you: string;
  /** "Rank {rank}" */
  rank: string;
  /** "up {count}": a row that climbed. */
  up: string;
  /** "down {count}": a row that fell. */
  down: string;
  /** "no change" */
  same: string;
  /** "{period}: {name} leads with {score}.": announced when the period changes. */
  leads: string;
  /** "Your rank: {rank}.": announced after `leads`. */
  yourRank: string;
  /** "Your rank: {rank}. Scroll to your row.": the pinned row's button. */
  jumpToYou: string;
  /** "Period": the period switch. */
  period: string;
}

export const leaderboardLabels: LeaderboardLabels = {
  title: "Leaderboard",
  you: "You",
  rank: "Rank {rank}",
  up: "up {count}",
  down: "down {count}",
  same: "no change",
  leads: "{period}: {name} leads with {score}.",
  yourRank: "Your rank: {rank}.",
  jumpToYou: "Your rank: {rank}. Scroll to your row.",
  period: "Period",
};

export interface LeaderboardProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** One or more periods; with more than one a segmented control switches them and the rows re-order. */
  periods: LeaderboardPeriod[];
  period?: string;
  defaultPeriod?: string;
  onPeriodChange?: (id: string) => void;
  /** Your row's id: it gets a "You" pill and stays pinned to the edge while it is scrolled out of view. */
  you?: string;
  /** Card title, e.g. "Top reps". */
  title?: string;
  /** Under the title, e.g. "Deals closed · this quarter". */
  description?: string;
  /** Formats the scores (default `locale`'s grouping, e.g. 1,284). */
  format?: (value: number) => string;
  /** BCP 47 locale for the scores and ranks, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replace any built-in string, e.g. for another language. */
  labels?: Partial<LeaderboardLabels>;
  /** Read after each score by screen readers, e.g. "deals". */
  scoreLabel?: string;
  /** The list scrolls past this height in px (default 336, about seven rows). */
  maxHeight?: number;
}

const ease = [0.22, 1, 0.36, 1] as const;
const spring = springs.glide;
// Rows re-order on a stiffer, near-critically damped spring, so rows crossing each other overlap only briefly.
const glide = { type: "spring", stiffness: 600, damping: 46 } as const;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
/** The top three: mono medals, darkest first. */
const MEDAL = [
  "bg-ink text-panel",
  "bg-[color-mix(in_srgb,var(--kiln-ink)_48%,var(--kiln-panel))] text-panel",
  "bg-[color-mix(in_srgb,var(--kiln-ink)_16%,var(--kiln-panel))] text-ink",
];

/** Counts from the last shown number to the new one. */
function Rolling({ value, format, reduce }: { value: number; format: (v: number) => string; reduce: boolean }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const controls = animate(from.current, value, {
      duration: reduce ? 0 : 0.6,
      ease,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, reduce]);
  return <>{format(shown)}</>;
}

function Avatar({ row }: { row: LeaderboardRow }) {
  return row.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={row.avatar} alt="" draggable={false} className="size-7 shrink-0 rounded-full object-cover @[360px]:size-8 @max-[340px]:size-6" />
  ) : (
    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-tint text-label font-medium text-ink @[360px]:size-8 @max-[340px]:size-6 @max-[340px]:text-caption">
      {row.name.trim()[0]?.toUpperCase()}
    </span>
  );
}

function Delta({ value, text }: { value?: number; text: LeaderboardLabels }) {
  if (value === undefined) return null;
  const Icon = value > 0 ? ArrowUp : value < 0 ? ArrowDown : Minus;
  const tone = value > 0 ? "text-positive-ink" : value < 0 ? "text-critical-ink" : "text-ink-faint";
  return (
    // Narrow cards keep the faces and drop the delta number (the arrow and the sr-only text stay).
    <span className={`inline-flex w-8 shrink-0 items-center justify-end @[360px]:w-9 @max-[340px]:w-3.5 gap-0.5 text-caption font-medium leading-4 tabular-nums ${tone}`}>
      <Icon size={14} strokeWidth={1.75} aria-hidden />
      {value !== 0 && <span className="@max-[340px]:hidden">{Math.abs(value)}</span>}
      <span className="sr-only">, {value > 0 ? fillLabel(text.up, { count: value }) : value < 0 ? fillLabel(text.down, { count: -value }) : text.same}</span>
    </span>
  );
}

function RankBadge({ rank, children }: { rank: number; children?: ReactNode }) {
  return (
    <span className={`grid size-6 shrink-0 place-items-center rounded-full text-caption font-medium leading-4 tabular-nums ${rank <= 3 ? MEDAL[rank - 1] : "text-ink-muted"}`}>
      {children ?? rank}
    </span>
  );
}

/** One row's content; the list row and the pinned copy share it. In the list the visible rank is a static column
 * (see `Leaderboard`), so ranks don't ride along while the rows re-order; the row keeps a spacer and the sr-only rank. */
function RowBody({ row, rank, you, format, scoreLabel, reduce, text, rankColumn = false }: { row: LeaderboardRow; rank: number; you: boolean; format: (v: number) => string; scoreLabel?: string; reduce: boolean; text: LeaderboardLabels; rankColumn?: boolean }) {
  return (
    <>
      {rankColumn ? (
        <span className="size-6 shrink-0">
          <span className="sr-only">{fillLabel(text.rank, { rank })}</span>
        </span>
      ) : (
        <RankBadge rank={rank}>
          <span className="sr-only">{fillLabel(text.rank, { rank })}</span>
          <span aria-hidden>{rank}</span>
        </RankBadge>
      )}
      <Avatar row={row} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-body font-medium leading-5 text-ink">{row.name}</span>
          {you && <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-tint px-2 text-caption font-medium leading-4 text-ink">{text.you}</span>}
        </span>
        {row.meta && <span className="truncate text-caption leading-4 text-ink-muted">{row.meta}</span>}
      </span>
      <span className={`shrink-0 text-end text-body leading-5 tabular-nums ${rank <= 3 ? "font-medium text-ink" : "text-ink"}`}>
        <Rolling value={row.score} format={format} reduce={reduce} />
        {scoreLabel && <span className="sr-only"> {scoreLabel}</span>}
      </span>
      <Delta value={row.delta} text={text} />
    </>
  );
}

export function Leaderboard({
  periods,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  you,
  title,
  description,
  format: formatProp,
  locale = "en-US",
  labels,
  scoreLabel,
  maxHeight = 336,
  className = "",
  ...rest
}: LeaderboardProps) {
  const cardSkin = useSkin("card", "raised");
  const text = { ...leaderboardLabels, ...labels };
  const numbers = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);
  const format = formatProp ?? ((v: number) => numbers.format(Math.round(v)));
  const uid = useId().replace(/[^\w-]/g, "");
  const reduce = useReduceMotion();
  const [ownPeriod, setOwnPeriod] = useState(defaultPeriod ?? periods[0]?.id);
  const current = periods.find((p) => p.id === (periodProp ?? ownPeriod)) ?? periods[0];
  const pick = (id: string) => {
    if (periodProp === undefined) setOwnPeriod(id);
    onPeriodChange?.(id);
  };

  const ranked = current.rows.map((row, i) => ({ row, i })).sort((a, b) => b.row.score - a.row.score || a.i - b.i).map((d) => d.row);
  const yourIndex = you ? ranked.findIndex((r) => r.id === you) : -1;

  // A period change re-ranks the list: say who leads now (and your rank), not the whole list.
  const [said, setSaid] = useState("");
  const [seenPeriod, setSeenPeriod] = useState(current.id);
  if (seenPeriod !== current.id) {
    setSeenPeriod(current.id);
    const lead = ranked[0];
    setSaid(lead ? `${fillLabel(text.leads, { period: current.label, name: lead.name, score: format(lead.score) })}${yourIndex >= 0 ? ` ${fillLabel(text.yourRank, { rank: yourIndex + 1 })}` : ""}` : current.label);
  }

  // Your row pins to the top or bottom edge while it is out of the list's view.
  const scrollRef = useRef<HTMLDivElement>(null);
  const yourRef = useRef<HTMLLIElement>(null);
  const [pin, setPin] = useState<"top" | "bottom" | null>(null);
  useEffect(() => {
    const root = scrollRef.current;
    const el = yourRef.current;
    if (!root || !el) {
      setPin(null);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.98) return setPin(null);
        const top = entry.rootBounds?.top ?? root.getBoundingClientRect().top;
        setPin(entry.boundingClientRect.top < top ? "top" : "bottom");
      },
      { root, threshold: [0, 0.5, 0.98, 1] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [you, yourIndex, current.id]);

  const jump = () => yourRef.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });

  return (
    <div {...cardSkin?.host} {...rest} className={`@container w-full min-w-0 rounded-panel bg-panel p-5 shadow-resting ${className}`}>
      {cardSkin?.layer}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 truncate text-label leading-5 text-ink-muted">{description}</p>}
        </div>
        {periods.length > 1 && (
          <div role="radiogroup" aria-label={text.period} className="flex shrink-0 items-center gap-1">
            {periods.map((p, i) => {
              const on = p.id === current.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  data-id={p.id}
                  onClick={() => pick(p.id)}
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                    e.preventDefault();
                    const forward = getComputedStyle(e.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
                    const next = periods[(i + (e.key === forward ? 1 : periods.length - 1)) % periods.length];
                    pick(next.id);
                    (e.currentTarget.parentElement?.querySelector(`[data-id="${CSS.escape(next.id)}"]`) as HTMLElement | null)?.focus();
                  }}
                  className={`relative h-7 min-w-11 rounded-full px-3 text-label font-medium leading-5 transition-colors duration-150 ${ring} ${
                    on ? "text-signal-ink" : "text-ink-muted hover:bg-[color-mix(in_srgb,var(--kiln-ink)_5%,transparent)] hover:text-ink"
                  }`}
                >
                  {on && <motion.span layoutId={`${uid}-period`} transition={reduce ? { duration: 0 } : spring} className="absolute inset-0 rounded-full bg-signal-wash" />}
                  <span className="relative z-[1]">{p.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative -mx-2 mt-3">
        <motion.div
          ref={scrollRef}
          layoutScroll
          tabIndex={0}
          role="region"
          aria-label={`${title ?? text.title}, ${current.label}`}
          className={`overflow-y-auto overscroll-contain rounded-control-sm px-2 py-1 [scrollbar-width:thin] ${ring}`}
          style={{ maxHeight }}
        >
          <ol className="relative flex flex-col">
            {ranked.map((row, i) => {
              const mine = row.id === you;
              return (
                <motion.li
                  key={row.id}
                  ref={mine ? yourRef : undefined}
                  layout={reduce ? false : "position"}
                  transition={glide}
                  aria-current={mine ? "true" : undefined}
                  className={`relative flex h-12 items-center gap-2 rounded-control-sm px-2 @[360px]:gap-3 ${mine ? "bg-inset" : ""}`}
                >
                  <RowBody row={row} rank={i + 1} you={mine} format={format} scoreLabel={scoreLabel} reduce={reduce} text={text} rankColumn />
                </motion.li>
              );
            })}
            {/* The ranks stay put while the rows glide to their new places. */}
            <li aria-hidden className="pointer-events-none absolute start-2 top-0 flex flex-col">
              {ranked.map((_, i) => (
                <span key={i} className="flex h-12 items-center">
                  <RankBadge rank={i + 1} />
                </span>
              ))}
            </li>
          </ol>
        </motion.div>

        <AnimatePresence>
          {pin && yourIndex >= 0 && (
            <motion.button
              key="pin"
              type="button"
              onClick={jump}
              aria-label={fillLabel(text.jumpToYou, { rank: yourIndex + 1 })}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: pin === "top" ? -8 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: pin === "top" ? -8 : 8 }}
              transition={spring}
              whileTap={reduce ? undefined : { scale: 0.98 }}
              className={`absolute inset-x-2 z-10 flex h-12 items-center gap-2 rounded-control-sm @[360px]:gap-3 bg-panel px-2 text-start shadow-floating ${pin === "top" ? "top-1" : "bottom-1"} ${ring}`}
            >
              <RowBody row={ranked[yourIndex]} rank={yourIndex + 1} you format={format} scoreLabel={scoreLabel} reduce={reduce} text={text} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
