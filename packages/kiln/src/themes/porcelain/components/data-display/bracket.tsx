/*!
 * Kiln · Porcelain · Bracket
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/knockout-bracket.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/knockout-wheel.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: the bracket and the wheel are one component with a `layout` prop and one data shape; tokens and
 * utilities instead of the hard-coded classes; Kiln's API (round / defaultRound / onRoundChange for the first round
 * shown, title, label); match cards built from Kiln's Avatar and Badge, and the paging buttons from IconButton; as many
 * columns as fit the width, down to one on a phone, with cards that stretch to fill it; no flags from a CDN (a team
 * takes your own logo URL, or shows its initial); the winner is said, not only drawn; the wheel's marks are sized to
 * the room on their ring and its initials never drop under 12 px; one roving tab stop on the wheel, with arrow keys
 * that follow the tree, a caption that shows on hover, focus and tap, and a tap elsewhere to let go; the shared
 * reduced-motion hook and motion tokens. The i18n messages became plain sentence-case copy.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { motion, useInView } from "motion/react";
import { ChevronLeft, ChevronRight, Shield, Trophy } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { fillLabel } from "../../../../core/controls.js";
import {
  bracketCentres,
  bracketChampionPath,
  bracketWheel,
  bracketWheelStep,
  flowInitials,
  useFlowWidth,
  type BracketWheelNode,
} from "../../../../core/charts-flow.js";
import { IconButton } from "../actions/icon-button.js";
import { Avatar } from "./avatar.js";
import { Badge } from "../feedback/badge.js";

export interface BracketTeam {
  /** The team's or player's name, e.g. "Harbour City". */
  name: string;
  /** A square image URL for its crest or photo, e.g. "/crests/harbour-city.svg". Without one it shows its initial. */
  logo?: string;
}

export interface BracketSide {
  /** The team on this side, or null while the slot is still to be decided. */
  team: BracketTeam | null;
  /** Goals or points, e.g. 2. Leave it out or null for a match not played yet. */
  score?: number | null;
  /** The shootout score, shown after the score as 1 (4), e.g. 4. */
  penalties?: number | null;
}

export interface BracketMatch {
  /** A unique key for the match, e.g. "qf-2". */
  id: string;
  /** The side on the card's top row. Fed by match `2k` of the round before. */
  home: BracketSide;
  /** The side on the card's bottom row. Fed by match `2k + 1` of the round before. */
  away: BracketSide;
  /** The side that went through; the other dims. Unset while undecided. */
  winner?: "home" | "away";
  /** The day, already formatted, e.g. "Sat, 11 Jul". */
  date?: string;
  /** The time, already formatted, shown after the date, e.g. "19:45". */
  time?: string;
  /** "finished" or "upcoming". Leave it out and a match with a winner counts as finished. */
  status?: "finished" | "upcoming";
  /** Replaces the derived result chip ("FT", "FT (P)"), e.g. "AET", "Bo5" or "Walkover". */
  badge?: string;
}

export interface BracketRound {
  /** The round's name, over its column and in spoken labels, e.g. "Quarter-finals". */
  name: string;
  /** Its matches, top to bottom: half as many as the round before. */
  matches: BracketMatch[];
}

/** What a match is as screen readers hear it, for `BracketLabels.match`. */
export interface BracketMatchWords {
  /** The round's name, e.g. "Quarter-finals". */
  round: string;
  /** The home side with its score, from `labels.score` or `labels.scoreWithPenalties`. */
  home: string;
  /** The away side with its score. */
  away: string;
  /** True once the match is played. */
  finished: boolean;
  /** The day and time of a match not played yet, e.g. "Sat, 11 Jul, 19:45". */
  when?: string;
  /** The name of the side that went through. */
  winner?: string;
}

