/*!
 * Kiln · Porcelain · Dispatch board
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/dashboard-pages/thirteen/board.tsx
 * @ e619cf0, with its page (index.tsx) and new visit dialog (new-visit.tsx).
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Segmented control, Select, Input, Avatar, Badge, Button, Dialog and Time picker
 * with Porcelain tokens; people, visits, absences and every handler are props, and the block keeps only view state;
 * the day, view and grouping work controlled or uncontrolled; the visit card is a Floating UI dialog that mounts where
 * useLayerHost says and gives focus back; the new visit form disables start times that clash and suggests the next
 * free slot; a new visit flashes once it arrives in `visits`; the hour axis and banners use 12 px text. Left out: the
 * app's sidebar, alerts bell and inbox, which belong to the app around the board.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type SubmitEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { FloatingFocusManager, FloatingPortal, autoUpdate, flip, offset, shift, useFloating, useInteractions, useRole } from "@floating-ui/react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, CircleCheck, Info, MapPin, MessageCircle, Plus, Search, Send, TriangleAlert, X } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { claimEscape, useLayerHost } from "../../../core/layer.js";
import { useLayerDismiss } from "../../../core/layer-dismiss.js";
import { useControllableState } from "../../../core/state.js";
import { addDays, minutesOf, sameDay, startOfDay, startOfWeek, useNow } from "../../../core/panelo-blocks.js";
import { workClash, workNextFree } from "../../../core/work-pages.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Select } from "../components/choice/select.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { Avatar } from "../components/data-display/avatar.js";
import { TimePicker } from "../components/date-time/time-picker.js";
import { Badge, type BadgeTone } from "../components/feedback/badge.js";
import { Dialog } from "../components/overlays/dialog.js";
import { Input } from "../components/text-entry/input.js";
import { Textarea } from "../components/text-entry/textarea.js";
import type { HeadingLevel } from "./parts.js";

/** Where a visit stands: booked, under way, done, not done, or late enough to need a call. */
export type DispatchBoardStatus = "confirmed" | "in-progress" | "completed" | "missed" | "at-risk";
export type DispatchBoardView = "day" | "week";
/** Rows by the people doing the visits, or by the clients receiving them. */
export type DispatchBoardGroupBy = "people" | "clients";

export interface DispatchBoardPerson {
  id: string;
  /** e.g. "Odalys Brennan". */
  name: string;
  /** A role or skill under the name, e.g. "CNA". */
  role?: string;
  /** A photo URL. Without one the avatar shows an initial. */
  src?: string;
  /** Their service area, e.g. "Riverside". New visits take it. */
  area?: string;
}

export interface DispatchBoardVisit {
  id: string;
  /** The id of the person doing it. */
  person: string;
  /** Who it is for, e.g. "Walter Pruitt". */
  client: string;
  /** e.g. "Personal care". */
  service?: string;
  /** The service area, for the area filter, e.g. "Old Town". */
  area?: string;
  start: Date;
  /** After `start`, on the same day. */
  end: Date;
  status: DispatchBoardStatus;
  /** Travel time from the person's previous visit in minutes, drawn as a dotted link, e.g. 12. */
  travel?: number;
  /** The check-in line, e.g. "Checked in 9:04 AM by phone". */
  checkIn?: string;
  /** The check-in is verified (GPS or EVV): the card shows a check mark. */
  verified?: boolean;
  /** A note for the coordinator, e.g. "Asked to move Thursday's visit to the afternoon". */
  note?: string;
}

/** Someone who is off on a day: their row greys out and shows why. */
export interface DispatchBoardAbsence {
  /** The person's id. */
  person: string;
  /** The day they are off. */
  date: Date;
  /** e.g. "On leave today · 2 visits moved to other caregivers". */
  reason: string;
}

/** The coverage row at the top of the day: a headline, a count and one line of context. */
export interface DispatchBoardSummary {
  /** e.g. "All covered". */
  title: string;
  /** e.g. "46 of 46 visits". */
  detail?: string;
  /** e.g. "Two visits moved to cover a call-out this morning". */
  message?: ReactNode;
  /** Green when all is well, amber when something needs a look, red when visits are uncovered. */
  tone?: "positive" | "caution" | "critical";
}

/** What the new visit form hands to `onVisitCreate`. */
export interface DispatchBoardDraft {
  person: string;
  client: string;
  service?: string;
  area?: string;
  start: Date;
  end: Date;
}

export interface DispatchBoardProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue"> {
  /** Everyone who can take visits, in the order their rows show. */
  people: DispatchBoardPerson[];
  /** The visits to place. The board shows the ones on its day (or week). */
  visits: DispatchBoardVisit[];
  /** People who are off, by day. */
  absences?: DispatchBoardAbsence[];
  /** Day or week, when you control it. */
  view?: DispatchBoardView;
  /** The view to start in (default "day"). */
  defaultView?: DispatchBoardView;
  onViewChange?: (view: DispatchBoardView) => void;
  /** The day shown, when you control it; the week view shows its week. */
  date?: Date;
  /** The day to start on (default today). */
  defaultDate?: Date;
  /** Called when the day changes: paging, Today, or opening a day from the week. */
  onDateChange?: (date: Date) => void;
  /** Rows by people or by clients, when you control it. */
  groupBy?: DispatchBoardGroupBy;
  /** The grouping to start with (default "people"). */
  defaultGroupBy?: DispatchBoardGroupBy;
  onGroupByChange?: (groupBy: DispatchBoardGroupBy) => void;
  /** Service areas for the area filter, e.g. ["Riverside", "Old Town"]. Without them there is no filter. */
  areas?: string[];
  /** Services for the new visit form, e.g. ["Personal care", "Companionship"]. */
  services?: string[];
  /** Pin "now", e.g. for tests and screenshots. Otherwise the real clock, read after mount and every 30 seconds. */
  now?: Date;
  /** The first and last hour on the timeline (default 7 and 19, 7 AM to 7 PM). */
  dayStart?: number;
  dayEnd?: number;
  /** Rows shown before "Show all" (default 10). People who are off always show. */
  pinnedRows?: number;
  /** The coverage row. Without it the board counts visits that are missed or at risk. */
  summary?: DispatchBoardSummary;
  /** What to call the people, e.g. `{ one: "technician", other: "technicians" }` (default caregiver). */
  personLabel?: { one: string; other: string };
  /** Adds "Open visit" to the visit card. */
  onVisitOpen?: (visit: DispatchBoardVisit) => void;
  /** Adds "Message" to the visit card, which sends a note to the person on the visit. */
  onMessage?: (visit: DispatchBoardVisit, text: string) => void;
  /** Adds a New visit button and form. Add the visit to `visits` and the board flashes it. */
  onVisitCreate?: (draft: DispatchBoardDraft) => void;
  /** The heading, e.g. "Schedule" (default). */
  title?: ReactNode;
  /** A muted line under the heading. Default: the day, its visits and who is on shift. */
  description?: ReactNode;
  /** One control at the end of the toolbar, e.g. an Export button. */
  action?: ReactNode;
  /** Heading level for the title; the board and the visit card are one level below (default 2). */
  headingLevel?: HeadingLevel;
  className?: string;
}

