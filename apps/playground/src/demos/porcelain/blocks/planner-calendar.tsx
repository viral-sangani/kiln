"use client";

import { useState } from "react";
import {
  PlannerCalendar,
  type PlannerEvent,
  type PlannerTodo,
  type PlannerTodoGroup,
} from "@kiln/ui/porcelain/blocks";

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
  mira: { id: "mira", name: "Mira Okonkwo" },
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
  { id: "lunch", title: "Lunch with Sorrel & Rye", start: plannerAt(1, 12, 30), end: plannerAt(1, 13, 30), color: "amber", location: "Pier Street Kitchen" },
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
  { id: "t5", label: "Reply to Sorrel & Rye", done: false, group: "week" },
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