/** Every word Bracket writes itself. `{name}` slots are filled in. */
export interface BracketLabels {
  /** "Tournament bracket": the bracket's name when it has no `label` or `title`. */
  bracket: string;
  /** "No matches yet": shown when there are no rounds. */
  noMatches: string;
  /** "TBD": a slot still to be decided, on a card or in the wheel's caption. */
  tbd: string;
  /** "To be decided": the same slot, as screen readers hear it. */
  toBeDecided: string;
  /** "FT": the chip on a finished match. */
  fullTime: string;
  /** "FT (P)": the chip on a match decided on penalties. */
  fullTimePenalties: string;
  /** "{team} {score}": a side with its score, spoken. */
  score: string;
  /** "{team} {score} ({penalties} on penalties)": a side with its score and shootout score, spoken. */
  scoreWithPenalties: string;
  /** A whole match, spoken: "Final: Roma 2 and San Marzano 1, Roma won" or "Final: Roma versus San Marzano, Sat, 11 Jul". */
  match: (match: BracketMatchWords) => string;
  /** "Previous round" */
  previousRound: string;
  /** "Next round" */
  nextRound: string;
  /** "Showing {rounds}": announced after paging; `{rounds}` is the list of round names shown. */
  showing: string;
  /** "{name}, won by {team}": the wheel's name once there is a champion. */
  wonBy: string;
  /** "{name}: matches": the wheel's group of marks. */
  matches: string;
  /** "{team}, {round}": a mark on the wheel's rim. */
  entrant: string;
  /** "{round} · {home} v {away}": the wheel's caption for a match not played yet. */
  shortMatch: string;
  /** "{round} · {home} v {away} · {homeScore}–{awayScore}": the wheel's caption for a played match. */
  shortMatchScore: string;
  /** "{round} · {home} v {away} · {homeScore}–{awayScore} ({homePenalties}–{awayPenalties} pens)": decided on penalties. */
  shortMatchPenalties: string;
}

const DEFAULT_LABELS: BracketLabels = {
  bracket: "Tournament bracket",
  noMatches: "No matches yet",
  tbd: "TBD",
  toBeDecided: "To be decided",
  fullTime: "FT",
  fullTimePenalties: "FT (P)",
  score: "{team} {score}",
  scoreWithPenalties: "{team} {score} ({penalties} on penalties)",
  match: ({ round, home, away, finished, when, winner }) => `${round}: ${home} ${finished ? "and" : "versus"} ${away}${when ? `, ${when}` : ""}${winner ? `, ${winner} won` : ""}`,
  previousRound: "Previous round",
  nextRound: "Next round",
  showing: "Showing {rounds}",
  wonBy: "{name}, won by {team}",
  matches: "{name}: matches",
  entrant: "{team}, {round}",
  shortMatch: "{round} · {home} v {away}",
  shortMatchScore: "{round} · {home} v {away} · {homeScore}–{awayScore}",
  shortMatchPenalties: "{round} · {home} v {away} · {homeScore}–{awayScore} ({homePenalties}–{awayPenalties} pens)",
};

export interface BracketProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /**
   * The whole draw, widest round first. Each round holds half the matches of the one before (16, 8, 4, 2, 1), and
   * `rounds[r].matches[k]` is fed by matches `2k` and `2k + 1` of the round before it.
   */
  rounds: BracketRound[];
  /** "rounds" draws columns of match cards you page through; "radial" draws the draw as a wheel around the final (default "rounds"). */
  layout?: "rounds" | "radial";
  /** The first round shown, by index (controlled): the leftmost column, or the wheel's rim. */
  round?: number;
  /** The first round shown at first, by index (uncontrolled; default 0). */
  defaultRound?: number;
  /** Called with the new first round when someone pages through the rounds. */
  onRoundChange?: (round: number) => void;
  /** The third-place play-off, drawn under the bracket (rounds layout only). */
  thirdPlace?: BracketMatch;
  /** The heading over `thirdPlace` (default "Third place play-off"). */
  thirdPlaceLabel?: string;
  /** Names the bracket for screen readers, e.g. "Spring cup, knockout stage". Defaults to the title. */
  label?: string;
  /** Heading above the bracket, e.g. "Spring cup". */
  title?: string;
  /** Line under the title, e.g. "Knockout stage · 16 teams". */
  description?: string;
  /** Every word the bracket writes itself, e.g. `{ tbd: "À définir", previousRound: "Tour précédent" }`. */
  labels?: Partial<BracketLabels>;
  /** The language lists of round names are joined in, e.g. "fr-FR" (default "en-US"). */
  locale?: string;
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const isFinished = (m: BracketMatch) => (m.status ? m.status === "finished" : m.winner != null);
const sideText = (s: BracketSide, text: BracketLabels) => {
  const team = s.team?.name ?? text.toBeDecided;
  if (s.score == null) return team;
  return s.penalties != null ? fillLabel(text.scoreWithPenalties, { team, score: s.score, penalties: s.penalties }) : fillLabel(text.score, { team, score: s.score });
};
/** A match as screen readers hear it: the round, both sides with their scores, when, and who went through. */
function matchText(round: string, m: BracketMatch, text: BracketLabels) {
  const finished = isFinished(m);
  const when = finished ? "" : [m.date, m.time].filter(Boolean).join(", ");
  const winner = m.winner ? m[m.winner].team?.name : undefined;
  return text.match({ round, home: sideText(m.home, text), away: sideText(m.away, text), finished, when: when || undefined, winner });
}