const STATUS: Record<DispatchBoardStatus, { label: string; block: string; time: string; swatch: string; tone: BadgeTone }> = {
  confirmed: { label: "Confirmed", block: "bg-panel text-ink ring-1 ring-inset ring-line", time: "text-ink-muted", swatch: "bg-panel ring-1 ring-inset ring-line", tone: "neutral" },
  "in-progress": { label: "In progress", block: "bg-contrast text-on-contrast", time: "text-on-contrast", swatch: "bg-contrast", tone: "accent" },
  completed: { label: "Completed", block: "bg-tint text-ink", time: "text-ink-muted", swatch: "bg-tint ring-1 ring-inset ring-line-soft", tone: "success" },
  missed: { label: "Missed", block: "border border-dashed border-critical bg-critical-wash text-critical-ink", time: "text-critical-ink", swatch: "border border-dashed border-critical bg-critical-wash", tone: "danger" },
  "at-risk": { label: "At risk", block: "bg-caution-wash text-caution-ink ring-1 ring-inset ring-caution", time: "text-caution-ink", swatch: "bg-caution-wash ring-1 ring-inset ring-caution", tone: "warning" },
};
const STATUS_ORDER: DispatchBoardStatus[] = ["confirmed", "in-progress", "completed", "missed", "at-risk"];
const SUMMARY_TONE = {
  positive: { tile: "bg-positive-wash text-positive-ink", text: "text-positive-ink", icon: CircleCheck },
  caution: { tile: "bg-caution-wash text-caution-ink", text: "text-caution-ink", icon: TriangleAlert },
  critical: { tile: "bg-critical-wash text-critical-ink", text: "text-critical-ink", icon: TriangleAlert },
};
const LENGTHS = [60, 90, 120, 180];
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

