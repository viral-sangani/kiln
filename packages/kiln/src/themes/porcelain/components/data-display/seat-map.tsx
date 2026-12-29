/*!
 * Kiln · Porcelain · Seat map
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/flight-seat-map.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Kiln's API (value / defaultValue / onValueChange for the seats, passenger / defaultPassenger /
 * onPassengerChange for who is being seated, label, locale); seat fabrics, screens and highlights built from tokens,
 * with seat types in the chart colours (not success and warning) and the hair and skin colours of seated strangers
 * replaced by one neutral head; a detail line under the cabin for the seat you point at or focus, in place of a
 * tooltip per seat, so it reads the same on touch; passengers shown with Kiln's Avatar and the remove buttons from
 * IconButton; initials at 12 px or more; a taken seat says so when picked; the shared reduced-motion hook and motion
 * tokens, with the cabin flat on its tilt and the seats upright at once when motion is reduced. No sounds. The i18n
 * messages became plain sentence-case copy.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView, useSpring } from "motion/react";
import { X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { fillLabel } from "../../../../core/controls.js";
import { flowInitials, seatCabin, seatStep, type SeatCabinSeat, type SeatKind } from "../../../../core/charts-flow.js";
import { IconButton } from "../actions/icon-button.js";
import { Avatar } from "./avatar.js";

/** How a seat is sold: a plain seat, one with more room in front, or a premium cabin seat. */
export type SeatMapSeatType = SeatKind;

export interface SeatMapSection {
  /** First row number in the section, e.g. 1. */
  from: number;
  /** Last row number in the section, inclusive, e.g. 4. */
  to: number;
  /** Seat type for every seat in these rows, e.g. "extra-legroom" (default "standard"). */
  type?: SeatMapSeatType;
  /** Price of each seat in these rows, in `currency`, e.g. 35. Leave it out or pass 0 for seats included in the fare. */
  price?: number;
}

export interface SeatMapLayout {
  /** Seat letters from left to right; an empty string marks an aisle, e.g. ["A", "B", "C", "", "D", "E", "F"]. */
  columns: string[];
  /** Row ranges from front to back, e.g. [{ from: 1, to: 3, type: "premium", price: 60 }]. Rows outside them are not drawn. */
  sections: SeatMapSection[];
  /** Rows with an emergency exit beside them, marked at both edges of the floor, e.g. [10]. */
  exitRows?: number[];
  /** Row numbers the airline skips, e.g. [13]. */
  skipRows?: number[];
}

export interface SeatMapPassenger {
  /** A stable id, the key in the selection, e.g. "p1". */
  id: string;
  /** Name shown in the passenger list and the seat labels, e.g. "Ines Okafor". */
  name: string;
  /** A photo URL for the passenger's avatar, e.g. "/people/ines.jpg". */
  avatar?: string;
}

/** Passenger id to seat id (such as "12A"), or null for a passenger without a seat. */
export type SeatMapSelection = Record<string, string | null>;

/** What a seat is as screen readers hear it, for `SeatMapLabels.seat`. */
export interface SeatMapSeatWords {
  /** The seat's id, e.g. "12A". */
  seat: string;
  /** Its position, from `labels.window`, `labels.middle` or `labels.aisle`. */
  position: string;
  /** Its type, from `labels.standard`, `labels.extraLegroom` or `labels.premium`. */
  type: string;
  /** Its price, or `labels.included`. */
  price: string;
  /** Who has it, from `labels.statusTaken`, `labels.statusSelected` or `labels.statusAvailable`. */
  status: string;
}

/** Every word SeatMap writes itself. `{name}` slots are filled in. */
export interface SeatMapLabels {
  // Seat types and positions
  /** "Standard" */
  standard: string;
  /** "Extra legroom" */
  extraLegroom: string;
  /** "Premium" */
  premium: string;
  /** "Window" */
  window: string;
  /** "Middle" */
  middle: string;
  /** "Aisle": a seat by the aisle. */
  aisle: string;
  /** "Included": the price of a seat included in the fare. */
  included: string;

  // The grid
  /** "Seat {seat}, {position}, {type}, {price}, {status}", with the words in lower case: a seat's name. */
  seat: (seat: SeatMapSeatWords) => string;
  /** "taken": a seat sold to someone else, in its name. */
  statusTaken: string;
  /** "selected for {name}": a seat held on this booking, in its name. */
  statusSelected: string;
  /** "available": a free seat, in its name. */
  statusAvailable: string;
  /** "Row": the header over the column of row numbers. */
  rowColumn: string;
  /** "Aisle": the header over the other aisles. */
  aisleColumn: string;