/** A knockout tournament: columns of match cards joined round by round, or the same draw as a wheel around the final. */
export function Bracket({
  rounds,
  layout = "rounds",
  round: roundProp,
  defaultRound = 0,
  onRoundChange,
  thirdPlace,
  thirdPlaceLabel = "Third place play-off",
  label,
  title,
  description,
  labels,
  locale = "en-US",
  className = "",
  ...rest
}: BracketProps) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const name = label ?? title ?? text.bracket;
  const [round, setRound] = useControllableState<number>(roundProp, defaultRound, onRoundChange);
  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col gap-4 ${className}`}>
      {(title || description) && (
        <div className="min-w-0">
          {title && <p className="truncate text-body-lg font-medium leading-5 tracking-[-0.01em] text-ink">{title}</p>}
          {description && <p className="mt-0.5 text-label leading-5 text-ink-muted">{description}</p>}
        </div>
      )}
      {rounds.length === 0 ? (
        <p className="grid min-h-32 place-items-center text-label text-ink-muted">{text.noMatches}</p>
      ) : layout === "radial" ? (
        <BracketWheel rounds={rounds} start={clamp(round, 0, rounds.length - 1)} name={name} text={text} />
      ) : (
        <BracketRounds rounds={rounds} round={round} setRound={setRound} thirdPlace={thirdPlace} thirdPlaceLabel={thirdPlaceLabel} name={name} text={text} locale={locale} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Rounds                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

// Every later match sits at the midpoint of its two feeders, so the card height drives the whole layout.
const CARD_MIN = 208;
const CARD_MAX = 272;
const CARD_H = 114;
const GAP_X = 40;
const POCKET = 20;
const GAP_Y = 16;
const ROW = CARD_H + GAP_Y;
const HEADER_H = 40;
const PAD_X = 8;
const PAD_Y = 8;

function BracketRounds({
  rounds,
  round,
  setRound,
  thirdPlace,
  thirdPlaceLabel,
  name,
  text,
  locale,
}: {
  rounds: BracketRound[];
  round: number;
  setRound: (r: number) => void;
  thirdPlace?: BracketMatch;
  thirdPlaceLabel: string;
  name: string;
  text: BracketLabels;
  locale: string;
}) {
  const reduce = useReduceMotion();
  const [boxRef, width] = useFlowWidth(820);
  // As many columns as fit, up to three, with cards stretched to fill the width.
  const cols = clamp(Math.floor((width - 2 * PAD_X + GAP_X) / (CARD_MIN + GAP_X)), 1, Math.min(3, rounds.length));
  const cardW = clamp((width - 2 * PAD_X - (cols - 1) * GAP_X) / cols, Math.min(CARD_MIN, Math.max(160, width - 2 * PAD_X)), CARD_MAX);
  const colW = cardW + GAP_X;
  const stageW = cols * cardW + (cols - 1) * GAP_X + 2 * PAD_X;
  // Paging stops once the final reaches the last column.
  const maxPage = Math.max(0, rounds.length - cols);
  const page = clamp(round, 0, maxPage);
  const colX = (r: number) => PAD_X + (r - page) * colW;
  const inWindow = (r: number) => r >= page && r < page + cols;
  const transition = reduce ? { duration: 0 } : { ...springs.glide, opacity: { duration: durations.slow, ease: easings.out } };

  const centres = useMemo(() => bracketCentres(rounds.map((r) => r.matches.length), page, ROW, PAD_Y + CARD_H / 2), [rounds, page]);
  const connectors = rounds.slice(1).flatMap((r, i) =>
    r.matches.map((_, k) => {
      const top = centres[i][2 * k] ?? centres[i + 1][k];
      const bottom = centres[i][2 * k + 1] ?? top;
      return { key: `${i + 1}-${k}`, x: i, y: top, h: Math.max(0, bottom - top), visible: inWindow(i) && inWindow(i + 1) };
    }),
  );
  const height = Math.max(PAD_Y + CARD_H / 2, ...centres.slice(page, page + cols).flat()) + CARD_H / 2 + PAD_Y;

  // Paging hides the button at the end it reaches, so focus moves to the other one instead of falling to the page.
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const handOff = useRef<"prev" | "next" | null>(null);
  useEffect(() => {
    const to = handOff.current;
    handOff.current = null;
    if (to) (to === "prev" ? prevRef : nextRef).current?.focus();
  }, [page]);
  const [said, setSaid] = useState("");
  const go = (to: number) => {
    const focused = typeof document !== "undefined" ? document.activeElement : null;
    if (to === 0 && focused === prevRef.current) handOff.current = "next";
    if (to === maxPage && focused === nextRef.current) handOff.current = "prev";
    setRound(to);
    setSaid(fillLabel(text.showing, { rounds: new Intl.ListFormat(locale, { type: "conjunction" }).format(rounds.slice(to, to + cols).map((r) => r.name)) }));
  };

  return (
    <div ref={boxRef} className="min-w-0">
      <div role="group" aria-label={name} className="relative mx-auto" style={{ width: stageW }}>
        <p aria-live="polite" className="sr-only">
          {said}
        </p>
        <div className="relative" style={{ height: HEADER_H }}>
          <div aria-hidden className="absolute inset-0 overflow-hidden">
            {rounds.map((r, i) => (
              <motion.p
                key={`${r.name}-${i}`}
                initial={false}
                animate={{ x: colX(i), opacity: inWindow(i) ? 1 : 0 }}
                transition={transition}
                className="absolute left-0 top-0 flex h-full items-center justify-center truncate px-10 text-label font-medium text-ink"
                style={{ width: cardW }}
              >
                {r.name}
              </motion.p>
            ))}
          </div>
          {page > 0 && (
            <IconButton
              aria-label={text.previousRound}
              size="sm"
              className="absolute top-1/2 z-10 -translate-y-1/2"
              style={{ left: PAD_X }}
              ref={prevRef}
              onClick={() => go(page - 1)}
            >
              <ChevronLeft />
            </IconButton>
          )}
          {page < maxPage && (
            <IconButton
              aria-label={text.nextRound}
              size="sm"
              className="absolute top-1/2 z-10 -translate-y-1/2"
              style={{ right: PAD_X }}
              ref={nextRef}
              onClick={() => go(page + 1)}
            >
              <ChevronRight />
            </IconButton>
          )}
        </div>

        <motion.div className="relative overflow-hidden" initial={false} animate={{ height }} transition={transition}>
          {connectors.map((c) => (
            <motion.div
              key={c.key}
              aria-hidden
              initial={false}
              animate={{ x: colX(c.x) + cardW, y: c.y, height: c.h, opacity: c.visible ? 1 : 0 }}
              transition={c.visible ? transition : { ...transition, x: { duration: 0 }, y: { duration: 0 }, height: { duration: 0 } }}
              className="pointer-events-none absolute left-0 top-0 rounded-r-chip border-y border-r border-rail-strong"
              style={{ width: POCKET }}
            >
              <span className="absolute left-full top-1/2 h-px bg-rail-strong" style={{ width: GAP_X - POCKET }} />
            </motion.div>
          ))}
          {rounds.map((r, i) => {
            const visible = inWindow(i);
            return (
              <ul key={`${r.name}-${i}`} aria-label={r.name} aria-hidden={visible ? undefined : true}>
                {r.matches.map((m, k) => (
                  <motion.li
                    key={m.id}
                    initial={false}
                    animate={{ x: colX(i), y: (centres[i][k] ?? PAD_Y + CARD_H / 2) - CARD_H / 2, opacity: visible ? 1 : 0 }}
                    transition={transition}
                    className="absolute left-0 top-0"
                  >
                    <BracketCard match={m} round={r.name} width={cardW} text={text} />
                  </motion.li>
                ))}
              </ul>
            );
          })}
        </motion.div>

        {thirdPlace && (
          <div className="mt-6 border-t border-line pt-5" style={{ paddingLeft: PAD_X }}>
            <p className="mb-2 text-label leading-5 text-ink-muted">{thirdPlaceLabel}</p>
            <ul aria-label={thirdPlaceLabel}>
              <li>
                <BracketCard match={thirdPlace} round={thirdPlaceLabel} width={cardW} text={text} />
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function BracketCard({ match, round, width, text }: { match: BracketMatch; round: string; width: number; text: BracketLabels }) {
  const finished = isFinished(match);
  const decided = finished && match.winner != null;
  const shootout = match.home.penalties != null || match.away.penalties != null;
  const badge = match.badge ?? (finished ? (shootout ? text.fullTimePenalties : text.fullTime) : null);
  return (
    <div className="flex flex-col rounded-nested bg-panel p-3.5 shadow-resting" style={{ width, height: CARD_H }}>
      <span className="sr-only">{matchText(round, match, text)}</span>
      <div aria-hidden className="mb-2.5 flex h-5 items-center justify-between gap-2">
        <span className="min-w-0 flex-1 truncate text-caption leading-5 text-ink-muted">{[match.date, match.time].filter(Boolean).join(", ")}</span>
        {badge && (
          <Badge size="sm" className="shrink-0">
            {badge}
          </Badge>
        )}
      </div>
      <div aria-hidden className="flex flex-col gap-2">
        <BracketTeamRow side={match.home} decided={decided} won={decided && match.winner === "home"} tbd={text.tbd} />
        <BracketTeamRow side={match.away} decided={decided} won={decided && match.winner === "away"} tbd={text.tbd} />
      </div>
    </div>
  );
}

function BracketTeamRow({ side, decided, won, tbd }: { side: BracketSide; decided: boolean; won: boolean; tbd: string }) {
  const dim = decided && !won;
  return (
    <div className="flex h-6 items-center gap-2.5">
      {side.team ? (
        <Avatar name={side.team.name} src={side.team.logo} size="xs" aria-hidden />
      ) : (
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-inset text-ink-faint">
          <Shield className="size-3.5" strokeWidth={1.75} />
        </span>
      )}
      <span className={`min-w-0 flex-1 truncate text-body font-medium leading-5 ${dim ? "text-ink-muted" : side.team ? "text-ink" : "text-ink-faint"}`}>{side.team?.name ?? tbd}</span>
      {side.score != null && (
        <span className={`shrink-0 text-body font-medium leading-5 tabular-nums ${dim ? "text-ink-muted" : "text-ink"}`}>
          {side.penalties != null ? `${side.score} (${side.penalties})` : side.score}
        </span>
      )}
      {/* A fixed slot keeps every score lined up; the winner's marker fills it. */}
      <span className="flex w-1.5 shrink-0 items-center">
        {won && (
          <svg viewBox="0 0 6 8" className="h-2 w-1.5 fill-ink">
            <path d="M6 0 0 4 6 8Z" />
          </svg>
        )}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Radial                                                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */

const SIZE = 760;
const pct = (v: number) => `${((v / SIZE) * 100).toFixed(4)}%`;

function BracketWheel({ rounds, start, name, text }: { rounds: BracketRound[]; start: number; name: string; text: BracketLabels }) {
  const uid = useId().replace(/[^\w-]/g, "");
  const reduce = useReduceMotion();
  const kept = useMemo(() => (start > 0 ? rounds.slice(start) : rounds), [rounds, start]);
  const wheel = useMemo(() => bracketWheel<BracketTeam>(kept, SIZE), [kept]);
  const nodes = wheel.nodes as BracketWheelNode<BracketTeam>[];
  const champion = wheel.champion;
  const winners = useMemo(() => bracketChampionPath(kept), [kept]);
  const [stageRef, stageW] = useFlowWidth(520);
  const svgRef = useRef<SVGSVGElement>(null);
  const inView = useInView(svgRef, { once: true, margin: "200px" });
  // Below this width the smallest mark would be under a 28 px target, so the wheel holds its size and scrolls.
  const smallest = nodes.reduce((m, n) => Math.min(m, n.r), wheel.hub);
  const minW = Math.ceil((28 * SIZE) / (2 * smallest));
  const scale = Math.max(stageW, 1) / SIZE;

  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const activeId = [hovered, pinned, focused].find((id) => id !== null && nodes.some((n) => n.id === id)) ?? null;
  const active = nodes.find((n) => n.id === activeId);
  const lit = active ? new Set([active.id]) : winners;
  const [cursor, setCursor] = useState<string | null>(null);
  const tabStop = nodes.find((n) => n.id === cursor)?.id ?? nodes[0]?.id;
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [failed, setFailed] = useState<Set<string>>(() => new Set());

  // A pinned mark stays lit after the pointer leaves; a tap or click anywhere off the wheel's marks lets it go.
  useEffect(() => {
    if (pinned === null) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target && stageRef.current?.contains(target) && target.closest("button")) return;
      setPinned(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [pinned, stageRef]);

  const caption = (n: BracketWheelNode<BracketTeam>) => {
    if (n.round === null) return fillLabel(text.entrant, { team: n.team?.name ?? text.toBeDecided, round: kept[0].name });
    return matchText(kept[n.round].name, n.match as BracketMatch, text);
  };
  const shortCaption = (n: BracketWheelNode<BracketTeam>) => {
    if (n.round === null) return n.team?.name ?? text.tbd;
    const m = n.match as BracketMatch;
    const words = { round: kept[n.round].name, home: m.home.team?.name ?? text.tbd, away: m.away.team?.name ?? text.tbd };
    if (m.home.score == null || m.away.score == null) return fillLabel(text.shortMatch, words);
    const scores = { ...words, homeScore: m.home.score, awayScore: m.away.score };
    return m.home.penalties != null && m.away.penalties != null
      ? fillLabel(text.shortMatchPenalties, { ...scores, homePenalties: m.home.penalties, awayPenalties: m.away.penalties })
      : fillLabel(text.shortMatchScore, scores);
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, n: BracketWheelNode<BracketTeam>) => {
    if (e.key === "Escape") {
      if (pinned !== null) {
        e.preventDefault();
        setPinned(null);
      }
      return;
    }
    if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next = bracketWheelStep(nodes, n, e.key);
    if (next) buttons.current.get(next.id)?.focus();
  };

  const enter = (depth: number) => (reduce ? { duration: 0 } : { ...springs.glide, opacity: { duration: durations.slow }, delay: depth * 0.06 });
  const above = active ? active.y > wheel.centre : false;

  // When the wheel is wider than its box, it opens scrolled to the middle, where the final is.
  const scrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [minW]);

  return (
    <div ref={scrollRef} className="-mx-1 min-w-0 overflow-x-auto px-1 pb-1">
      <div ref={stageRef} className="relative mx-auto aspect-square w-full" style={{ minWidth: minW, maxWidth: 560 }}>
        <svg ref={svgRef} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={champion ? fillLabel(text.wonBy, { name, team: champion.name }) : name} className="block size-full touch-manipulation">
          <g fill="none">
            {wheel.links.map((l) => (
              <motion.path
                key={l.id}
                d={l.d}
                stroke="var(--kiln-rail-strong)"
                strokeWidth={1.25}
                vectorEffect="non-scaling-stroke"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: inView || reduce ? 1 : 0 }}
                transition={reduce ? { duration: 0 } : { duration: durations.slow, delay: l.depth * 0.06 }}
              />
            ))}
          </g>
          {nodes.map((n, i) => {
            const on = lit.has(n.id);
            // The champion's road is outlined at rest; the rest dims only while a mark is pointed at, focused or pinned.
            const dim = active != null && !on;
            const logo = n.team?.logo && !failed.has(n.team.logo) ? n.team.logo : null;
            return (
              <motion.g
                key={n.id}
                initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                animate={inView || reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
                transition={enter(n.depth)}
                style={{ transformOrigin: `${n.x}px ${n.y}px` }}
              >
                {n.depth === 0 && champion && <Trophy x={n.x - 13} y={n.y - n.r - 34} width={26} height={26} strokeWidth={1.75} className="text-ink-muted" />}
                <circle cx={n.x} cy={n.y} r={n.r} className="fill-panel" />
                <motion.g initial={false} animate={{ opacity: dim ? 0.5 : 1 }} transition={{ duration: reduce ? 0 : durations.fast }}>
                  {logo ? (
                    <>
                      <clipPath id={`${uid}-c${i}`}>
                        <circle cx={n.x} cy={n.y} r={n.r} />
                      </clipPath>
                      <image
                        href={logo}
                        x={n.x - n.r * 0.72}
                        y={n.y - n.r * 0.72}
                        width={n.r * 1.44}
                        height={n.r * 1.44}
                        clipPath={`url(#${uid}-c${i})`}
                        preserveAspectRatio="xMidYMid meet"
                        onError={() => setFailed((was) => new Set(was).add(logo))}
                      />
                    </>
                  ) : n.team ? (
                    <text x={n.x} y={n.y} textAnchor="middle" dominantBaseline="central" fontSize={Math.max(n.r * 0.72, 12 / scale)} className="fill-ink-muted font-medium">
                      {flowInitials(n.team.name)}
                    </text>
                  ) : (
                    <Shield x={n.x - n.r * 0.55} y={n.y - n.r * 0.55} width={n.r * 1.1} height={n.r * 1.1} strokeWidth={1.75} className="text-ink-faint" />
                  )}
                </motion.g>
                <circle cx={n.x} cy={n.y} r={n.r} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={on ? 2 : 1} stroke={on ? "var(--kiln-ink)" : "var(--kiln-rail-strong)"} />
              </motion.g>
            );
          })}
        </svg>

        <div role="group" aria-label={fillLabel(text.matches, { name })} className="pointer-events-none absolute inset-0">
          {nodes.map((n) => (
            <button
              key={n.id}
              type="button"
              ref={(el) => {
                if (el) buttons.current.set(n.id, el);
                else buttons.current.delete(n.id);
              }}
              tabIndex={n.id === tabStop ? 0 : -1}
              aria-label={caption(n)}
              aria-pressed={pinned === n.id}
              onKeyDown={(e) => onKey(e, n)}
              onFocus={() => {
                setCursor(n.id);
                setFocused(n.id);
              }}
              onBlur={() => setFocused(null)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(n.id)}
              onPointerLeave={() => setHovered(null)}
              onClick={() => setPinned((was) => (was === n.id ? null : n.id))}
              className={`pointer-events-auto absolute rounded-full ${ring}`}
              style={{ left: pct(n.x - n.r), top: pct(n.y - n.r), width: pct(n.r * 2), height: pct(n.r * 2) }}
            />
          ))}
        </div>

        {active && (
          <motion.p
            key={active.id}
            aria-hidden
            initial={reduce ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: reduce ? 0 : durations.fast }}
            className={`pointer-events-none absolute z-10 w-max max-w-[min(18rem,80vw)] -translate-x-1/2 text-balance rounded-control-sm bg-contrast px-3 py-1.5 text-center text-caption font-medium leading-4 text-on-contrast shadow-floating ${above ? "-translate-y-[calc(100%+8px)]" : "translate-y-2"}`}
            style={{ left: pct(clamp(active.x, SIZE * 0.2, SIZE * 0.8)), top: pct(active.y + (above ? -active.r : active.r)) }}
          >
            {shortCaption(active)}
          </motion.p>
        )}
      </div>

      {/* The wheel is one image to screen readers; every result is also listed, the final first. */}
      <div className="sr-only">
        {kept
          .slice()
          .reverse()
          .map((r, i) => (
            <ul key={`${r.name}-${i}`} aria-label={r.name}>
              {r.matches.map((m) => (
                <li key={m.id}>{matchText(r.name, m, text)}</li>
              ))}
            </ul>
          ))}
      </div>
    </div>
  );
}