const fmt = (d: Date, options: Intl.DateTimeFormatOptions) => d.toLocaleString("en-US", options);
/** "7:30": the board's compact clock; the axis already says AM or PM. */
const clock = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`;
/** "10:00 AM". */
const clockFull = (d: Date) => fmt(d, { hour: "numeric", minute: "2-digit" });
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 || h === 24 ? "AM" : "PM"}`;
/** "Walter Pruitt" → "Walter P.". */
const short = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : name;
};
const hours = (list: DispatchBoardVisit[]) => list.reduce((n, v) => n + (+v.end - +v.start), 0) / 3_600_000;
const plural = (n: number, label: { one: string; other: string }) => `${n} ${n === 1 ? label.one : label.other}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const atTime = (day: Date, value: string) => {
  const [h, m] = value.split(":").map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
};
const lengthLabel = (m: number) => (m === 60 ? "1 hour" : `${m / 60} hours`);

interface Row {
  key: string;
  title: string;
  subtitle: string;
  src?: string;
  /** Off today: the reason. */
  absence?: string;
  visits: DispatchBoardVisit[];
}

interface Selected {
  id: string;
  anchor: HTMLElement;
}

export function DispatchBoard({
  people,
  visits,
  absences = [],
  view: viewProp,
  defaultView = "day",
  onViewChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  groupBy: groupByProp,
  defaultGroupBy = "people",
  onGroupByChange,
  areas,
  services,
  now: nowProp,
  dayStart = 7,
  dayEnd = 19,
  pinnedRows = 10,
  summary,
  personLabel = { one: "caregiver", other: "caregivers" },
  onVisitOpen,
  onMessage,
  onVisitCreate,
  title = "Schedule",
  description,
  action,
  headingLevel = 2,
  className = "",
  ...rest
}: DispatchBoardProps) {
  const Heading = `h${headingLevel}` as const;
  const SubHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const now = useNow(nowProp);
  const [view, setView] = useControllableState(viewProp, defaultView, onViewChange);
  const [groupBy, setGroupBy] = useControllableState(groupByProp, defaultGroupBy, onGroupByChange);
  // Until the clock is read after mount the first render uses defaultDate or a fixed day, so server and client match.
  const [date, setDateState] = useControllableState(dateProp, () => startOfDay(defaultDate ?? nowProp ?? new Date(2026, 0, 5)), onDateChange);
  const followsClock = useRef(!dateProp && !defaultDate && !nowProp);
  useEffect(() => {
    if (followsClock.current && now) {
      followsClock.current = false;
      setDateState(startOfDay(now));
    }
  }, [now, setDateState]);
  const setDate = (d: Date) => {
    followsClock.current = false;
    setDateState(startOfDay(d));
  };

  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [creating, setCreating] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const awaitingNew = useRef<Set<string> | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // A visit created from the form flashes once it shows up in `visits`, scrolled into view inside the board.
  useEffect(() => {
    const before = awaitingNew.current;
    if (!before) return;
    const added = visits.find((v) => !before.has(v.id));
    if (!added) return;
    awaitingNew.current = null;
    setFlash(added.id);
    if (!sameDay(added.start, date)) setDate(added.start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visits]);
  useEffect(() => {
    if (!flash) return;
    scroller.current?.querySelector<HTMLElement>(`[data-visit="${CSS.escape(flash)}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
    const timer = setTimeout(() => setFlash(null), 1800);
    return () => clearTimeout(timer);
  }, [flash]);

  const personById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const isToday = now ? sameDay(date, now) : false;
  const dayVisits = useMemo(() => visits.filter((v) => sameDay(v.start, date)), [visits, date]);
  const q = query.trim().toLowerCase();
  const inScope = (v: DispatchBoardVisit) => (!area || v.area === area) && (!q || `${v.client} ${personById.get(v.person)?.name ?? ""}`.toLowerCase().includes(q));
  const scoped = dayVisits.filter(inScope);
  const offToday = new Map(absences.filter((a) => sameDay(a.date, date)).map((a) => [a.person, a.reason]));
  const onShift = new Set(dayVisits.map((v) => v.person)).size;
  const areaCounts = new Map((areas ?? []).map((a) => [a, dayVisits.filter((v) => v.area === a).length]));

  /* Day rows ------------------------------------------------------------------------------------ */
  const byStart = (a: DispatchBoardVisit, b: DispatchBoardVisit) => +a.start - +b.start;
  const dayRows: Row[] =
    groupBy === "people"
      ? people.flatMap((p): Row[] => {
          const mine = scoped.filter((v) => v.person === p.id).sort(byStart);
          const off = offToday.get(p.id);
          const shows = off !== undefined && (!area || p.area === area) && (!q || p.name.toLowerCase().includes(q));
          if (!mine.length && !shows) return [];
          const total = hours(dayVisits.filter((v) => v.person === p.id));
          return [
            {
              key: p.id,
              title: p.name,
              src: p.src,
              absence: shows ? off : undefined,
              subtitle: shows ? [p.role, "Off today"].filter(Boolean).join(" · ") : [p.role, `${total.toFixed(1)} h`].filter(Boolean).join(" · "),
              visits: shows ? [] : mine,
            },
          ];
        })
      : Object.values(
          scoped.reduce<Record<string, DispatchBoardVisit[]>>((groups, v) => {
            (groups[v.client] ??= []).push(v);
            return groups;
          }, {}),
        )
          .map((list) => list.sort(byStart))
          .sort((a, b) => +a[0].start - +b[0].start)
          .map((list) => ({ key: `client:${list[0].client}`, title: list[0].client, subtitle: [list[0].area, list[0].service].filter(Boolean).join(" · "), visits: list }));
  // People who are off sit last; "Show all" reveals the rest of the shift.
  const working = dayRows.filter((r) => !r.absence);
  const away = dayRows.filter((r) => r.absence);
  const ordered = [...working, ...away];
  const rows = showAll || q || area ? ordered : [...working.slice(0, Math.max(0, pinnedRows - away.length)), ...away];
  const rowNoun = groupBy === "people" ? personLabel : { one: "client", other: "clients" };

  const needsLook = dayVisits.filter((v) => v.status === "missed" || v.status === "at-risk").length;
  const coverage: DispatchBoardSummary = summary ?? {
    title: needsLook ? `${needsLook} need${needsLook === 1 ? "s" : ""} a look` : "All covered",
    detail: `${dayVisits.length} visit${dayVisits.length === 1 ? "" : "s"}`,
    message: needsLook ? "Missed and at-risk visits are marked in red and amber" : "Every visit has someone on it",
    tone: needsLook ? "caution" : "positive",
  };

  /* Week ---------------------------------------------------------------------------------------- */
  const weekStart = startOfWeek(date, 1);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekVisits = visits.filter((v) => +v.start >= +weekStart && +v.start < +addDays(weekStart, 7) && inScope(v));
  const weekKeys = groupBy === "people" ? people.map((p) => p.id) : [...new Set(weekVisits.map((v) => v.client))];
  const weekRows = weekKeys
    .map((key) => {
      const p = groupBy === "people" ? personById.get(key) : undefined;
      const days = weekDays.map((d) => {
        const mine = weekVisits.filter((v) => sameDay(v.start, d) && (groupBy === "people" ? v.person === key : v.client === key));
        return { hours: hours(mine), visits: mine.length };
      });
      const total = days.reduce((n, d) => n + d.hours, 0);
      return { key, title: p?.name ?? key, src: p?.src, subtitle: [p?.role, `${total.toFixed(1)} h this week`].filter(Boolean).join(" · "), days };
    })
    .filter((r) => r.days.some((d) => d.visits));
  const busiest = Math.max(8, ...weekRows.flatMap((r) => r.days.map((d) => d.hours)));

  const step = (dir: -1 | 1) => {
    setSelected(null);
    setDate(addDays(date, dir * (view === "week" ? 7 : 1)));
  };
  const longDay = fmt(date, { weekday: "long", month: "long", day: "numeric" });
  const line =
    description ??
    (view === "week"
      ? `Week of ${fmt(weekStart, { month: "short", day: "numeric" })} · ${plural(weekVisits.length, { one: "visit", other: "visits" })} · ${plural(new Set(weekVisits.map((v) => v.person)).size, personLabel)}`
      : `${longDay} · ${plural(dayVisits.length, { one: "visit", other: "visits" })} · ${onShift} on shift`);
  const caption = view === "week" ? `Week of ${fmt(weekStart, { month: "short", day: "numeric" })} · by ${groupBy === "people" ? personLabel.one : "client"}` : `${fmt(date, { weekday: "short", month: "short", day: "numeric" })} · by ${groupBy === "people" ? personLabel.one : "client"}`;

  // When the day opens, the timeline scrolls sideways to now (today) or to the first visit, so a narrow board starts
  // where the work is. Once per day and view, not on every tick of the clock.
  const scrolledFor = useRef("");
  const firstStart = dayVisits.length ? Math.min(...dayVisits.map((v) => minutesOf(v.start))) : null;
  useLayoutEffect(() => {
    const el = scroller.current;
    const key = `${+date}-${view}-${groupBy}-${now ? "live" : "wait"}`;
    if (!el || view !== "day" || scrolledFor.current === key) return;
    scrolledFor.current = key;
    const nameColumn = el.querySelector<HTMLElement>('[role="columnheader"]')?.offsetWidth ?? 0;
    const track = el.scrollWidth - nameColumn;
    const shown = el.clientWidth - nameColumn;
    const x = (minutes: number) => ((minutes - dayStart * 60) / ((dayEnd - dayStart) * 60)) * track;
    // Today: the now line a third of the way in, so the last hour and the next few both show. Otherwise the first visit.
    const nowAt = now && sameDay(now, date) ? minutesOf(now) : null;
    const target = nowAt !== null && nowAt >= dayStart * 60 && nowAt <= dayEnd * 60 ? x(nowAt) - shown / 3 : x(firstStart !== null ? firstStart - 30 : dayStart * 60);
    el.scrollLeft = Math.max(0, target);
  });
  const selectedVisit = selected ? visits.find((v) => v.id === selected.id) : undefined;
  const span = (dayEnd - dayStart) * 60;
  const pct = (minutes: number) => `${((Math.min(Math.max(minutes, dayStart * 60), dayEnd * 60) - dayStart * 60) / span) * 100}%`;
  const hourMarks = Array.from({ length: dayEnd - dayStart }, (_, i) => dayStart + i);
  const nowMinutes = isToday && now ? minutesOf(now) : null;
  const showNow = nowMinutes !== null && nowMinutes >= dayStart * 60 && nowMinutes <= dayEnd * 60;
  const tone = SUMMARY_TONE[coverage.tone ?? "positive"];
  const SummaryIcon = tone.icon;

  return (
    <section aria-labelledby={`${id}-title`} className={`@container min-w-0 rounded-panel bg-panel text-ink shadow-resting ${className}`} {...rest}>
      <header className="flex flex-col gap-4 px-4 pt-5 @2xl:px-6 @5xl:flex-row @5xl:items-end @5xl:justify-between">
        <div className="min-w-0">
          <Heading id={`${id}-title`} className="text-heading font-semibold leading-8 tracking-[-0.02em] text-ink">
            {title}
          </Heading>
          <p className="mt-0.5 text-body leading-5 text-ink-muted tabular-nums">{line}</p>
          <p role="status" className="sr-only">
            {view === "week" ? `Week of ${fmt(weekStart, { month: "long", day: "numeric" })}` : longDay}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <IconButton aria-label={view === "week" ? "Previous week" : "Previous day"} variant="outline" size="sm" onClick={() => step(-1)}>
              <ChevronLeft strokeWidth={1.75} />
            </IconButton>
            <Button
              variant="secondary"
              size="sm"
              aria-disabled={isToday || undefined}
              onClick={() => {
                if (!now || isToday) return;
                setSelected(null);
                setDate(now);
              }}
            >
              Today
            </Button>
            <IconButton aria-label={view === "week" ? "Next week" : "Next day"} variant="outline" size="sm" onClick={() => step(1)}>
              <ChevronRight strokeWidth={1.75} />
            </IconButton>
          </div>
          <SegmentedControl
            size="sm"
            aria-label="Range"
            options={[
              { value: "day", label: "Day" },
              { value: "week", label: "Week" },
            ]}
            value={view}
            onValueChange={(v) => {
              setSelected(null);
              setView(v as DispatchBoardView);
            }}
          />
          <SegmentedControl
            size="sm"
            aria-label="Group by"
            options={[
              { value: "people", label: capital(personLabel.other) },
              { value: "clients", label: "Clients" },
            ]}
            value={groupBy}
            onValueChange={(v) => {
              setSelected(null);
              setShowAll(false);
              setGroupBy(v as DispatchBoardGroupBy);
            }}
          />
          {areas && areas.length > 0 && (
            <div className="w-full @md:w-48">
            <Select
              size="sm"
              aria-label="Service area"
              options={[{ value: "", label: "All service areas", icon: <MapPin /> }, ...areas.map((a) => ({ value: a, label: a, description: plural(areaCounts.get(a) ?? 0, { one: "visit", other: "visits" }), icon: <MapPin /> }))]}
              value={area}
              onValueChange={(v) => {
                setSelected(null);
                setArea(v);
              }}
            />
            </div>
          )}
          <div className="w-full @md:w-44">
          <Input
            size="sm"
            type="search"
            aria-label={`Search ${personLabel.other} and clients`}
            placeholder="Search"
            leadingIcon={<Search />}
            value={query}
            onValueChange={(v) => {
              setSelected(null);
              setQuery(v);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault();
                setQuery("");
              }
            }}
          />
          </div>
          {action}
          {onVisitCreate && (
            <Button size="sm" leadingIcon={<Plus />} aria-haspopup="dialog" onClick={() => setCreating(true)}>
              New visit
            </Button>
          )}
        </div>
      </header>

      <div className="m-3 mt-5 rounded-nested bg-inset p-1 @2xl:m-5 @2xl:mt-5">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-2 px-2.5 py-2">
          <SubHeading className="flex items-center gap-2 text-label font-medium leading-5 text-ink-muted">
            <CalendarDays aria-hidden size={16} strokeWidth={1.5} />
            {caption}
          </SubHeading>
          {view === "day" && (
            <ul aria-label="Legend" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption leading-4 text-ink-muted">
              {STATUS_ORDER.map((s) => (
                <li key={s} className="flex items-center gap-1.5">
                  <span aria-hidden className={`size-2.5 rounded-micro ${STATUS[s].swatch}`} />
                  {STATUS[s].label}
                </li>
              ))}
            </ul>
          )}
        </div>

        {view === "day" ? (
          <div ref={scroller} className="overflow-x-auto rounded-control bg-panel shadow-hairline [scrollbar-width:thin]">
            <div role="table" aria-label={`${caption}: visits by time`} className="min-w-[1000px] @3xl:min-w-[1080px]">
              <div role="row" className="grid h-8 grid-cols-[136px_minmax(0,1fr)] @md:grid-cols-[168px_minmax(0,1fr)] border-b border-line-faint @3xl:grid-cols-[208px_minmax(0,1fr)]">
                <div role="columnheader" className="sticky left-0 z-30 flex min-w-0 items-center border-e border-line-faint bg-inset px-3.5 text-caption leading-4 text-ink-muted">
                  <span className="truncate">{groupBy === "people" ? `${capital(personLabel.one)} · hours` : "Client · service"}</span>
                </div>
                <div role="columnheader" className="relative text-caption leading-4 text-ink-muted">
                  <span className="sr-only">Time of day</span>
                  {/* The now pill takes the place of the hour label it would cover. */}
                  {hourMarks.filter((h) => !showNow || nowMinutes === null || nowMinutes < h * 60 - 25 || nowMinutes > h * 60 + 50).map((h) => (
                    <span key={h} aria-hidden className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap ps-1.5 tabular-nums" style={{ left: pct(h * 60) }}>
                      {hourLabel(h)}
                    </span>
                  ))}
                  {showNow && now && (
                    <span className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-mini bg-contrast px-1.5 py-0.5 font-semibold text-on-contrast tabular-nums" style={{ left: pct(nowMinutes!) }}>
                      <span className="sr-only">Now, </span>
                      {clock(now)}
                    </span>
                  )}
                </div>
              </div>

              <div role="row" className="grid h-16 grid-cols-[136px_minmax(0,1fr)] @md:grid-cols-[168px_minmax(0,1fr)] border-b border-line-faint @3xl:grid-cols-[208px_minmax(0,1fr)]">
                <div role="rowheader" className="sticky left-0 z-30 flex min-w-0 items-center gap-2.5 border-e border-line-faint bg-inset px-3.5">
                  <span className={`hidden size-8 shrink-0 place-items-center rounded-chip @md:grid ${tone.tile}`}>
                    <SummaryIcon aria-hidden size={16} strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0">
                    <span className={`block truncate text-body font-medium leading-5 ${tone.text}`}>{coverage.title}</span>
                    {coverage.detail && <span className="block truncate text-caption leading-4 text-ink-muted tabular-nums">{coverage.detail}</span>}
                  </span>
                </div>
                <div role="cell" className="relative">
                  <Track marks={hourMarks} pct={pct} now={showNow ? nowMinutes : null} />
                  {coverage.message && <Banner icon={(coverage.tone ?? "positive") === "positive" ? <Check aria-hidden size={14} strokeWidth={2} className="shrink-0" /> : <Info aria-hidden size={14} strokeWidth={1.75} className="shrink-0" />}>{coverage.message}</Banner>}
                </div>
              </div>

              {rows.map((row) => (
                <div key={row.key} role="row" className="grid h-14 grid-cols-[136px_minmax(0,1fr)] @md:grid-cols-[168px_minmax(0,1fr)] border-b border-line-faint last:border-b-0 @3xl:grid-cols-[208px_minmax(0,1fr)]">
                  <div role="rowheader" className="sticky left-0 z-30 flex min-w-0 items-center gap-2.5 border-e border-line-faint bg-inset px-3.5">
                    {/* On a phone the name needs the room more than the face does. */}
                    <span className="hidden shrink-0 @md:block">
                      {groupBy === "people" ? (
                        <Avatar name={row.title} src={row.src} size="sm" className={row.absence ? "opacity-60 grayscale" : ""} aria-hidden />
                      ) : (
                        <Avatar name={row.title} size="sm" shape="square" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className={`block truncate text-body font-medium leading-5 ${row.absence ? "text-ink-muted" : "text-ink"}`}>{row.title}</span>
                      <span className={`block truncate text-caption leading-4 tabular-nums ${row.absence ? "text-critical-ink" : "text-ink-muted"}`}>{row.subtitle}</span>
                    </span>
                  </div>
                  <div role="cell" className="relative">
                    <Track marks={hourMarks} pct={pct} now={showNow ? nowMinutes : null} />
                    {row.absence ? (
                      <Banner icon={<Info aria-hidden size={14} strokeWidth={1.75} className="shrink-0" />}>{row.absence}</Banner>
                    ) : (
                      row.visits.map((visit, i) => {
                        const previous = row.visits[i - 1];
                        const minutes = (+visit.end - +visit.start) / 60_000;
                        const label = groupBy === "people" ? short(visit.client) : short(personById.get(visit.person)?.name ?? "");
                        const open = selected?.id === visit.id;
                        return (
                          <VisitBlock
                            key={visit.id}
                            visit={visit}
                            previous={groupBy === "people" ? previous : undefined}
                            label={label}
                            time={minutes < 75 ? clock(visit.start) : `${clock(visit.start)} – ${clock(visit.end)}`}
                            pct={pct}
                            open={open}
                            flash={flash === visit.id}
                            onToggle={(anchor) => setSelected(open ? null : { id: visit.id, anchor })}
                          />
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
            {!rows.length && (
              <p className="px-4 py-8 text-center text-body text-ink-muted">
                No {rowNoun.other} match{q ? ` “${query.trim()}”` : ""}
                {area ? ` in ${area}` : ""}.
              </p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-control bg-panel shadow-hairline [scrollbar-width:thin]">
            <table className="w-full min-w-[860px] border-collapse text-label">
              <caption className="sr-only">{caption}: hours and visits per day</caption>
              <thead>
                <tr className="h-8 border-b border-line-faint text-caption leading-4 text-ink-muted">
                  <th scope="col" className="sticky left-0 z-10 w-[208px] border-e border-line-faint bg-inset px-3.5 text-start font-normal">
                    {groupBy === "people" ? `${capital(personLabel.one)} · hours` : "Client · hours"}
                  </th>
                  {weekDays.map((d) => {
                    const today = now ? sameDay(d, now) : false;
                    return (
                      <th key={+d} scope="col" className={`px-2 text-start font-normal tabular-nums ${today ? "font-medium text-ink" : ""}`} aria-current={today ? "date" : undefined}>
                        {`${fmt(d, { weekday: "short" })} ${d.getDate()}`}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {weekRows.map((row) => (
                  <tr key={row.key} className="h-14 border-b border-line-faint last:border-b-0">
                    <th scope="row" className="sticky left-0 z-10 border-e border-line-faint bg-inset px-3.5 text-start font-normal">
                      <span className="flex items-center gap-2.5">
                        <Avatar name={row.title} src={row.src} size="sm" shape={groupBy === "people" ? "circle" : "square"} className="shrink-0" aria-hidden />
                        <span className="min-w-0">
                          <span className="block truncate text-body font-medium leading-5 text-ink">{row.title}</span>
                          <span className="block truncate text-caption leading-4 text-ink-muted tabular-nums">{row.subtitle}</span>
                        </span>
                      </span>
                    </th>
                    {row.days.map((day, i) => {
                      const d = weekDays[i];
                      const today = now ? sameDay(d, now) : false;
                      return (
                        <td key={i} className={`px-1.5 ${today ? "bg-inset" : ""}`}>
                          {day.visits ? (
                            <button
                              type="button"
                              onClick={() => {
                                setDate(d);
                                setView("day");
                              }}
                              aria-label={`${row.title}, ${fmt(d, { weekday: "long", month: "long", day: "numeric" })}: ${day.hours.toFixed(1)} hours, ${plural(day.visits, { one: "visit", other: "visits" })}. Open the day.`}
                              className={`flex h-11 w-full cursor-pointer flex-col justify-center gap-1.5 rounded-control-xs px-2 text-start transition-colors hover:bg-tint ${focusRing}`}
                            >
                              <span className="flex items-baseline justify-between gap-2">
                                <span className="text-label font-medium leading-4 text-ink tabular-nums">{day.hours.toFixed(1)} h</span>
                                <span className="text-caption leading-4 text-ink-muted tabular-nums">{day.visits}</span>
                              </span>
                              <span aria-hidden className="h-1 overflow-hidden rounded-full bg-rail">
                                <span className="block h-full rounded-full bg-ink-faint" style={{ width: `${Math.min(100, (day.hours / busiest) * 100)}%` }} />
                              </span>
                            </button>
                          ) : (
                            <span className="block px-2 text-caption text-ink-faint">Off</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {!weekRows.length && <p className="px-4 py-8 text-center text-body text-ink-muted">No visits this week{q || area ? " match the filters" : ""}.</p>}
          </div>
        )}

        <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-6 gap-y-1 px-2.5 py-1.5 text-caption leading-4 text-ink-muted">
          {view === "day" ? (
            <span className="flex items-center gap-2 tabular-nums">
              {rows.length ? `Showing ${rows.length} of ${plural(ordered.length, rowNoun)}` : null}
              {(ordered.length > rows.length || showAll) && !q && !area && (
                <Button variant="ghost" size="xs" onClick={() => setShowAll((v) => !v)}>
                  {showAll ? "Show fewer" : "Show all"}
                </Button>
              )}
            </span>
          ) : (
            <span className="tabular-nums">{plural(weekRows.length, rowNoun)} this week</span>
          )}
          <span>{view === "day" ? "Dotted links are travel time between visits" : "Select a day to open it"}</span>
        </div>
      </div>

      {selected && selectedVisit && (
        <VisitCard
          key={selected.id}
          visit={selectedVisit}
          person={personById.get(selectedVisit.person)}
          anchor={selected.anchor}
          headingLevel={headingLevel}
          personLabel={personLabel}
          onClose={() => setSelected(null)}
          onOpen={onVisitOpen}
          onMessage={onMessage}
        />
      )}

      {onVisitCreate && (
        <NewVisitDialog
          open={creating}
          onOpenChange={setCreating}
          date={date}
          now={now}
          dayStart={dayStart}
          dayEnd={dayEnd}
          people={people.filter((p) => !offToday.has(p.id))}
          personLabel={personLabel}
          visits={dayVisits}
          services={services}
          onCreate={(draft) => {
            awaitingNew.current = new Set(visits.map((v) => v.id));
            setShowAll(true);
            setSelected(null);
            if (view !== "day") setView("day");
            onVisitCreate(draft);
          }}
        />
      )}
    </section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Parts of a row                                                                                 */
/* ---------------------------------------------------------------------------------------------- */

/** Hour lines and the now line, behind a row's visits. */
function Track({ marks, pct, now }: { marks: number[]; pct: (minutes: number) => string; now: number | null }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {marks.slice(1).map((h) => (
        <span key={h} className="absolute inset-y-0 border-s border-dashed border-line-soft" style={{ left: pct(h * 60) }} />
      ))}
      {now !== null && <span className="absolute inset-y-0 z-20 w-px -translate-x-1/2 bg-ink" style={{ left: pct(now) }} />}
    </div>
  );
}

function Banner({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="absolute inset-x-2 inset-y-2.5 z-10 flex items-center gap-2 rounded-chip border border-dashed border-line bg-panel px-3 text-label leading-5 text-ink-muted">
      {icon}
      <span className="truncate">{children}</span>
    </p>
  );
}

function VisitBlock({
  visit,
  previous,
  label,
  time,
  pct,
  open,
  flash,
  onToggle,
}: {
  visit: DispatchBoardVisit;
  previous?: DispatchBoardVisit;
  label: string;
  time: string;
  pct: (minutes: number) => string;
  open: boolean;
  flash: boolean;
  onToggle: (anchor: HTMLElement) => void;
}) {
  const s = STATUS[visit.status];
  return (
    <>
      {visit.travel && previous && +visit.start > +previous.end ? (
        <span
          aria-hidden
          className="absolute top-1/2 flex -translate-y-1/2 items-center justify-center px-1"
          style={{ left: pct(minutesOf(previous.end)), width: `calc(${pct(minutesOf(visit.start))} - ${pct(minutesOf(previous.end))})` }}
        >
          <span className="absolute inset-x-1.5 top-1/2 border-t-[1.5px] border-dotted border-line" />
          <span className="relative bg-panel px-1 text-caption leading-4 text-ink-muted tabular-nums">{visit.travel}m</span>
        </span>
      ) : null}
      <button
        type="button"
        data-visit={visit.id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${visit.client}, ${clockFull(visit.start)} to ${clockFull(visit.end)}, ${s.label}`}
        onClick={(e) => onToggle(e.currentTarget)}
        className={`absolute inset-y-2 z-10 flex min-w-0 cursor-pointer flex-col justify-center overflow-hidden rounded-chip px-2 text-start transition-[box-shadow,translate] duration-150 hover:-translate-y-px hover:shadow-resting motion-reduce:transition-none ${s.block} ${
          open ? "z-20 shadow-floating outline-2 outline-offset-1 outline-signal" : ""
        } ${flash ? "outline-2 outline-offset-1 outline-positive" : ""} ${focusRing}`}
        style={{ left: `calc(${pct(minutesOf(visit.start))} + 2px)`, width: `calc(${pct(minutesOf(visit.end))} - ${pct(minutesOf(visit.start))} - 4px)` }}
      >
        <span className="flex min-w-0 items-center gap-1 text-label font-medium leading-4">
          {visit.status === "completed" ? <Check aria-hidden size={12} strokeWidth={2.5} className="shrink-0 text-ink-muted" /> : null}
          <span className="truncate">{label}</span>
        </span>
        <span className={`truncate text-caption leading-4 tabular-nums ${s.time}`}>{time}</span>
      </button>
    </>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* The visit card                                                                                 */
/* ---------------------------------------------------------------------------------------------- */

function VisitCard({
  visit,
  person,
  anchor,
  headingLevel,
  personLabel,
  onClose,
  onOpen,
  onMessage,
}: {
  visit: DispatchBoardVisit;
  person?: DispatchBoardPerson;
  anchor: HTMLElement;
  headingLevel: HeadingLevel;
  personLabel: { one: string; other: string };
  onClose: () => void;
  onOpen?: (visit: DispatchBoardVisit) => void;
  onMessage?: (visit: DispatchBoardVisit, text: string) => void;
}) {
  const CardHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const reduce = useReduceMotion();
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const first = person?.name.split(" ")[0] ?? "them";
  const { refs, floatingStyles, context } = useFloating({
    open: true,
    onOpenChange: (open, event, reason) => {
      claimEscape(event, reason);
      if (!open) onClose();
    },
    elements: { reference: anchor },
    placement: "bottom",
    whileElementsMounted: autoUpdate,
    middleware: [offset(8), flip({ padding: 8, fallbackPlacements: ["top", "right-start", "left-start"] }), shift({ padding: 8 })],
  });
  const { getFloatingProps } = useInteractions([
    // A press on the visit that opened it toggles it shut through that visit's own click.
    useLayerDismiss(context, { outsidePress: (event) => !anchor.contains(event.target as Node) }),
    useRole(context, { role: "dialog" }),
  ]);
  const host = useLayerHost(anchor, true);
  if (!host.root) return null;

  const s = STATUS[visit.status];
  const send = (e?: SubmitEvent<HTMLFormElement>) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || !onMessage) return;
    onMessage(visit, text);
    setSent(text);
    setDraft("");
    setComposing(false);
  };
  const facts: [string, ReactNode][] = [
    ["Time", `${clockFull(visit.start)} to ${clockFull(visit.end)}`],
    [
      capital(personLabel.one),
      <span key="p" className="flex items-center justify-end gap-1.5">
        {person && <Avatar name={person.name} src={person.src} size="xs" aria-hidden />}
        {person?.name ?? "Unassigned"}
      </span>,
    ],
    [
      "Check-in",
      <span key="c" className="flex items-center justify-end gap-1.5">
        {visit.verified && <Check aria-hidden size={14} strokeWidth={2.25} className="text-positive-ink" />}
        {visit.checkIn ?? "Not yet due"}
      </span>,
    ],
  ];
  if (visit.note)
    facts.push([
      "Note",
      <span key="n" className="flex items-center justify-end gap-1.5">
        <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-caution" />
        {visit.note}
      </span>,
    ]);

  return (
    <FloatingPortal root={host.root}>
      <FloatingFocusManager context={context} modal={false}>
        <div ref={refs.setFloating} style={floatingStyles} aria-labelledby={`${id}-title`} {...getFloatingProps()} className={`z-50 w-[340px] max-w-[calc(100vw-16px)] outline-none ${host.dark ? "dark" : ""}`}>
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={reduce ? { duration: 0.1 } : springs.snap}
            className="rounded-menu bg-float p-3.5 text-ink shadow-floating"
          >
            <div className="flex items-start gap-2.5">
              <Avatar name={visit.client} size="md" shape="square" aria-hidden className="shrink-0" />
              <div className="min-w-0 flex-1">
                <CardHeading id={`${id}-title`} className="truncate text-body-lg font-semibold leading-5 text-ink">
                  {visit.client}
                </CardHeading>
                <p className="truncate text-label leading-5 text-ink-muted">{[visit.service, visit.area].filter(Boolean).join(" · ")}</p>
              </div>
              <IconButton aria-label="Close" variant="ghost" size="xs" onClick={onClose}>
                <X strokeWidth={1.5} />
              </IconButton>
            </div>
            <div className="mt-2">
              <Badge tone={s.tone} dot>
                {s.label}
              </Badge>
            </div>

            <dl className="mt-3 rounded-control bg-inset px-3">
              {facts.map(([term, value]) => (
                <div key={term} className="flex min-h-9 items-center justify-between gap-3 border-b border-line-faint py-1.5 text-label leading-5 last:border-b-0">
                  <dt className="shrink-0 text-ink-muted">{term}</dt>
                  <dd className="min-w-0 text-end font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>

            {composing && onMessage ? (
              <form className="mt-3 flex flex-col gap-2" onSubmit={send}>
                <Textarea
                  aria-label={`Message to ${person?.name ?? `the ${personLabel.one}`}`}
                  autoFocus
                  minRows={2}
                  maxRows={5}
                  value={draft}
                  onValueChange={setDraft}
                  placeholder={`Message ${first} about ${short(visit.client)}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setComposing(false);
                    }
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-caption text-ink-muted">⌘ Enter to send</span>
                  <span className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setComposing(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" leadingIcon={<Send />} disabled={!draft.trim()}>
                      Send
                    </Button>
                  </span>
                </div>
              </form>
            ) : (
              (onOpen || onMessage) && (
                <div className="mt-3 flex gap-2">
                  {onOpen && (
                    <Button size="sm" className="flex-1" trailingIcon={<ChevronRight />} onClick={() => onOpen(visit)}>
                      Open visit
                    </Button>
                  )}
                  {onMessage && (
                    <Button variant="secondary" size="sm" className={onOpen ? "" : "flex-1"} leadingIcon={<MessageCircle />} onClick={() => setComposing(true)}>
                      Message
                    </Button>
                  )}
                </div>
              )
            )}
            <p role="status" className={sent ? "mt-2 truncate text-caption leading-4 text-ink-muted" : "sr-only"}>
              {sent ? `Sent to ${first} · “${sent}”` : ""}
            </p>
          </motion.div>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* New visit                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

function NewVisitDialog({
  open,
  onOpenChange,
  date,
  now,
  dayStart,
  dayEnd,
  people,
  personLabel,
  visits,
  services,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: Date;
  now: Date | null;
  dayStart: number;
  dayEnd: number;
  people: DispatchBoardPerson[];
  personLabel: { one: string; other: string };
  visits: DispatchBoardVisit[];
  services?: string[];
  onCreate: (draft: DispatchBoardDraft) => void;
}) {
  const formId = useId();
  const [client, setClient] = useState("");
  const [service, setService] = useState(services?.[0] ?? "");
  const [person, setPerson] = useState(people[0]?.id ?? "");
  const [length, setLength] = useState("90");
  const [start, setStart] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const minutes = Number(length);

  // Each time it opens: the first person, and their next free slot that day (from now, when it is today).
  const suggest = (who: string, mins: number) => {
    const from = now && sameDay(now, date) && minutesOf(now) > dayStart * 60 ? now : new Date(date.getFullYear(), date.getMonth(), date.getDate(), dayStart);
    const slot = workNextFree({ minutes: mins, from, resources: [who], busy: (r) => visits.filter((v) => v.person === r), openHour: dayStart, closeHour: dayEnd, days: 1 });
    return slot && sameDay(slot.start, date) ? hhmm(slot.start) : null;
  };
  useEffect(() => {
    if (!open) return;
    const who = people[0]?.id ?? "";
    setClient("");
    setTried(false);
    setPerson(who);
    setService(services?.[0] ?? "");
    setStart(who ? suggest(who, minutes) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const from = start ? atTime(date, start) : null;
  const to = from ? new Date(+from + minutes * 60_000) : null;
  const theirs = visits.filter((v) => v.person === person);
  const clash = from && to ? workClash(theirs, from, to) : undefined;
  const late = to ? minutesOf(to) > dayEnd * 60 || !sameDay(to, date) : false;
  const name = client.trim();
  const errors = {
    client: !name ? "Enter the client's name." : undefined,
    start: !from ? "Pick a start time." : clash ? `Overlaps ${short(clash.client)} (${clock(clash.start)} – ${clock(clash.end)}). Pick another time or ${personLabel.one}.` : late ? `Ends after ${hourLabel(dayEnd)}. Pick an earlier time.` : undefined,
  };
  const valid = !errors.client && !errors.start;

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (!valid || !from || !to) return;
    onCreate({ person, client: name, service: service || undefined, area: people.find((p) => p.id === person)?.area, start: from, end: to });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New visit"
      description={`Adds a confirmed visit on ${fmt(date, { weekday: "long", month: "long", day: "numeric" })}.`}
      footer={({ close }) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form={formId}>
            Add visit
          </Button>
        </>
      )}
    >
      <form id={formId} noValidate onSubmit={submit} className="grid gap-4 pb-1">
        <Input label="Client" placeholder="e.g. Walter Pruitt" value={client} onValueChange={setClient} error={tried ? errors.client : undefined} required />
        <div className="grid gap-3 sm:grid-cols-2">
          {services && services.length > 0 && <Select label="Service" options={services.map((s) => ({ value: s, label: s }))} value={service} onValueChange={setService} />}
          <Select
            label={capital(personLabel.one)}
            options={people.map((p) => ({ value: p.id, label: p.name, description: [p.role, p.area].filter(Boolean).join(" · ") || undefined }))}
            value={person}
            onValueChange={(v) => {
              setPerson(v);
              if (!start || (start && workClash(visits.filter((x) => x.person === v), atTime(date, start), new Date(+atTime(date, start) + minutes * 60_000)))) setStart(suggest(v, minutes));
            }}
          />
          <TimePicker
            label="Starts"
            step={30}
            hourCycle={12}
            min={`${String(dayStart).padStart(2, "0")}:00`}
            max={hhmm(new Date(2000, 0, 1, dayEnd, -minutes))}
            isTimeDisabled={(t) => !!workClash(theirs, atTime(date, t), new Date(+atTime(date, t) + minutes * 60_000))}
            value={start}
            onValueChange={setStart}
            error={tried ? errors.start : undefined}
            hint={!tried || !errors.start ? (from && to ? `${clockFull(from)} to ${clockFull(to)}${clash ? " · overlaps a visit" : ""}` : "Booked times are greyed out") : undefined}
          />
          <Select label="Length" options={LENGTHS.map((m) => ({ value: String(m), label: lengthLabel(m) }))} value={length} onValueChange={setLength} />
        </div>
      </form>
    </Dialog>
  );
}