  // Under the cabin
  /** "Seat {seat}": the detail line for the seat pointed at or focused. */
  seatDetail: string;
  /** "{position} · {type}": the same line's kind of seat. */
  seatKind: string;
  /** "Pick a seat for {name}": the detail line with nothing pointed at; `{name}` is the first name. */
  pickFor: string;
  /** "Seat types": the legend. */
  seatTypes: string;
  /** "Selected": in the legend. */
  selected: string;
  /** "Taken": in the legend and the detail line. */
  taken: string;
  /** "Exit row": in the legend. */
  exitRow: string;

  // Passengers
  /** "Passengers": the passenger list. */
  passengers: string;
  /** "Window, standard": a passenger's seat, with the type in lower case. */
  passengerSeat: (seat: { position: string; type: string }) => string;
  /** "Choosing a seat": the passenger being seated. */
  choosing: string;
  /** "No seat yet" */
  noSeat: string;
  /** "Remove seat for {name}" */
  removeSeat: string;
  /** "Total": under the passengers. */
  total: string;

  // Announcements
  /** "Seat {seat} is taken" */
  seatTaken: string;
  /** "Seating {name}": announced when picking someone else's seat switches to them. */
  seating: string;
  /** "Seat removed for {name}" */
  seatRemoved: string;
  /** "Seat {seat} selected for {name}" */
  seatSelected: string;
}

const DEFAULT_LABELS: SeatMapLabels = {
  standard: "Standard",
  extraLegroom: "Extra legroom",
  premium: "Premium",
  window: "Window",
  middle: "Middle",
  aisle: "Aisle",
  included: "Included",
  seat: ({ seat, position, type, price, status }) => `Seat ${seat}, ${position.toLowerCase()}, ${type.toLowerCase()}, ${price.toLowerCase()}, ${status}`,
  statusTaken: "taken",
  statusSelected: "selected for {name}",
  statusAvailable: "available",
  rowColumn: "Row",
  aisleColumn: "Aisle",
  seatDetail: "Seat {seat}",
  seatKind: "{position} · {type}",
  pickFor: "Pick a seat for {name}",
  seatTypes: "Seat types",
  selected: "Selected",
  taken: "Taken",
  exitRow: "Exit row",
  passengers: "Passengers",
  passengerSeat: ({ position, type }) => `${position}, ${type.toLowerCase()}`,
  choosing: "Choosing a seat",
  noSeat: "No seat yet",
  removeSeat: "Remove seat for {name}",
  total: "Total",
  seatTaken: "Seat {seat} is taken",
  seating: "Seating {name}",
  seatRemoved: "Seat removed for {name}",
  seatSelected: "Seat {seat} selected for {name}",
};

export interface SeatMapProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange"> {
  /** The cabin: seat columns and aisles, sections, exit rows and skipped rows. */
  layout: SeatMapLayout;
  /** Everyone on the booking who needs a seat, e.g. [{ id: "p1", name: "Ines Okafor" }]. One makes it a single-seat picker. */
  passengers: SeatMapPassenger[];
  /** Seat ids already sold to someone else, e.g. ["3C", "12A"]. */
  taken?: string[];
  /** The seat each passenger holds (controlled), e.g. { p1: "12A", p2: null }. */
  value?: SeatMapSelection;
  /** The seats held at first (uncontrolled; default none). */
  defaultValue?: SeatMapSelection;
  /** Called with the whole selection whenever a passenger's seat changes. */
  onValueChange?: (value: SeatMapSelection) => void;
  /** The id of the passenger being seated (controlled), e.g. "p2". */
  passenger?: string;
  /** The passenger being seated at first (uncontrolled; default the first without a seat). */
  defaultPassenger?: string;
  /** Called with a passenger's id when they become the one being seated. */
  onPassengerChange?: (id: string) => void;
  /** ISO 4217 currency code for the prices, e.g. "EUR" (default "USD"). */
  currency?: string;
  /** Locale for the prices, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** How far the floor tips away from the viewer, in degrees, e.g. 30. 0 draws it flat from above (default 42). */
  tilt?: number;
  /** Names the seat grid for screen readers, e.g. "Flight KL 482 seats" (default "Seat map"). */
  label?: string;
  /** Every word the map writes itself, e.g. `{ taken: "Occupé", total: "Total" }`. */
  labels?: Partial<SeatMapLabels>;
}

/* Geometry (px). The cabin is laid out flat, then tipped back in 3D. */
const SEAT_W = 54;
const SEAT_D = 50;
const GAP = 4;
const BACK_H = 42;
const PEEK = 18;
const HEAD = 26;
const AISLE_W = 40;
const PAD = 28;
const END = 104;
const PERSPECTIVE = 2400;
/** Space between rows: more in front of extra-legroom rows, which is the point of them. */
const PITCH: Record<SeatMapSeatType, number> = { standard: 10, "extra-legroom": 26, premium: 16 };
/** The cabin settling into its tilt: slower than any control spring, because it moves the whole scene. */
const SETTLE = { stiffness: 90, damping: 19, mass: 1 };

