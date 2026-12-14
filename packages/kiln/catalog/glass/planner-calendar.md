# Planner calendar

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

An event calendar with day, week and month views, a now-line, a next-up card, event cards and a to-do sidebar.

```tsx
import { PlannerCalendar } from "@kiln/ui/glass/blocks";
```

Search words: calendar, scheduler, week view, agenda, events, planner, google calendar, month view.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import {
  PlannerCalendar,
  type PlannerEvent,
  type PlannerTodo,
  type PlannerTodoGroup,
} from "@kiln/ui/glass/blocks";

// The sample week is the current one, so the now-line and the next-up card have something to show.
const PLANNER_MONDAY = (() => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
})();

const plannerAt = (day: number, hour: number, minute = 0) => new Date(PLANNER_MONDAY.getFullYear(), PLANNER_MONDAY.getMonth(), PLANNER_MONDAY.getDate() + day, hour, minute);

const plannerSoon = (() => {
  const start = new Date(Math.ceil((Date.now() + 20 * 60_000) / (15 * 60_000)) * 15 * 60_000);
  return { start, end: new Date(+start + 30 * 60_000) };
})();

const PLANNER_PEOPLE = {
  mira: { id: "mira", name: "Mira Chen" },
  tomas: { id: "tomas", name: "Tomás Reyes" },
  priya: { id: "priya", name: "Priya Nair" },
  jonah: { id: "jonah", name: "Jonah Weiss" },
  lena: { id: "lena", name: "Lena Park" },
};

const PLANNER_EVENTS: PlannerEvent[] = [
  ...[0, 1, 2, 3, 4].map(
    (day): PlannerEvent => ({
      id: `standup-${day}`,
      title: "Team stand-up",
      start: plannerAt(day, 9, 30),
      end: plannerAt(day, 9, 45),
      color: "accent",
      meetingUrl: "https://meet.example.com/standup",
      people: [PLANNER_PEOPLE.mira, PLANNER_PEOPLE.tomas, PLANNER_PEOPLE.priya],
      replies: { tomas: "yes", priya: "yes" },
      rsvp: "yes",
    }),
  ),
  {
    id: "roadmap",
    title: "Q1 roadmap review",
    start: plannerAt(0, 11),
    end: plannerAt(0, 12, 30),
    color: "violet",
    location: "Studio, room 2",
    description: "Agree the three bets for Q1 and who leads each. Bring one slide per bet.",
    people: [PLANNER_PEOPLE.lena, PLANNER_PEOPLE.mira, PLANNER_PEOPLE.jonah, PLANNER_PEOPLE.priya],
    replies: { mira: "yes", jonah: "maybe" },
  },
  { id: "lunch", title: "Lunch with Harbor & Pine", start: plannerAt(1, 12, 30), end: plannerAt(1, 13, 30), color: "amber", location: "Café Lumen, Pier St." },
  {
    id: "critique",
    title: "Design critique",
    start: plannerAt(1, 14),
    end: plannerAt(1, 15),
    color: "green",
    meetingUrl: "https://meet.example.com/critique",
    people: [PLANNER_PEOPLE.priya, PLANNER_PEOPLE.mira, PLANNER_PEOPLE.lena],
    replies: { mira: "yes", lena: "no" },
  },
  { id: "focus-tue", title: "Focus: pricing copy", start: plannerAt(1, 14, 30), end: plannerAt(1, 16, 30) },
  {
    id: "interview",
    title: "Interview: product designer",
    start: plannerAt(2, 10, 30),
    end: plannerAt(2, 11, 30),
    color: "violet",
    location: "Video call",
    meetingUrl: "https://meet.example.com/interview",
    people: [PLANNER_PEOPLE.jonah, PLANNER_PEOPLE.mira],
    replies: { mira: "yes" },
  },
  { id: "one-on-one", title: "1:1 with Tomás", start: plannerAt(2, 15), end: plannerAt(2, 15, 30), color: "accent", people: [PLANNER_PEOPLE.mira, PLANNER_PEOPLE.tomas] },
  { id: "demo-day", title: "Sprint demo", start: plannerAt(3, 16), end: plannerAt(3, 17), color: "green", location: "Studio, main room", description: "Ten minutes per team. Recordings go in the shared folder." },
  { id: "focus-thu", title: "Focus: onboarding flow", start: plannerAt(3, 9, 45), end: plannerAt(3, 12) },
  { id: "retro", title: "Retro", start: plannerAt(4, 15, 30), end: plannerAt(4, 16, 15), color: "accent", meetingUrl: "https://meet.example.com/retro" },
  { id: "climb", title: "Climbing", start: plannerAt(5, 10), end: plannerAt(5, 12), color: "amber", location: "Boulder Barn" },
  {
    id: "pairing",
    title: "Pairing: billing export",
    ...plannerSoon,
    color: "red",
    meetingUrl: "https://meet.example.com/pairing",
    people: [PLANNER_PEOPLE.tomas, PLANNER_PEOPLE.mira],
    replies: { mira: "maybe" },
  },
];

const PLANNER_TODO_GROUPS: PlannerTodoGroup[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "later", label: "Later", defaultClosed: true },
];

const PLANNER_TODOS: PlannerTodo[] = [
  { id: "t1", label: "Send the Q1 bets deck", done: false, group: "today" },
  { id: "t2", label: "Review Priya's onboarding draft", done: true, group: "today" },
  { id: "t3", label: "Book the room for sprint demo", done: false, group: "today" },
  { id: "t4", label: "Write the pricing page copy", done: false, group: "week" },
  { id: "t5", label: "Reply to Harbor & Pine", done: false, group: "week" },
  { id: "t6", label: "Plan the offsite agenda", done: false, group: "later" },
];

export default function PlannerCalendarDemo() {
  const [events, setEvents] = useState(PLANNER_EVENTS);
  const [todos, setTodos] = useState(PLANNER_TODOS);
  return (
    <div className="h-[720px]">
      <PlannerCalendar
        title="Studio planner"
        headingLevel={3}
        events={events}
        todos={todos}
        todoGroups={PLANNER_TODO_GROUPS}
        onTodoToggle={(id, done) => setTodos((list) => list.map((todo) => (todo.id === id ? { ...todo, done } : todo)))}
        onTodoCreate={(group, label) => setTodos((list) => [...list, { id: `todo-${Date.now()}`, label, done: false, group }])}
        onSlotSelect={(slot) => setEvents((list) => [...list, { id: `event-${+slot.start}`, title: "New event", ...slot, color: "green" }])}
        onRsvp={(event, rsvp) => setEvents((list) => list.map((e) => (e.id === event.id ? { ...e, rsvp } : e)))}
        onEventDelete={(event) => setEvents((list) => list.filter((e) => e.id !== event.id))}
      />
    </div>
  );
}
```

## API

### PlannerCalendar

`PlannerCalendar(props: PlannerCalendarProps)`. Defaults: `headingLevel = 2`, `defaultView = "week"`, `weekStartsOn = 1`, `hour24 = false`, `showWeekends = true`, `startHour = 8`, `hourHeight = 56`, `todoGroups = []`, `className = ""`.

```ts
export interface PlannerCalendarProps {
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
  className?: string;
}
```

### Types

```ts
export type PlannerView = "day" | "week" | "month";

/** An event's colour, from the theme's hues: the accent, green, amber, red or violet. */
export type PlannerEventColor = "accent" | "green" | "amber" | "red" | "violet";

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
  /** A colour to group events by, e.g. "violet" for client work. Leave out for neutral grey. */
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/planner-calendar.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/planner-calendar` in the playground.
