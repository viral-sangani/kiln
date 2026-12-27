/*!
 * Kiln · Porcelain · Planner calendar
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/calendars/one/planner.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Tabs, Button, Icon button, Checkbox, Radio group, Avatar and Badge with Porcelain
 * tokens, events coloured by the theme's five hues (wash, ink and bar); events, to-dos and every handler are props, and the block keeps only
 * view state; arrow keys move between days and events in the week (one Tab stop), and the month is an APG date grid;
 * a list replaces the time grid in a narrow container, and the to-do sidebar becomes a drawer; the event card is a
 * floating-ui dialog that mounts where useLayerHost says; the next-up card and the now-line follow a clock that starts
 * after mount (or a pinned `now`); Motion with reduced motion; no event editor, a slot click hands the time to the caller.
 */
"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type ComponentProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FloatingFocusManager, FloatingPortal, autoUpdate, flip, offset, shift, useFloating, useInteractions, useRole } from "@floating-ui/react";
import {
  AlignLeft,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ListTodo,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { claimEscape, useLayerHost } from "../../../core/layer.js";
import { useLayerDismiss } from "../../../core/layer-dismiss.js";
import {
  addDays,
  addMonths,
  dayKey,
  eventLanes,
  formatDuration,
  formatHour,
  formatTime,
  formatTimeRange,
  isoWeek,
  minutesOf,
  monthGridDays,
  nextUpEvent,
  sameDay,
  startOfDay,
  startOfWeek,
  useNarrowerThan,
  useNow,
} from "../../../core/panelo-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Checkbox } from "../components/choice/checkbox.js";
import { RadioGroup } from "../components/choice/radio-group.js";
import { Avatar } from "../components/data-display/avatar.js";
import { Tabs } from "../components/navigation/tabs.js";
import type { HeadingLevel } from "./parts.js";
import { useMergedRefs } from "../../../core/refs.js";

export type PlannerView = "day" | "week" | "month";
/** An event's colour, from the theme's hues: the accent, green, amber, red or plum. */
export type PlannerEventColor = "accent" | "green" | "amber" | "red" | "plum";
export type PlannerReply = "yes" | "no" | "maybe";

export interface PlannerPerson {
  id: string;
  name: string;
  /** A photo URL. Without one the avatar shows initials. */
  src?: string;
}

export interface PlannerEvent {
  id: string;
  /** e.g. "Design review". */
  title: string;
  start: Date;
  /** After `start`, on the same day. */
  end: Date;
  /** A colour to group events by, e.g. "plum" for client work. Leave out for neutral grey. */
  color?: PlannerEventColor;
  /** e.g. "Studio, room 2". */
  location?: string;
  /** Notes shown on the event card. */
  description?: string;
  /** Who is invited, the organiser first. */
  people?: PlannerPerson[];
  /** Each guest's reply, by person id. The organiser counts as going. */
  replies?: Record<string, PlannerReply>;
  /** Your own reply, shown in the card's "Going?" choice. */
  rsvp?: PlannerReply;
  /** A video call link. The card and the next-up card show "Join". */
  meetingUrl?: string;
}

export interface PlannerTodo {
  id: string;
  /** e.g. "Send the pricing copy". */
  label: string;
  done: boolean;
  /** The id of its group in `todoGroups`. */
  group?: string;
}

export interface PlannerTodoGroup {
  id: string;
  /** e.g. "This week". */
  label: string;
  /** Start folded shut. */
  defaultClosed?: boolean;
}

export interface PlannerCalendarProps extends Omit<ComponentProps<"section">, "action" | "title"> {
  /** A small line over the period, e.g. "Studio planner". The period ("December 2026") is the heading's text. */
  title?: ReactNode;
  /** One control at the end of the header, e.g. a "New event" button. */
  action?: ReactNode;
  /** Heading level for the period; the event card and the to-do sidebar are one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** The events to show. Change them through the handlers below. */
  events: PlannerEvent[];
  /** The view, when you control it. */
  view?: PlannerView;
  /** The view to start in (default "week"). */
  defaultView?: PlannerView;
  /** Called when the view changes. */
  onViewChange?: (view: PlannerView) => void;
  /** The day in focus, when you control it: its week or month is shown. */
  date?: Date;
  /** The day to start on (default today). */
  defaultDate?: Date;
  /** Called when the day in focus changes (paging, Today, or keyboard moves). */
  onDateChange?: (date: Date) => void;
  /** Pin "now", e.g. for tests and screenshots. Otherwise the real clock, read after mount and every 30 seconds. */
  now?: Date;
  /** The first day of the week: 0 Sunday or 1 Monday (default 1). */
  weekStartsOn?: 0 | 1;
  /** Show 24-hour times, e.g. "14:30". */
  hour24?: boolean;
  /** Show Saturday and Sunday in the week view (default true). */
  showWeekends?: boolean;
  /** The hour the day and week views scroll to (default 8). */
  startHour?: number;
  /** One hour's height in px (default 56). */
  hourHeight?: number;
  /** To-dos for the sidebar. Without them there is no sidebar. */
  todos?: PlannerTodo[];
  /** The to-do groups, in order. To-dos without a known group go under "To-dos". */
  todoGroups?: PlannerTodoGroup[];
  /** Called when a to-do is ticked or unticked. */
  onTodoToggle?: (id: string, done: boolean) => void;
  /** Called with a new to-do from a group's "Add to-do" row. Without it there is no such row. */
  onTodoCreate?: (groupId: string | undefined, label: string) => void;
  /** Called when an event's card opens. */
  onEventOpen?: (event: PlannerEvent) => void;
  /** Called with an empty slot's start and end (an hour) when someone clicks it in the day or week view. */
  onSlotSelect?: (slot: { start: Date; end: Date }) => void;
  /** Adds Edit to the event card. */
  onEventEdit?: (event: PlannerEvent) => void;
  /** Adds Delete to the event card. */
  onEventDelete?: (event: PlannerEvent) => void;
  /** Adds the "Going?" choice to the event card. */
  onRsvp?: (event: PlannerEvent, reply: PlannerReply) => void;
  /** Called by Join. Without it, Join opens `meetingUrl` in a new tab. */
  onJoin?: (event: PlannerEvent) => void;
}

// Each colour's bar, wash and ink. The first four are the theme's own roles, whose ink on wash is a contrast-checked pair
// in both modes; plum is a chart hue, mixed into the panel for its wash and into the text colour for its ink.
const role = (name: string) => ({ "--event": `var(--kiln-${name})`, "--event-wash": `var(--kiln-${name}-wash)`, "--event-ink": `var(--kiln-${name}-ink)` });
const LOOKS: Record<PlannerEventColor | "plain", Record<string, string>> = {
  accent: role("signal"),
  green: role("positive"),
  amber: role("caution"),
  red: role("critical"),
  plum: {
    "--event": "var(--kiln-viz-5)",
    "--event-wash": "color-mix(in oklab, var(--kiln-viz-5) 16%, var(--kiln-panel))",
    "--event-ink": "color-mix(in oklab, var(--kiln-viz-5) 40%, var(--kiln-ink))",
  },
  plain: { "--event": "var(--kiln-ink-faint)", "--event-wash": "var(--kiln-inset)", "--event-ink": "var(--kiln-ink-muted)" },
};
const swatch = (e: PlannerEvent) => LOOKS[e.color ?? "plain"] as CSSProperties;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const GUTTER = 64;
const fmt = (d: Date, options: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-US", options);
const longDay = (d: Date) => fmt(d, { weekday: "long", month: "long", day: "numeric" });
const byStart = (a: PlannerEvent, b: PlannerEvent) => +a.start - +b.start || +a.end - +b.end;

interface Selected {
  id: string;
  anchor: HTMLElement;
}

export function PlannerCalendar({
  title,
  action,
  headingLevel = 2,
  events,
  view: viewProp,
  defaultView = "week",
  onViewChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  now: nowProp,
  weekStartsOn = 1,
  hour24 = false,
  showWeekends = true,
  startHour = 8,
  hourHeight = 56,
  todos,
  todoGroups = [],
  onTodoToggle,
  onTodoCreate,
  onEventOpen,
  onSlotSelect,
  onEventEdit,
  onEventDelete,
  onRsvp,
  onJoin,
  className = "",
  ref,
  ...rest
}: PlannerCalendarProps) {
  const Heading = `h${headingLevel}` as const;
  const id = useId();
  const reduce = useReduceMotion();
  const rootRef = useRef<HTMLElement>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const now = useNow(nowProp);
  const [view, setView] = useControllableState(viewProp, defaultView, onViewChange);
  // Before the clock is read after mount, today is unknown; until then the first render uses defaultDate or a fixed
  // day, so the server and the first client render match.
  const [date, setDateState] = useControllableState(dateProp, () => startOfDay(defaultDate ?? nowProp ?? new Date(2026, 0, 5)), onDateChange);
  const dateFollowsClock = useRef(!dateProp && !defaultDate && !nowProp);
  useEffect(() => {
    if (dateFollowsClock.current && now) {
      dateFollowsClock.current = false;
      setDateState(startOfDay(now));
    }
  }, [now, setDateState]);
  const setDate = (d: Date) => {
    dateFollowsClock.current = false;
    setDateState(startOfDay(d));
  };

  const narrow = useNarrowerThan(rootRef, 640);
  const drawerMode = useNarrowerThan(rootRef, 960);
  const [drawer, setDrawer] = useState(false);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const hasSidebar = todos !== undefined;

  const weekStart = startOfWeek(date, weekStartsOn);
  const days = view === "day" ? [date] : Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).filter((d) => showWeekends || (d.getDay() !== 0 && d.getDay() !== 6));
  const sorted = useMemo(() => [...events].sort(byStart), [events]);
  const selectedEvent = selected ? events.find((e) => e.id === selected.id) : undefined;

  const openEvent = (event: PlannerEvent, anchor: HTMLElement) => {
    if (selected?.id === event.id) return setSelected(null);
    setSelected({ id: event.id, anchor });
    onEventOpen?.(event);
  };

  const page = (dir: -1 | 1) => setDate(view === "month" ? addMonths(date, dir) : addDays(date, view === "day" ? dir : dir * 7));
  const first = days[0] ?? date;
  const last = days[days.length - 1] ?? date;
  const periodLabel =
    view === "day"
      ? fmt(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
      : view === "month" || first.getMonth() === last.getMonth()
        ? fmt(view === "month" ? date : first, { month: "long", year: "numeric" })
        : first.getFullYear() === last.getFullYear()
          ? `${fmt(first, { month: "short" })} – ${fmt(last, { month: "short", year: "numeric" })}`
          : `${fmt(first, { month: "short", year: "numeric" })} – ${fmt(last, { month: "short", year: "numeric" })}`;
  const unit = view === "day" ? "day" : view === "week" ? "week" : "month";
  const spoken = view === "week" ? `Week ${isoWeek(first)}, ${fmt(first, { month: "long", day: "numeric" })} to ${fmt(last, { month: "long", day: "numeric", year: "numeric" })}` : periodLabel;

  const upcoming = now ? nextUpEvent(sorted.filter((e) => !dismissed.includes(e.id)), now, 60) : undefined;
  const showDrawerToggle = hasSidebar && drawerMode;

  const viewSwitch = (
    <Tabs
      variant="pill"
      size="sm"
      layout="stretch"
      label="View"
      items={[
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
      ]}
      value={view}
      onValueChange={(v) => setView(v as PlannerView)}
    />
  );
  const paging = (
    <div className="flex shrink-0 items-center gap-1">
      <IconButton aria-label={`Previous ${unit}`} variant="ghost" size="sm" onClick={() => page(-1)}>
        <ChevronLeft strokeWidth={1.5} />
      </IconButton>
      <IconButton aria-label={`Next ${unit}`} variant="ghost" size="sm" onClick={() => page(1)}>
        <ChevronRight strokeWidth={1.5} />
      </IconButton>
    </div>
  );
  const today = (
    <Button variant="secondary" size="sm" className="shrink-0" onClick={() => setDate(now ?? new Date())}>
      Today
    </Button>
  );

  return (
    <section {...rest} ref={rootRefs} aria-labelledby={`${id}-period`} className={`@container relative flex h-full min-h-[560px] w-full overflow-hidden rounded-panel bg-panel text-ink shadow-resting ${className}`}>
      {hasSidebar && !drawerMode && (
        <TodoSidebar
          className="w-72 shrink-0 border-e border-line-faint"
          headingLevel={headingLevel}
          todos={todos}
          groups={todoGroups}
          onToggle={onTodoToggle}
          onCreate={onTodoCreate}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 flex-col gap-2 border-b border-line-faint px-4 py-3 @3xl:px-5">
          {/* Narrow: the period with paging, then the view switch with Today. Wide: one row. */}
          <div className="flex min-w-0 items-center gap-3">
            {showDrawerToggle && (
              <IconButton aria-label="To-dos" aria-expanded={drawer} aria-controls={`${id}-todos`} variant="ghost" size="sm" onClick={() => setDrawer(true)}>
                <ListTodo strokeWidth={1.5} />
              </IconButton>
            )}
            <div className="min-w-0 flex-1">
              {title && <p className="truncate text-caption font-medium leading-4 text-ink-muted">{title}</p>}
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                <Heading id={`${id}-period`} className="text-balance text-title-sm font-semibold leading-6 tracking-[-0.01em] text-ink">
                  {periodLabel}
                </Heading>
                {view === "week" && <span className="shrink-0 text-body font-medium leading-6 text-ink-muted tabular-nums">Week {isoWeek(first)}</span>}
              </div>
              <p role="status" className="sr-only">
                {spoken}
              </p>
            </div>
            {narrow ? paging : (
              <>
                {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
                <div className="shrink-0">{viewSwitch}</div>
                {paging}
                {today}
              </>
            )}
          </div>
          {narrow && (
            <div className="flex min-w-0 items-center gap-2">
              <div className="min-w-0 flex-1">{viewSwitch}</div>
              {today}
              {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
            </div>
          )}
        </header>

        {narrow && upcoming && (
          <NextUp event={upcoming} now={now!} reduce={reduce} className="mx-3 mt-3" onOpen={openEvent} onJoin={onJoin} onDismiss={() => setDismissed([...dismissed, upcoming.id])} />
        )}

        {view === "month" ? (
          <MonthGrid
            labelledBy={`${id}-period`}
            date={date}
            now={now}
            weekStartsOn={weekStartsOn}
            events={sorted}
            selectedId={selected?.id}
            narrow={narrow}
            onMove={setDate}
            onOpenDay={(d) => {
              setDate(d);
              setView("day");
            }}
            onOpenEvent={openEvent}
          />
        ) : narrow ? (
          <Agenda days={days} events={sorted} now={now} hour24={hour24} selectedId={selected?.id} headingLevel={headingLevel} onOpenEvent={openEvent} />
        ) : (
          <TimeGrid
            label={spoken}
            days={days}
            date={date}
            now={now}
            view={view}
            events={sorted}
            hour24={hour24}
            startHour={startHour}
            hourHeight={hourHeight}
            selectedId={selected?.id}
            onOpenEvent={openEvent}
            onOpenDay={(d) => {
              setDate(d);
              setView("day");
            }}
            onPage={setDate}
            onSlotSelect={onSlotSelect}
          />
        )}

        <AnimatePresence>
          {!narrow && upcoming && (
            <NextUp
              key={upcoming.id}
              event={upcoming}
              now={now!}
              reduce={reduce}
              className="absolute bottom-4 right-4 z-10 w-[340px] max-w-[calc(100%-2rem)]"
              onOpen={openEvent}
              onJoin={onJoin}
              onDismiss={() => setDismissed([...dismissed, upcoming.id])}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Narrow: the to-dos slide over the calendar from the left. */}
      <AnimatePresence>
        {hasSidebar && drawerMode && drawer && (
          <Drawer id={`${id}-todos`} reduce={reduce} onClose={() => setDrawer(false)}>
            {(close) => (
              <TodoSidebar
                className="h-full"
                headingLevel={headingLevel}
                todos={todos}
                groups={todoGroups}
                onToggle={onTodoToggle}
                onCreate={onTodoCreate}
                onClose={close}
              />
            )}
          </Drawer>
        )}
      </AnimatePresence>

      {selected && selectedEvent && (
        <EventCard
          key={selected.id}
          event={selectedEvent}
          anchor={selected.anchor}
          headingLevel={headingLevel}
          hour24={hour24}
          onClose={() => setSelected(null)}
          onEdit={onEventEdit}
          onDelete={
            onEventDelete
              ? (e) => {
                  setSelected(null);
                  onEventDelete(e);
                }
              : undefined
          }
          onRsvp={onRsvp}
          onJoin={onJoin}
        />
      )}
    </section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Day and week: the time grid                                                                    */
/* ---------------------------------------------------------------------------------------------- */

interface TimeGridProps {
  label: string;
  days: Date[];
  date: Date;
  now: Date | null;
  view: PlannerView;
  events: PlannerEvent[];
  hour24: boolean;
  startHour: number;
  hourHeight: number;
  selectedId?: string;
  onOpenEvent: (event: PlannerEvent, anchor: HTMLElement) => void;
  onOpenDay: (day: Date) => void;
  onPage: (to: Date) => void;
  onSlotSelect?: (slot: { start: Date; end: Date }) => void;
}

/**
 * The days side by side over a 24-hour scroller. The day headers and events are one composite with a single Tab stop:
 * Left and Right move between days (to the nearest event in time), Up and Down through a day's events and back to
 * its header, Home and End to the first and last day. Past the edge of the week it pages.
 */
function TimeGrid({ label, days, date, now, view, events, hour24, startHour, hourHeight, selectedId, onOpenEvent, onOpenDay, onPage, onSlotSelect }: TimeGridProps) {
  const hintId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const composite = useRef<HTMLDivElement>(null);
  const byDay = days.map((d) => events.filter((e) => sameDay(e.start, d)));
  const keys = days.map(dayKey);
  const todayIndex = now ? days.findIndex((d) => sameDay(d, now)) : -1;
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const pendingFocus = useRef<string | null>(null);
  // The roving stop: the remembered one if it is still on screen, else the focused day's header, else today's.
  const stops = new Set([...keys.map((k) => `day:${k}`), ...byDay.flat().map((e) => `event:${e.id}`)]);
  const dateIndex = days.findIndex((d) => sameDay(d, date));
  const tabStop = focusKey && stops.has(focusKey) ? focusKey : `day:${keys[dateIndex >= 0 ? dateIndex : todayIndex >= 0 ? todayIndex : 0]}`;

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = Math.max(0, startHour * hourHeight - 8);
  }, [view, startHour, hourHeight]);

  // After paging by keyboard, focus the matching stop once the new days render.
  useEffect(() => {
    const want = pendingFocus.current;
    if (!want) return;
    pendingFocus.current = null;
    composite.current?.querySelector<HTMLElement>(`[data-planner-key="${want}"]`)?.focus();
  });

  const focus = (key: string) => {
    setFocusKey(key);
    composite.current?.querySelector<HTMLElement>(`[data-planner-key="${key}"]`)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = (event.target as HTMLElement).dataset.plannerKey;
    if (!key) return;
    const [kind, ref] = key.split(":") as ["day" | "event", string];
    const dayIndex = kind === "day" ? keys.indexOf(ref) : byDay.findIndex((list) => list.some((e) => e.id === ref));
    const list = byDay[dayIndex] ?? [];
    const at = kind === "event" ? list.findIndex((e) => e.id === ref) : -1;
    const here = kind === "event" ? list[at] : undefined;
    let next: string | null = null;
    if (event.key === "ArrowDown") next = list[at + 1] ? `event:${list[at + 1].id}` : null;
    else if (event.key === "ArrowUp") next = at > 0 ? `event:${list[at - 1].id}` : at === 0 ? `day:${keys[dayIndex]}` : null;
    else if (event.key === "Home") next = `day:${keys[0]}`;
    else if (event.key === "End") next = `day:${keys[keys.length - 1]}`;
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const dir = event.key === "ArrowRight" ? 1 : -1;
      const to = dayIndex + dir;
      if (to < 0 || to >= days.length) {
        // Past the edge: page by a day or a week and land on the matching day's header.
        event.preventDefault();
        const target = addDays(days[dayIndex], dir * (view === "day" ? 1 : 7));
        const landing = view === "day" ? target : addDays(days[dir === 1 ? 0 : days.length - 1], dir * 7);
        pendingFocus.current = `day:${dayKey(view === "day" ? target : landing)}`;
        setFocusKey(pendingFocus.current);
        onPage(view === "day" ? target : landing);
        return;
      }
      const other = byDay[to];
      if (here && other.length) {
        // The event in the next day closest in time.
        const t = minutesOf(here.start);
        const nearest = other.reduce((best, e) => (Math.abs(minutesOf(e.start) - t) < Math.abs(minutesOf(best.start) - t) ? e : best));
        next = `event:${nearest.id}`;
      } else next = `day:${keys[to]}`;
    } else return;
    event.preventDefault();
    if (next) focus(next);
  };

  const hours = Array.from({ length: 23 }, (_, i) => i + 1);
  const colWidth = view === "day" ? 240 : 112;

  return (
    <div ref={scroller} className="relative min-h-0 flex-1 overflow-auto [scrollbar-width:thin]">
      <div
        ref={composite}
        role="group"
        aria-label={label}
        aria-describedby={hintId}
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          const key = (event.target as HTMLElement).dataset.plannerKey;
          if (key) setFocusKey(key);
        }}
        style={{ minWidth: GUTTER + days.length * colWidth }}
      >
        <p id={hintId} className="sr-only">
          Arrow keys move between days and events. Enter opens one.
        </p>
        {/* Day headers: sticky, in the same scroller so the columns stay lined up sideways. */}
        <div className="sticky top-0 z-20 flex h-12 border-b border-line-faint bg-panel">
          <div className="sticky left-0 z-10 shrink-0 bg-panel" style={{ width: GUTTER }} />
          {days.map((d, i) => {
            const isToday = i === todayIndex;
            const key = `day:${keys[i]}`;
            return (
              <div key={keys[i]} className="flex min-w-0 flex-1 items-center justify-center border-s border-line-faint px-1">
                <button
                  type="button"
                  data-planner-key={key}
                  tabIndex={tabStop === key ? 0 : -1}
                  aria-label={`${longDay(d)}${isToday ? ", today" : ""}, ${byDay[i].length} event${byDay[i].length === 1 ? "" : "s"}. Open day`}
                  onClick={() => onOpenDay(d)}
                  className={`flex h-9 items-center gap-1.5 rounded-control-sm px-2 text-caption font-semibold uppercase leading-4 tracking-[0.04em] transition-colors hover:bg-tint ${focusRing} ${
                    isToday ? "text-signal-ink" : "text-ink-muted"
                  }`}
                >
                  {fmt(d, { weekday: "short" })}
                  <span className={`grid min-w-6 place-items-center rounded-full px-1 text-label font-semibold tabular-nums leading-6 ${isToday ? "bg-signal-ink text-on-contrast" : "text-ink"}`}>
                    {d.getDate()}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="relative flex" style={{ height: 24 * hourHeight }}>
          <div aria-hidden className="sticky left-0 z-10 shrink-0 bg-panel" style={{ width: GUTTER }}>
            {hours.map((h) => (
              <span key={h} className="absolute right-2.5 -translate-y-1/2 whitespace-nowrap text-caption leading-4 text-ink-muted tabular-nums" style={{ top: h * hourHeight }}>
                {formatHour(h, hour24)}
              </span>
            ))}
            {now && todayIndex >= 0 && (
              <span
                className="absolute right-1 z-10 -translate-y-1/2 rounded-chip bg-signal-ink px-1.5 text-caption font-semibold leading-5 text-on-contrast tabular-nums"
                style={{ top: (minutesOf(now) / 60) * hourHeight }}
              >
                {formatTime(now, hour24).replace(/\s[AP]M$/, "")}
              </span>
            )}
          </div>
          {days.map((d, i) => (
            <DayColumn
              key={keys[i]}
              day={d}
              events={byDay[i]}
              now={i === todayIndex ? now : null}
              hour24={hour24}
              hourHeight={hourHeight}
              selectedId={selectedId}
              tabStop={tabStop}
              onOpenEvent={onOpenEvent}
              onSlotSelect={onSlotSelect}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function DayColumn({
  day,
  events,
  now,
  hour24,
  hourHeight,
  selectedId,
  tabStop,
  onOpenEvent,
  onSlotSelect,
}: {
  day: Date;
  events: PlannerEvent[];
  now: Date | null;
  hour24: boolean;
  hourHeight: number;
  selectedId?: string;
  tabStop: string;
  onOpenEvent: (event: PlannerEvent, anchor: HTMLElement) => void;
  onSlotSelect?: (slot: { start: Date; end: Date }) => void;
}) {
  // Lanes follow the drawn blocks, which are at least 24 px tall, so a short event never hides under the next one.
  const minMinutes = Math.ceil((27 / hourHeight) * 60);
  const lanes = eventLanes(events.map((e) => ({ id: e.id, start: e.start, end: new Date(Math.max(+e.end, +e.start + minMinutes * 60_000)) })));
  return (
    <div
      onClick={(event) => {
        // A click on the column itself, not an event, offers that half hour to the caller.
        if (!onSlotSelect || event.target !== event.currentTarget) return;
        const minutes = Math.floor(((event.nativeEvent.offsetY / hourHeight) * 60) / 30) * 30;
        const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
        onSlotSelect({ start, end: new Date(+start + 60 * 60_000) });
      }}
      className={`relative min-w-0 flex-1 border-s border-line-faint ${onSlotSelect ? "cursor-cell" : ""}`}
      style={{
        backgroundImage: "linear-gradient(to bottom, var(--kiln-line-faint) 1px, transparent 1px)",
        backgroundSize: `100% ${hourHeight}px`,
      }}
    >
      <ul aria-label={`${longDay(day)}, events`} className="contents">
        {events.map((e) => {
          const lane = lanes.get(e.id) ?? { lane: 0, of: 1 };
          const top = (minutesOf(e.start) / 60) * hourHeight + 1;
          const minutes = Math.max(15, (Math.min(+e.end, +addDays(day, 1)) - +e.start) / 60_000);
          const height = Math.max(24, (minutes / 60) * hourHeight - 3);
          const key = `event:${e.id}`;
          const open = selectedId === e.id;
          return (
            <li key={e.id} className="contents">
              <button
                type="button"
                data-planner-key={key}
                tabIndex={tabStop === key ? 0 : -1}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label={`${e.title}, ${formatTimeRange(e.start, e.end, { hour24 })}${e.location ? `, ${e.location}` : ""}`}
                onClick={(event) => onOpenEvent(e, event.currentTarget)}
                style={{ ...swatch(e), top, height, left: `calc(${(lane.lane / lane.of) * 100}% + 3px)`, width: `calc(${100 / lane.of}% - 6px)` }}
                className={`absolute z-[1] flex flex-col overflow-hidden rounded-chip border-l-[3px] border-[var(--event)] bg-[var(--event-wash)] ps-2 pe-1 text-start shadow-[0_0_0_1px_var(--kiln-panel)] transition-[box-shadow] duration-150 ${
                  minutes >= 45 ? "pt-1.5" : "justify-center"
                } ${open ? "z-[2] shadow-floating ring-1 ring-[var(--event)]" : "hover:shadow-control"} ${focusRing}`}
              >
                <span className={`min-w-0 text-label font-semibold leading-4 text-ink ${minutes >= 75 ? "line-clamp-2" : "truncate"}`}>{e.title}</span>
                {minutes >= 45 && <span className="mt-0.5 truncate text-caption leading-4 text-[var(--event-ink)] tabular-nums">{formatTimeRange(e.start, e.end, { hour24, compact: true })}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {now && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 z-[3] h-0.5 bg-signal" style={{ top: (minutesOf(now) / 60) * hourHeight - 1 }}>
          <span className="absolute -left-1 -top-[3px] size-2 rounded-full bg-signal" />
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Narrow: the agenda list                                                                        */
/* ---------------------------------------------------------------------------------------------- */

function Agenda({
  days,
  events,
  now,
  hour24,
  selectedId,
  headingLevel,
  onOpenEvent,
}: {
  days: Date[];
  events: PlannerEvent[];
  now: Date | null;
  hour24: boolean;
  selectedId?: string;
  headingLevel: HeadingLevel;
  onOpenEvent: (event: PlannerEvent, anchor: HTMLElement) => void;
}) {
  const DayHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  return (
    <ol className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-1 [scrollbar-width:thin]">
      {days.map((d) => {
        const list = events.filter((e) => sameDay(e.start, d));
        const isToday = now ? sameDay(d, now) : false;
        return (
          <li key={dayKey(d)} className="border-b border-line-faint py-3 last:border-b-0">
            <DayHeading className={`px-1 text-caption font-semibold uppercase leading-4 tracking-[0.04em] ${isToday ? "text-signal-ink" : "text-ink-muted"}`}>
              {fmt(d, { weekday: "short", month: "short", day: "numeric" })}
              {isToday && " · Today"}
            </DayHeading>
            {list.length ? (
              <ul className="mt-2 flex flex-col gap-1.5">
                {list.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-expanded={selectedId === e.id}
                      onClick={(event) => onOpenEvent(e, event.currentTarget)}
                      style={swatch(e)}
                      className={`flex w-full items-stretch gap-3 rounded-control-sm px-2 py-2 text-start transition-colors hover:bg-tint ${selectedId === e.id ? "bg-tint" : ""} ${focusRing}`}
                    >
                      <span aria-hidden className="w-1 shrink-0 rounded-full bg-[var(--event)]" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body font-medium leading-5 text-ink">{e.title}</span>
                        <span className="block truncate text-label leading-5 text-ink-muted tabular-nums">
                          {formatTimeRange(e.start, e.end, { hour24 })}
                          {e.location && ` · ${e.location}`}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 px-1 text-label leading-5 text-ink-faint">Nothing planned</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Month: an APG date grid                                                                        */
/* ---------------------------------------------------------------------------------------------- */

function MonthGrid({
  labelledBy,
  date,
  now,
  weekStartsOn,
  events,
  selectedId,
  narrow,
  onMove,
  onOpenDay,
  onOpenEvent,
}: {
  labelledBy: string;
  date: Date;
  now: Date | null;
  weekStartsOn: 0 | 1;
  events: PlannerEvent[];
  selectedId?: string;
  narrow: boolean;
  onMove: (date: Date) => void;
  onOpenDay: (date: Date) => void;
  onOpenEvent: (event: PlannerEvent, anchor: HTMLElement) => void;
}) {
  const cells = monthGridDays(date, weekStartsOn);
  const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  const grid = useRef<HTMLTableElement>(null);
  const moved = useRef(false);

  // Keyboard moves focus the newly focused day after it renders (it may be in another month).
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-day="${dayKey(date)}"]`)?.focus();
  }, [date]);

  const onKeyDown = (event: KeyboardEvent<HTMLTableCellElement>, d: Date) => {
    const weekStart = startOfWeek(d, weekStartsOn);
    const to =
      event.key === "ArrowRight"
        ? addDays(d, 1)
        : event.key === "ArrowLeft"
          ? addDays(d, -1)
          : event.key === "ArrowDown"
            ? addDays(d, 7)
            : event.key === "ArrowUp"
              ? addDays(d, -7)
              : event.key === "Home"
                ? weekStart
                : event.key === "End"
                  ? addDays(weekStart, 6)
                  : event.key === "PageDown"
                    ? new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate()))
                    : event.key === "PageUp"
                      ? new Date(d.getFullYear(), d.getMonth() - 1, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth(), 0).getDate()))
                      : null;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpenDay(d);
      return;
    }
    if (!to) return;
    event.preventDefault();
    moved.current = true;
    if (sameDay(to, d)) grid.current?.querySelector<HTMLElement>(`[data-day="${dayKey(to)}"]`)?.focus();
    else onMove(to);
  };

  return (
    <div className="min-h-0 flex-1 overflow-auto p-2 [scrollbar-width:thin]">
      <table ref={grid} role="grid" aria-labelledby={labelledBy} className="h-full min-h-[420px] w-full table-fixed border-separate border-spacing-0">
        <thead>
          <tr>
            {weeks[0].map((d) => (
              <th key={dayKey(d)} scope="col" abbr={fmt(d, { weekday: "long" })} className="pb-2 pt-1 text-center text-caption font-semibold uppercase leading-4 tracking-[0.04em] text-ink-muted">
                {fmt(d, { weekday: narrow ? "narrow" : "short" })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={dayKey(week[0])}>
              {week.map((d) => {
                const list = events.filter((e) => sameDay(e.start, d));
                const outside = d.getMonth() !== date.getMonth();
                const isToday = now ? sameDay(d, now) : false;
                const focused = sameDay(d, date);
                const shown = list.slice(0, narrow ? 0 : 3);
                return (
                  <td
                    key={dayKey(d)}
                    role="gridcell"
                    data-day={dayKey(d)}
                    tabIndex={focused ? 0 : -1}
                    aria-selected={focused}
                    onKeyDown={(event) => onKeyDown(event, d)}
                    onClick={() => (focused ? onOpenDay(d) : onMove(d))}
                    onDoubleClick={() => onOpenDay(d)}
                    className={`h-24 cursor-pointer border-b border-e border-line-faint p-1 align-top transition-colors first:border-s [tr:first-child>&]:border-t ${
                      outside ? "bg-inset/60" : "hover:bg-inset/60"
                    } ${focused ? "bg-signal-wash/50" : ""} outline-none focus-visible:relative focus-visible:z-[1] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal`}
                  >
                    <span className="sr-only">
                      {fmt(d, { weekday: "long", month: "long", day: "numeric" })}
                      {isToday ? ", today" : ""}
                      {list.length ? `, ${list.length} event${list.length === 1 ? "" : "s"}` : ", no events"}
                    </span>
                    <span aria-hidden className="flex flex-col gap-0.5">
                      <span className="flex items-center justify-between gap-1 px-0.5">
                        <span
                          className={`grid size-6 place-items-center rounded-full text-label font-medium leading-none tabular-nums ${
                            isToday ? "bg-signal-ink text-on-contrast" : outside ? "text-ink-faint" : "text-ink"
                          }`}
                        >
                          {d.getDate()}
                        </span>
                        {narrow && list.length > 0 && (
                          <span className="flex gap-0.5">
                            {list.slice(0, 3).map((e) => (
                              <span key={e.id} style={swatch(e)} className="size-1.5 rounded-full bg-[var(--event)]" />
                            ))}
                          </span>
                        )}
                      </span>
                      {shown.map((e) => (
                        <span
                          key={e.id}
                          style={swatch(e)}
                          onClick={(event) => {
                            event.stopPropagation();
                            onOpenEvent(e, event.currentTarget);
                          }}
                          className={`flex min-w-0 items-center gap-1.5 rounded-mini bg-[var(--event-wash)] px-1.5 py-0.5 text-caption font-medium leading-4 text-ink ${
                            selectedId === e.id ? "ring-1 ring-[var(--event)]" : "hover:shadow-control"
                          }`}
                        >
                          <span className="truncate">{e.title}</span>
                        </span>
                      ))}
                      {!narrow && list.length > 3 && <span className="px-1.5 text-caption leading-4 text-ink-muted">+{list.length - 3} more</span>}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* The event card                                                                                 */
/* ---------------------------------------------------------------------------------------------- */

const REPLY_TEXT: Record<PlannerReply | "awaiting", { text: string; look: string }> = {
  yes: { text: "Going", look: "text-positive-ink" },
  no: { text: "Declined", look: "text-critical-ink" },
  maybe: { text: "Maybe", look: "text-caution-ink" },
  awaiting: { text: "Awaiting", look: "text-ink-muted" },
};

function EventCard({
  event: e,
  anchor,
  headingLevel,
  hour24,
  onClose,
  onEdit,
  onDelete,
  onRsvp,
  onJoin,
}: {
  event: PlannerEvent;
  anchor: HTMLElement;
  headingLevel: HeadingLevel;
  hour24: boolean;
  onClose: () => void;
  onEdit?: (event: PlannerEvent) => void;
  onDelete?: (event: PlannerEvent) => void;
  onRsvp?: (event: PlannerEvent, reply: PlannerReply) => void;
  onJoin?: (event: PlannerEvent) => void;
}) {
  const CardHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const id = useId();
  const reduce = useReduceMotion();
  const { refs, floatingStyles, context } = useFloating({
    open: true,
    onOpenChange: (open, event, reason) => {
      claimEscape(event, reason);
      if (!open) onClose();
    },
    elements: { reference: anchor },
    placement: "right-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(8), flip({ padding: 8, fallbackPlacements: ["left-start", "bottom", "top"] }), shift({ padding: 8 })],
  });
  const { getFloatingProps } = useInteractions([
    // A press on the event that opened it toggles it shut through that event's own click.
    useLayerDismiss(context, { outsidePress: (event) => !anchor.contains(event.target as Node) }),
    useRole(context, { role: "dialog" }),
  ]);
  const host = useLayerHost(anchor, true);
  if (!host.root) return null;

  const people = e.people ?? [];
  const replyOf = (personId: string, i: number): PlannerReply | "awaiting" => (i === 0 ? "yes" : (e.replies?.[personId] ?? "awaiting"));
  const tally = people.reduce<Record<string, number>>((n, p, i) => {
    const r = replyOf(p.id, i);
    n[r] = (n[r] ?? 0) + 1;
    return n;
  }, {});
  const summary = (["yes", "maybe", "no", "awaiting"] as const)
    .filter((k) => tally[k])
    .map((k) => `${tally[k]} ${k === "yes" ? "going" : k === "no" ? "declined" : k}`)
    .join(", ");

  return (
    <FloatingPortal root={host.root}>
      <FloatingFocusManager context={context} modal={false}>
        <div ref={refs.setFloating} style={floatingStyles} aria-labelledby={`${id}-title`} {...getFloatingProps()} className={`z-50 w-[340px] max-w-[calc(100vw-16px)] outline-none ${host.dark ? "dark" : ""}`}>
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, x: -4 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={reduce ? { duration: 0.1 } : springs.snap}
            style={swatch(e)}
            className="overflow-hidden rounded-menu bg-float text-ink shadow-floating"
          >
            <div className="flex items-center justify-end gap-0.5 px-2 pt-2">
              {onEdit && (
                <IconButton aria-label="Edit event" variant="ghost" size="xs" onClick={() => onEdit(e)}>
                  <Pencil strokeWidth={1.5} />
                </IconButton>
              )}
              {onDelete && (
                <IconButton aria-label="Delete event" variant="ghost" size="xs" onClick={() => onDelete(e)}>
                  <Trash2 strokeWidth={1.5} />
                </IconButton>
              )}
              <IconButton aria-label="Close" variant="ghost" size="xs" onClick={onClose}>
                <X strokeWidth={1.5} />
              </IconButton>
            </div>

            <div className="flex flex-col gap-4 px-4 pb-4">
              <div className="flex gap-3">
                <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-mini bg-[var(--event)]" />
                <div className="min-w-0">
                  <CardHeading id={`${id}-title`} className="text-body-lg font-semibold leading-6 tracking-[-0.005em] text-ink">
                    {e.title}
                  </CardHeading>
                  <p className="mt-0.5 text-label leading-5 text-ink-muted">{longDay(e.start)}</p>
                  <p className="text-label leading-5 text-ink-muted tabular-nums">
                    {formatTimeRange(e.start, e.end, { hour24 })}
                    <span aria-hidden> · </span>
                    <span className="sr-only">, </span>
                    {formatDuration(e.start, e.end)}
                  </p>
                </div>
              </div>

              {e.meetingUrl && (
                <Button size="sm" shape="rounded" leadingIcon={<Video strokeWidth={1.75} />} className="ms-6" onClick={() => (onJoin ? onJoin(e) : window.open(e.meetingUrl, "_blank", "noopener"))}>
                  Join meeting
                </Button>
              )}

              {(e.location || people.length > 0 || e.description) && (
                <ul className="flex flex-col gap-3.5">
                  {e.location && (
                    <Detail icon={<MapPin />} label="Location">
                      {e.location}
                    </Detail>
                  )}
                  {people.length > 0 && (
                    <Detail icon={<Users />} label="Guests">
                      <p className="font-medium text-ink">
                        {people.length} guest{people.length === 1 ? "" : "s"}
                      </p>
                      <p className="text-caption leading-4 text-ink-muted">{summary}</p>
                      <ul className="mt-2 flex flex-col gap-2">
                        {people.map((p, i) => {
                          const r = REPLY_TEXT[replyOf(p.id, i)];
                          return (
                            <li key={p.id} className="flex items-center gap-2.5">
                              <Avatar name={p.name} src={p.src} size="xs" />
                              <span className="min-w-0 flex-1 truncate text-ink">
                                {p.name}
                                {i === 0 && <span className="ms-1.5 text-caption text-ink-muted">Organiser</span>}
                              </span>
                              <span className={`flex shrink-0 items-center gap-1 text-caption ${r.look}`}>
                                {r.text === "Going" && <Check aria-hidden size={12} strokeWidth={2.5} />}
                                {r.text}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </Detail>
                  )}
                  {e.description && (
                    <Detail icon={<AlignLeft />} label="Notes">
                      <p className="text-pretty text-ink-muted">{e.description}</p>
                    </Detail>
                  )}
                </ul>
              )}
            </div>

            {onRsvp && (
              <div className="border-t border-line-faint bg-inset/60 px-4 py-3">
                <RadioGroup
                  label="Going?"
                  size="sm"
                  orientation="horizontal"
                  options={[
                    { value: "yes", label: "Yes" },
                    { value: "no", label: "No" },
                    { value: "maybe", label: "Maybe" },
                  ]}
                  value={e.rsvp}
                  onValueChange={(reply) => onRsvp(e, reply as PlannerReply)}
                  hideLabel
                />
              </div>
            )}
          </motion.div>
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );
}

function Detail({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-label leading-5 text-ink">
      <span aria-hidden className="mt-0.5 flex text-ink-muted [&_svg]:size-4" title={label}>
        {icon}
      </span>
      <span className="sr-only">{label}: </span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Next up                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

function NextUp({
  event: e,
  now,
  reduce,
  className,
  onOpen,
  onJoin,
  onDismiss,
}: {
  event: PlannerEvent;
  now: Date;
  reduce: boolean;
  className: string;
  onOpen: (event: PlannerEvent, anchor: HTMLElement) => void;
  onJoin?: (event: PlannerEvent) => void;
  onDismiss: () => void;
}) {
  const started = +e.start <= +now;
  const minutes = Math.max(1, Math.round(((started ? +e.end : +e.start) - +now) / 60_000));
  const when = started ? `${minutes} minute${minutes === 1 ? "" : "s"} left` : `Starts in ${minutes} minute${minutes === 1 ? "" : "s"}`;
  return (
    <motion.section
      aria-label="Next up"
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 8 }}
      transition={springs.glide}
      style={swatch(e)}
      className={`flex items-center gap-3 rounded-nested bg-float p-3 text-ink shadow-floating ${className}`}
    >
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--event-wash)] text-[var(--event-ink)]">
        {e.meetingUrl ? <Video size={16} strokeWidth={1.75} /> : <CalendarClock size={16} strokeWidth={1.75} />}
      </span>
      <button type="button" aria-haspopup="dialog" onClick={(event) => onOpen(e, event.currentTarget)} className={`min-w-0 flex-1 rounded-chip text-start ${focusRing} focus-visible:ring-offset-float`}>
        <span className="block truncate text-body font-semibold leading-5">{e.title}</span>
        <span className="block text-label leading-5 text-ink-muted">{when}</span>
      </button>
      {e.meetingUrl && (
        <Button size="xs" shape="rounded" onClick={() => (onJoin ? onJoin(e) : window.open(e.meetingUrl, "_blank", "noopener"))} aria-label={`Join ${e.title}`}>
          Join
        </Button>
      )}
      <IconButton aria-label="Dismiss" variant="ghost" size="xs" onClick={onDismiss}>
        <X strokeWidth={1.5} />
      </IconButton>
    </motion.section>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* The to-do sidebar                                                                              */
/* ---------------------------------------------------------------------------------------------- */

function TodoSidebar({
  className,
  headingLevel,
  todos,
  groups,
  onToggle,
  onCreate,
  onClose,
}: {
  className: string;
  headingLevel: HeadingLevel;
  todos: PlannerTodo[];
  groups: PlannerTodoGroup[];
  onToggle?: (id: string, done: boolean) => void;
  onCreate?: (groupId: string | undefined, label: string) => void;
  onClose?: () => void;
}) {
  const SidebarHeading = `h${Math.min(headingLevel + 1, 6)}` as "h3" | "h4" | "h5";
  const GroupHeading = `h${Math.min(headingLevel + 2, 6)}` as "h4" | "h5" | "h6";
  const id = useId();
  const reduce = useReduceMotion();
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set(groups.filter((g) => g.defaultClosed).map((g) => g.id)));
  const [hideDone, setHideDone] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const known = new Set(groups.map((g) => g.id));
  const loose = todos.filter((t) => !t.group || !known.has(t.group));
  const all: { id: string; label: string; key: string | undefined }[] = [...groups.map((g) => ({ id: g.id, label: g.label, key: g.id as string | undefined })), ...(loose.length || !groups.length ? [{ id: "__loose", label: "To-dos", key: undefined }] : [])];
  const left = todos.filter((t) => !t.done).length;

  return (
    <aside aria-labelledby={`${id}-title`} className={`flex min-h-0 flex-col bg-panel ${className}`}>
      <div className="flex h-[61px] shrink-0 items-center gap-1 border-b border-line-faint ps-5 pe-3">
        <SidebarHeading id={`${id}-title`} className="min-w-0 flex-1 truncate text-body-lg font-semibold leading-6 text-ink">
          To-dos <span className="ms-1 text-label font-medium text-ink-muted tabular-nums">{left} left</span>
        </SidebarHeading>
        <IconButton aria-label="Hide completed" aria-pressed={hideDone} variant="ghost" size="xs" onClick={() => setHideDone(!hideDone)}>
          {hideDone ? <EyeOff strokeWidth={1.5} /> : <Eye strokeWidth={1.5} />}
        </IconButton>
        {onClose && (
          <IconButton aria-label="Close to-dos" variant="ghost" size="xs" onClick={onClose} data-autofocus="">
            <X strokeWidth={1.5} />
          </IconButton>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-5 pt-3 [scrollbar-width:thin]">
        {all.map((g) => {
          const list = (g.key ? todos.filter((t) => t.group === g.key) : loose).filter((t) => !(hideDone && t.done));
          const open = !closed.has(g.id);
          const listId = `${id}-${g.id}`;
          return (
            <section key={g.id} className="mb-3">
              <GroupHeading>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={open ? listId : undefined}
                  onClick={() =>
                    setClosed((was) => {
                      const next = new Set(was);
                      if (next.has(g.id)) next.delete(g.id);
                      else next.add(g.id);
                      return next;
                    })
                  }
                  className={`flex h-8 w-full items-center gap-2 rounded-control-sm px-2 text-start text-label font-semibold leading-5 text-ink transition-colors hover:bg-tint ${focusRing}`}
                >
                  <motion.span aria-hidden initial={false} animate={{ rotate: open ? 0 : -90 }} transition={reduce ? { duration: 0 } : springs.snap} className="flex text-ink-faint">
                    <ChevronDown size={14} strokeWidth={1.75} />
                  </motion.span>
                  <span className="min-w-0 flex-1 truncate">{g.label}</span>
                  <span className="text-caption font-medium text-ink-muted tabular-nums">{list.filter((t) => !t.done).length}</span>
                </button>
              </GroupHeading>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    key="list"
                    id={listId}
                    initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
                    transition={springs.glide}
                    className="overflow-hidden"
                  >
                    <ul className="flex flex-col gap-0.5 pb-1 ps-2 pt-1">
                      {list.map((t) => (
                        <li key={t.id} className="flex min-h-8 items-center rounded-control-sm px-2 py-1 hover:bg-inset/70">
                          <Checkbox
                            size="sm"
                            checked={t.done}
                            onCheckedChange={(done) => onToggle?.(t.id, done)}
                            label={<span className={t.done ? "text-ink-muted line-through" : ""}>{t.label}</span>}
                            className="w-full"
                          />
                        </li>
                      ))}
                      {list.length === 0 && <li className="px-2 py-1 text-label leading-5 text-ink-faint">{hideDone ? "All done here" : "Nothing yet"}</li>}
                      {onCreate && (
                        <li className="px-1">
                          {adding === g.id ? (
                            <input
                              autoFocus
                              aria-label={`New to-do in ${g.label}`}
                              placeholder="New to-do"
                              onKeyDown={(event) => {
                                const label = event.currentTarget.value.trim();
                                if (event.key === "Enter" && label) {
                                  onCreate(g.key, label);
                                  event.currentTarget.value = "";
                                }
                                if (event.key === "Escape") {
                                  event.stopPropagation();
                                  setAdding(null);
                                }
                              }}
                              onBlur={() => setAdding(null)}
                              className="h-8 w-full rounded-control-sm bg-tint px-2 text-label leading-5 text-ink outline-none placeholder:text-ink-faint focus-visible:ring-2 focus-visible:ring-signal"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAdding(g.id)}
                              className={`flex h-8 items-center gap-2 rounded-control-sm px-1 text-label leading-5 text-ink-muted transition-colors hover:text-ink ${focusRing}`}
                            >
                              <Plus aria-hidden size={14} strokeWidth={1.75} />
                              Add to-do
                            </button>
                          )}
                        </li>
                      )}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>
    </aside>
  );
}

/** The to-do drawer for narrow containers: it takes focus, Escape or the scrim close it, and focus goes back. */
function Drawer({ id, reduce, onClose, children }: { id: string; reduce: boolean; onClose: () => void; children: (close: () => void) => ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    opener.current = document.activeElement;
    panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, []);
  return (
    <Fragment>
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.15 } }}
        onClick={onClose}
        className="absolute inset-0 z-20 bg-scrim"
      />
      <motion.div
        ref={panel}
        id={id}
        initial={reduce ? { opacity: 0 } : { x: "-100%" }}
        animate={reduce ? { opacity: 1 } : { x: 0 }}
        exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { x: "-100%" }}
        transition={springs.glide}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            onClose();
          }
        }}
        className="absolute inset-y-0 left-0 z-30 w-72 max-w-[85%] shadow-floating"
      >
        {children(onClose)}
      </motion.div>
    </Fragment>
  );
}