const mix = (a: string, pct: number, b = "var(--kiln-panel)") => `color-mix(in oklab, ${a} ${pct}%, ${b})`;
/** Seat fabrics. Types use chart colours because they are categories; your passenger's seat takes the accent. */
const FABRIC: Record<SeatMapSeatType | "taken" | "picked" | "ours", string> = {
  standard: mix("var(--kiln-ink)", 24),
  "extra-legroom": "var(--kiln-viz-3)",
  premium: "var(--kiln-viz-2)",
  taken: mix("var(--kiln-ink)", 10),
  picked: "var(--kiln-signal)",
  /** A seat held by someone else on the same booking: the accent, softened. */
  ours: mix("var(--kiln-signal)", 50),
};
const TYPE_KEY: Record<SeatMapSeatType, "standard" | "extraLegroom" | "premium"> = { standard: "standard", "extra-legroom": "extraLegroom", premium: "premium" };
const NAV = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);
const NONE: SeatMapSelection = {};
const NO_TAKEN: string[] = [];

type SeatState = "available" | "taken" | "mine" | "other";

/**
 * A 3D aircraft cabin for choosing seats on a booking: the floor tips away from the viewer, every seat stands as a
 * cushion and seatback, and a passenger's initials rise over the seat they pick. The grid is one tab stop with arrow
 * keys, and a list of passengers totals the seats.
 */
export function SeatMap({
  layout,
  passengers,
  taken = NO_TAKEN,
  value,
  defaultValue = NONE,
  onValueChange,
  passenger: passengerProp,
  defaultPassenger,
  onPassengerChange,
  currency = "USD",
  locale = "en-US",
  tilt = 42,
  label = "Seat map",
  labels,
  className = "",
  style,
  ...rest
}: SeatMapProps) {
  const cardSkin = useSkin("card", "raised");
  const text = { ...DEFAULT_LABELS, ...labels };
  const TYPE_NAME = (type: SeatMapSeatType) => text[TYPE_KEY[type]];
  const POSITION_NAME = (position: SeatCabinSeat["position"]) => text[position];
  const reduce = useReduceMotion();
  const [selection, setSelection] = useControllableState<SeatMapSelection>(value, defaultValue, onValueChange);
  const [chosen, setChosen] = useControllableState<string | undefined>(passengerProp, defaultPassenger, (id) => id && onPassengerChange?.(id));
  const cabin = useMemo(() => seatCabin(layout), [layout]);
  const takenSet = useMemo(() => new Set(taken), [taken]);
  const money = useMemo(() => {
    const format = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });
    return (price: number) => format.format(price);
  }, [locale, currency]);
  const price = (p: number) => (p > 0 ? money(p) : text.included);

  // Seat id to the passenger sitting there.
  const occupant = useMemo(() => {
    const map = new Map<string, SeatMapPassenger>();
    for (const p of passengers) {
      const seat = selection[p.id];
      if (seat) map.set(seat, p);
    }
    return map;
  }, [passengers, selection]);
  // Who is being seated: the chosen passenger, else the first still without a seat.
  const active = passengers.find((p) => p.id === chosen) ?? passengers.find((p) => !selection[p.id]) ?? passengers[0];
  const choose = (id: string) => setChosen(id);

  // The roving tab stop: the seat last focused, else the active passenger's seat, else the first free seat.
  const [cursor, setCursor] = useState<string | null>(null);
  const activeSeat = active ? selection[active.id] : null;
  const firstFree = cabin.grid.flat().find((s) => !takenSet.has(s.id) && !occupant.has(s.id)) ?? cabin.grid[0]?.[0];
  const tabStop = cursor && cabin.seats.has(cursor) ? cursor : activeSeat && cabin.seats.has(activeSeat) ? activeSeat : (firstFree?.id ?? null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const [pointed, setPointed] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [said, setSaid] = useState("");

  // 3D transforms leave layout alone, so the stage takes the height the tipped floor covers on screen: with the camera
  // at the stage's bottom edge, a floor of length h tipped by θ spans h·cosθ·p / (p + h·sinθ). It also shrinks to fit.
  const stageRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const hullRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<{ fit: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const plane = planeRef.current;
    const hull = hullRef.current;
    if (!stage || !plane || !hull) return;
    const measure = () => {
      const fit = hull.offsetWidth > 0 && stage.clientWidth > 0 ? Math.min(1, (stage.clientWidth - 8) / hull.offsetWidth) : 1;
      const h = plane.offsetHeight;
      const theta = (tilt * Math.PI) / 180;
      const height = Math.ceil((h * fit * Math.cos(theta) * PERSPECTIVE) / (PERSPECTIVE + h * Math.sin(theta))) + 28;
      setFrame((f) => (f && f.fit === fit && f.height === height ? f : { fit, height }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(plane);
    return () => observer.disconnect();
  }, [tilt]);

  // The cabin tips into place and the seats stand up, row by row, once it is on screen.
  const inView = useInView(stageRef, { once: true, amount: 0.25 });
  const [intro, setIntro] = useState<"waiting" | "running" | "done">("waiting");
  if (reduce && intro !== "done") setIntro("done");
  if (!reduce && inView && intro === "waiting") setIntro("running");
  const introSpan = cabin.rows.length * 0.045 + 0.7;
  useEffect(() => {
    if (intro !== "running") return;
    const id = window.setTimeout(() => setIntro("done"), introSpan * 1000);
    return () => window.clearTimeout(id);
  }, [intro, introSpan]);
  const rotateX = useSpring(tilt + 20, SETTLE);
  useEffect(() => {
    if (reduce) rotateX.jump(tilt);
    else if (intro !== "waiting") rotateX.set(tilt);
  }, [intro, tilt, reduce, rotateX]);
  const risen = intro !== "waiting";
  // The letters and row numbers grow back by what the fit took off, so they stay at 12 px or more across the floor.
  const markSize = Math.min(16, 12 / (frame?.fit ?? 1));

  const pick = (seat: SeatCabinSeat) => {
    if (!active) return;
    if (takenSet.has(seat.id)) {
      setSaid(fillLabel(text.seatTaken, { seat: seat.id }));
      return;
    }
    const holder = occupant.get(seat.id);
    if (holder && holder.id !== active.id) {
      choose(holder.id);
      setSaid(fillLabel(text.seating, { name: holder.name }));
      return;
    }
    if (holder) {
      setSelection({ ...selection, [active.id]: null });
      setSaid(fillLabel(text.seatRemoved, { name: active.name }));
      return;
    }
    const next = { ...selection, [active.id]: seat.id };
    setSelection(next);
    setSaid(fillLabel(text.seatSelected, { seat: seat.id, name: active.name }));
    // Move on to the next passenger still waiting for a seat; with everyone seated, stay with this one.
    const at = passengers.findIndex((p) => p.id === active.id);
    const waiting = [...passengers.slice(at + 1), ...passengers.slice(0, at)].find((p) => !next[p.id]);
    choose(waiting?.id ?? active.id);
  };

  const clear = (p: SeatMapPassenger) => {
    setSelection({ ...selection, [p.id]: null });
    choose(p.id);
    setSaid(fillLabel(text.seatRemoved, { name: p.name }));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, seat: SeatCabinSeat) => {
    if (!NAV.has(e.key)) return;
    e.preventDefault();
    const next = seatStep(cabin.grid, seat, e.key, e.ctrlKey || e.metaKey);
    if (!next) return;
    setCursor(next.id);
    buttons.current.get(next.id)?.focus();
  };

  const stateOf = (seat: SeatCabinSeat): SeatState => {
    if (takenSet.has(seat.id)) return "taken";
    const holder = occupant.get(seat.id);
    if (!holder) return "available";
    return holder.id === active?.id ? "mine" : "other";
  };
  const seatLabel = (seat: SeatCabinSeat) => {
    const holder = occupant.get(seat.id);
    const status = takenSet.has(seat.id) ? text.statusTaken : holder ? fillLabel(text.statusSelected, { name: holder.name }) : text.statusAvailable;
    return text.seat({ seat: seat.id, position: POSITION_NAME(seat.position), type: TYPE_NAME(seat.type), price: price(seat.price), status });
  };

  const shown = cabin.seats.get(pointed ?? focused ?? "");
  const total = passengers.reduce((sum, p) => {
    const id = selection[p.id];
    return sum + (id ? (cabin.seats.get(id)?.price ?? 0) : 0);
  }, 0);
  const types = Array.from(new Set(cabin.rows.map((r) => r.type)));
  const firstAisle = layout.columns.indexOf("");
  const switcher = passengers.length > 1;

  return (
    <div
      {...rest}
      className={`@container w-full ${className}`}
      style={{ "--hull": mix("var(--kiln-ink)", 4), "--floor": mix("var(--kiln-ink)", 9), ...style } as CSSProperties}
    >
      {/* Narrow: passengers above the cabin. Wide: the cabin on the left, passengers beside it. */}
      <div className="grid grid-cols-1 items-start gap-4 @3xl:grid-cols-[minmax(0,1fr)_17rem] @3xl:gap-x-6">
        <div className="flex min-w-0 flex-col items-center gap-3 @3xl:col-start-1 @3xl:row-start-1">
          {/* The stage: the camera sits at its bottom edge, behind the last row. */}
          <div
            ref={stageRef}
            className="relative w-full overflow-x-clip"
            style={{ height: frame?.height, perspective: PERSPECTIVE, perspectiveOrigin: "50% 100%", visibility: frame ? undefined : "hidden" }}
          >
            <motion.div
              ref={planeRef}
              className="absolute bottom-3 left-1/2 w-max transform-3d"
              style={{ x: "-50%", scale: frame?.fit ?? 1, rotateX, transformOrigin: "50% 100%" }}
            >
              {/* The shadow on the ground far below. */}
              <span aria-hidden className="absolute inset-x-6 inset-y-24 rounded-full bg-shade/15 blur-[10px]" style={{ transform: "translateZ(-70px)" }} />
              {/* The hull: the cabin floor, rounded at both ends. */}
              <div
                ref={hullRef}
                className="relative border border-line transform-3d"
                style={{ borderRadius: `50% / ${END}px`, paddingInline: PAD, paddingBlock: Math.round(END * 0.62), background: "var(--hull)" }}
              >
                <div role="grid" aria-label={label} className="relative select-none transform-3d" onPointerLeave={() => setPointed(null)}>
                  {/* Carpet down the aisle. */}
                  <span
                    aria-hidden
                    className="absolute inset-y-0"
                    style={{ left: layout.columns.slice(0, firstAisle).filter(Boolean).length * (SEAT_W + GAP), width: AISLE_W, background: "var(--floor)" }}
                  />
                  {/* Room under the letters, so the heads over the first row never cover them. */}
                  <div role="row" className="flex" style={{ gap: GAP, paddingBottom: PEEK + 6 }}>
                    {layout.columns.map((letter, i) => (
                      <span
                        key={i}
                        role="columnheader"
                        className="flex shrink-0 items-end justify-center font-medium leading-4 text-ink-muted"
                        style={{ width: letter ? SEAT_W : AISLE_W, fontSize: markSize }}
                      >
                        {letter || <span className="sr-only">{i === firstAisle ? text.rowColumn : text.aisleColumn}</span>}
                      </span>
                    ))}
                  </div>
                  {cabin.rows.map((row) => {
                    const top = PITCH[row.type] + (row.sectionStart ? 14 : 0);
                    return (
                      <div key={row.row} role="row" data-row={row.row} className="relative flex transform-3d" style={{ paddingTop: top, gap: GAP }}>
                        {row.exit && (
                          <>
                            <span aria-hidden className="absolute w-1.5 rounded-full bg-positive" style={{ top: top + 4, height: SEAT_D - 8, left: -PAD + 10 }} />
                            <span aria-hidden className="absolute w-1.5 rounded-full bg-positive" style={{ top: top + 4, height: SEAT_D - 8, right: -PAD + 10 }} />
                          </>
                        )}
                        {row.seats.map((seat, i) => {
                          if (!seat) {
                            return i === firstAisle ? (
                              <span
                                key={i}
                                role="rowheader"
                                className="flex shrink-0 items-center justify-center font-medium tabular-nums text-ink-muted"
                                style={{ width: AISLE_W, height: SEAT_D, fontSize: markSize }}
                              >
                                {row.row}
                              </span>
                            ) : (
                              <span key={i} role="gridcell" className="shrink-0" style={{ width: AISLE_W }} />
                            );
                          }
                          const holder = occupant.get(seat.id);
                          return (
                            <div key={seat.id} role="gridcell" aria-selected={Boolean(holder)} className="transform-3d">
                              <SeatMapSeat
                                seat={seat}
                                state={stateOf(seat)}
                                holder={holder ? flowInitials(holder.name) : undefined}
                                label={seatLabel(seat)}
                                tabIndex={seat.id === tabStop ? 0 : -1}
                                risen={risen}
                                introDelay={intro === "running" ? seat.col * 0.015 + seat.rowIndex * 0.045 : null}
                                reduce={reduce}
                                buttonRef={(el) => {
                                  if (el) buttons.current.set(seat.id, el);
                                  else buttons.current.delete(seat.id);
                                }}
                                onPick={() => {
                                  setCursor(seat.id);
                                  pick(seat);
                                }}
                                onFocus={() => {
                                  setCursor(seat.id);
                                  setFocused(seat.id);
                                }}
                                onBlur={() => setFocused(null)}
                                onPoint={() => setPointed(seat.id)}
                                onKeyDown={(e) => onKeyDown(e, seat)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>

          {/* What the pointer or focus is on; screen readers hear it in the seat's own name. */}
          <p aria-hidden className="flex min-h-5 flex-wrap items-baseline justify-center gap-x-2 text-center text-label leading-5 text-ink-muted">
            {shown ? (
              <>
                <span className="font-medium text-ink">{fillLabel(text.seatDetail, { seat: shown.id })}</span>
                <span>{fillLabel(text.seatKind, { position: POSITION_NAME(shown.position), type: TYPE_NAME(shown.type) })}</span>
                <span className="tabular-nums">· {takenSet.has(shown.id) ? text.taken : occupant.get(shown.id) ? occupant.get(shown.id)?.name : price(shown.price)}</span>
              </>
            ) : active ? (
              fillLabel(text.pickFor, { name: active.name.split(" ")[0] || active.name })
            ) : null}
          </p>

          <ul aria-label={text.seatTypes} className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-caption leading-4 text-ink-muted">
            {types.map((type) => (
              <li key={type} className="flex items-center gap-1.5">
                <span aria-hidden className="size-3 rounded-mini" style={{ background: FABRIC[type] }} />
                {TYPE_NAME(type)}
              </li>
            ))}
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="size-3 rounded-mini bg-signal" />
              {text.selected}
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="size-3 rounded-mini border border-line" style={{ background: FABRIC.taken }} />
              {text.taken}
            </li>
            {cabin.rows.some((r) => r.exit) && (
              <li className="flex items-center gap-1.5">
                <span aria-hidden className="h-3 w-1.5 rounded-full bg-positive" />
                {text.exitRow}
              </li>
            )}
          </ul>
        </div>

        <div className="min-w-0 @3xl:sticky @3xl:top-4 @3xl:col-start-2 @3xl:row-start-1">
          <div {...cardSkin?.host} className="overflow-hidden rounded-panel bg-panel shadow-resting">
            {cardSkin?.layer}
            <ul aria-label={text.passengers} className="divide-y divide-line-soft">
              {passengers.map((p) => {
                const id = selection[p.id];
                const seat = id ? cabin.seats.get(id) : undefined;
                const isActive = p.id === active?.id;
                const body = (
                  <>
                    <Avatar name={p.name} src={p.avatar} size="sm" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-medium leading-5 text-ink">{p.name}</span>
                      <span className="block truncate text-caption leading-4 text-ink-muted">
                        {seat ? text.passengerSeat({ position: POSITION_NAME(seat.position), type: TYPE_NAME(seat.type) }) : isActive && switcher ? text.choosing : text.noSeat}
                      </span>
                    </span>
                    <AnimatePresence initial={false} mode="popLayout">
                      {seat && (
                        <motion.span
                          key={seat.id}
                          initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: reduce ? 0 : durations.fast, ease: easings.out } }}
                          transition={{ duration: reduce ? 0 : durations.base, ease: easings.out }}
                          className="shrink-0 text-end"
                        >
                          <span className="block text-body font-medium leading-5 tabular-nums text-ink">{seat.id}</span>
                          <span className="block text-caption leading-4 tabular-nums text-ink-muted">{price(seat.price)}</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </>
                );
                return (
                  <li key={p.id} className={`relative flex h-15 items-center gap-1 pe-2 transition-colors duration-200 ${isActive && switcher ? "bg-tint" : ""}`}>
                    {isActive && switcher && <span aria-hidden className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-signal" />}
                    {switcher ? (
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => choose(p.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 self-stretch ps-3 pe-1 text-start outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
                      >
                        {body}
                      </button>
                    ) : (
                      <span className="flex min-w-0 flex-1 items-center gap-2.5 ps-3 pe-1">{body}</span>
                    )}
                    {seat && (
                      <IconButton aria-label={fillLabel(text.removeSeat, { name: p.name })} size="xs" onClick={() => clear(p)}>
                        <X />
                      </IconButton>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center justify-between border-t border-line-soft px-3 py-2.5 text-body leading-5">
              <span className="text-ink-muted">{text.total}</span>
              <span className="font-medium tabular-nums text-ink">{money(total)}</span>
            </div>
          </div>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}

interface SeatMapSeatProps {
  seat: SeatCabinSeat;
  state: SeatState;
  holder?: string;
  label: string;
  tabIndex: number;
  risen: boolean;
  introDelay: number | null;
  reduce: boolean;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onPick: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onPoint: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
}

function SeatMapSeat({ seat, state, holder, label, tabIndex, risen, introDelay, reduce, buttonRef, onPick, onFocus, onBlur, onPoint, onKeyDown }: SeatMapSeatProps) {
  const fabric = state === "taken" ? FABRIC.taken : state === "mine" ? FABRIC.picked : state === "other" ? FABRIC.ours : FABRIC[seat.type];
  // Seats lie flat until the cabin is on screen, then stand row by row; your own seat reclines a little.
  const upright = state === "mine" ? -102 : -90;
  const backTransition = introDelay !== null ? { ...springs.glide, delay: introDelay } : reduce ? { duration: 0 } : springs.snap;
  return (
    <button
      ref={buttonRef}
      type="button"
      data-seat={seat.id}
      tabIndex={tabIndex}
      aria-label={label}
      aria-disabled={state === "taken" || undefined}
      onClick={onPick}
      onFocus={onFocus}
      onBlur={onBlur}
      onPointerEnter={onPoint}
      onKeyDown={onKeyDown}
      className={`group relative block shrink-0 outline-none transform-3d ${state === "taken" ? "cursor-not-allowed" : "cursor-pointer"}`}
      style={{ width: SEAT_W, height: SEAT_D }}
    >
      {/* The soft shadow the seat casts on the floor. */}
      <span aria-hidden className="absolute inset-x-0.5 top-1.5 -bottom-[3px] rounded-[10px] bg-shade/25 blur-[3px]" />
      {/* The cushion, with its stitched seam. */}
      <span
        aria-hidden
        className="absolute inset-x-[5px] top-[3px] bottom-0.5 overflow-hidden rounded-[10px] transition-[background] duration-200"
        style={{ background: `linear-gradient(180deg, ${mix(fabric, 78, "var(--kiln-glint)")}, ${fabric} 60%, ${mix(fabric, 82, "var(--kiln-shade)")})` }}
      >
        <span className="absolute inset-x-1 top-[38%] block h-px bg-shade/15" />
        <span className="absolute inset-x-1 top-0.5 block h-px bg-glint/40" />
      </span>
      {/* A ring spreads across the floor when a passenger lands in the seat. */}
      <AnimatePresence>
        {state === "mine" && !reduce && (
          <motion.span
            key={holder}
            aria-hidden
            initial={{ opacity: 0.9, scale: 0.7 }}
            animate={{ opacity: 0, scale: 1.9 }}
            exit={{ opacity: 0, transition: { duration: 0 } }}
            transition={{ duration: 0.7, ease: easings.out }}
            className="pointer-events-none absolute inset-0 rounded-[10px] border-2 border-signal"
          />
        )}
      </AnimatePresence>
      {/* Armrests, raised off the floor. */}
      {(["left-0", "right-0"] as const).map((edge) => (
        <span
          key={edge}
          aria-hidden
          className={`absolute top-1.5 bottom-px block w-1.5 overflow-hidden rounded-full ${edge}`}
          style={{
            transform: "translateZ(10px)",
            background: `linear-gradient(90deg, ${mix("var(--kiln-ink)", 34)}, ${mix("var(--kiln-ink)", 52)} 50%, ${mix("var(--kiln-ink)", 30)})`,
          }}
        >
          <span className="absolute inset-x-0 top-0 block h-[9px] rounded-full bg-shade/35" />
        </span>
      ))}
      {/* The seatback, standing at the cushion's rear edge, with a head over it. */}
      <motion.span
        aria-hidden
        initial={false}
        animate={{ rotateX: risen ? upright : 0 }}
        transition={backTransition}
        className="absolute inset-x-px bottom-0 block origin-bottom"
        style={{ height: BACK_H + PEEK }}
      >
        {state === "taken" && <SeatMapStranger />}
        <AnimatePresence initial={false}>
          {holder && (
            <motion.span
              key={holder}
              initial={reduce ? { opacity: 0 } : { y: HEAD + 4 }}
              animate={reduce ? { opacity: 1 } : { y: 0 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: HEAD + 4, transition: { duration: durations.fast, ease: easings.out } }}
              transition={reduce ? { duration: 0 } : springs.snap}
              className={`absolute left-1/2 top-0 flex items-center justify-center rounded-full text-caption font-semibold leading-none ${
                state === "mine" ? "bg-panel text-signal-ink ring-2 ring-signal" : "bg-signal-wash text-signal-ink"
              }`}
              style={{ width: HEAD, height: HEAD, marginLeft: -HEAD / 2 }}
            >
              {holder}
            </motion.span>
          )}
        </AnimatePresence>
        <span
          className="absolute inset-x-0 bottom-0 block rounded-t-[14px] rounded-b-[4px] group-focus-visible:ring-2 group-focus-visible:ring-signal group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-panel"
          style={{ height: BACK_H }}
        >
          <SeatMapBack fabric={fabric} premium={seat.type === "premium"} lit={state === "mine"} />
        </span>
      </motion.span>
    </button>
  );
}

/** Someone already seated, seen from behind: one neutral head, so a taken seat reads at a glance. */
function SeatMapStranger() {
  return (
    <span
      className="absolute left-1/2 top-0 block -translate-x-1/2 rounded-[46%_46%_42%_42%]"
      style={{
        width: HEAD - 4,
        height: HEAD,
        background: `radial-gradient(circle at 50% 28%, ${mix("var(--kiln-ink)", 46)}, ${mix("var(--kiln-ink)", 70)} 62%, ${mix("var(--kiln-ink)", 82)})`,
      }}
    />
  );
}

/**
 * The seatback seen from behind: an upholstered backrest in the seat's colour over a moulded shell, a winged headrest
 * with its cover, the seatback screen (lit for your seat), a stowed tray table and the seat pocket.
 */
function SeatMapBack({ fabric, premium, lit }: { fabric: string; premium: boolean; lit: boolean }) {
  const w = SEAT_W - 2;
  const h = BACK_H;
  const mid = w / 2;
  const backrest = `M3.5 ${h} L2 13 C2 4.5 7.5 1 15 1 L${w - 15} 1 C${w - 7.5} 1 ${w - 2} 4.5 ${w - 2} 13 L${w - 3.5} ${h} Z`;
  const shell = `M6 ${h} L5 18 C5 14.5 7.5 13 11 13 L${w - 11} 13 C${w - 7.5} 13 ${w - 5} 14.5 ${w - 5} 18 L${w - 6} ${h} Z`;
  const headrest = `M${mid - 18} 4.5 C${mid - 18} 2.8 ${mid - 16.5} 2 ${mid - 14} 2 L${mid + 14} 2 C${mid + 16.5} 2 ${mid + 18} 2.8 ${mid + 18} 4.5 L${mid + 18} 9.5 C${mid + 18} 11.5 ${mid + 16.5} 12 ${mid + 14.5} 11.5 L${mid + 11} 10.5 L${mid - 11} 10.5 L${mid - 14.5} 11.5 C${mid - 16.5} 12 ${mid - 18} 11.5 ${mid - 18} 9.5 Z`;
  const plastic = mix(fabric, 38);
  // Gradients as plain fills: one seat map can hold hundreds of seats, and per-seat gradient ids would bloat the page.
  return (
    <svg aria-hidden width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block overflow-visible">
      <path d={backrest} fill={fabric} />
      <path d={`M2 13 C2 4.5 7.5 1 15 1 L${w - 15} 1 C${w - 7.5} 1 ${w - 2} 4.5 ${w - 2} 13 Z`} fill="var(--kiln-glint)" fillOpacity={0.18} />
      <path d={`M4.5 12 C4.5 5.5 9 3 15 3 L${w - 15} 3 C${w - 9} 3 ${w - 4.5} 5.5 ${w - 4.5} 12`} fill="none" stroke="var(--kiln-glint)" strokeOpacity={0.4} />
      <path d={headrest} fill={mix(fabric, 88, "var(--kiln-glint)")} stroke="var(--kiln-shade)" strokeOpacity={0.18} strokeWidth={0.75} />
      <rect x={mid - 10} y={3.4} width={20} height={6} rx={2} fill="var(--kiln-glint)" fillOpacity={premium ? 0.92 : 0.55} />
      <path d={shell} fill={plastic} />
      <path d={shell} fill="var(--kiln-shade)" fillOpacity={0.1} />
      <path d={`M5.5 16.5 C5.5 14.5 8 13.5 11 13.5 L${w - 11} 13.5 C${w - 8} 13.5 ${w - 5.5} 14.5 ${w - 5.5} 16.5`} fill="none" stroke="var(--kiln-glint)" strokeOpacity={0.3} />
      <rect x={mid - 10} y={16} width={20} height={12.5} rx={2.4} fill="var(--kiln-spotlight)" stroke="var(--kiln-shade)" strokeOpacity={0.35} strokeWidth={0.75} />
      {lit ? (
        <>
          <rect x={mid - 8.5} y={17.4} width={17} height={9.8} rx={1.4} fill="var(--kiln-signal)" />
          <rect x={mid - 8.5} y={17.4} width={17} height={4} rx={1.4} fill="var(--kiln-glint)" fillOpacity={0.25} />
        </>
      ) : (
        <path d={`M${mid - 5.5} 26.8 L${mid + 1.5} 17.8 L${mid + 4.5} 17.8 L${mid - 2.5} 26.8 Z`} fill="var(--kiln-glint)" fillOpacity={0.09} />
      )}
      <rect x={mid - 15} y={30.5} width={30} height={7.5} rx={2} fill="var(--kiln-shade)" fillOpacity={0.07} stroke="var(--kiln-shade)" strokeOpacity={0.24} strokeWidth={0.75} />
      <rect x={mid - 3.5} y={29.5} width={7} height={2.6} rx={1} fill="var(--kiln-shade)" fillOpacity={0.5} />
      <path d={`M${mid - 14} ${h - 3.5} Q${mid} ${h - 1.5} ${mid + 14} ${h - 3.5}`} fill="none" stroke="var(--kiln-shade)" strokeOpacity={0.28} strokeWidth={0.9} />
    </svg>
  );
}
