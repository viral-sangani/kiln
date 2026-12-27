// The work page blocks ported from Panelo UI: Week dashboard, Dispatch board and Appointment calendar. Each one's
// behaviour (tabs, filters, cards, forms, keys, controlled and uncontrolled state), with axe on the opened states.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AppointmentCalendar,
  DispatchBoard,
  WeekDashboard,
  type AppointmentCalendarAppointment,
  type AppointmentCalendarWaitlistEntry,
  type DispatchBoardVisit,
  type WeekDashboardActivity,
  type WeekDashboardIssue,
} from "@kiln/ui/porcelain/blocks";
import { violations } from "./axe";
import type { AppointmentCalendarLabels } from "@kiln/ui/porcelain/blocks";

function mount(ui: ReactNode) {
  return render(
    <MotionConfig reducedMotion="always">
      <main>{ui}</main>
    </MotionConfig>,
  );
}

/** Lets effects, frames and reduced-motion exits settle. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));
const click = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el);
  });
  await settle();
};
const press = async (key: string, target: Element | null = document.activeElement) => {
  await act(async () => {
    fireEvent.keyDown(target ?? document.body, { key });
  });
  await settle();
};
/** Opens a Select by its name and picks the option whose text starts with `option`. */
const pick = async (name: string, option: string, root: HTMLElement = document.body) => {
  await click(within(root).getByRole("combobox", { name }));
  await click(screen.getByRole("option", { name: new RegExp(`^${option}`) }));
};

afterEach(() => {
  vi.restoreAllMocks();
});

// Thursday, December 10, 2026, 11:00.
const NOW = new Date(2026, 11, 10, 11, 0);
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);

/* Week dashboard --------------------------------------------------------------------------------- */

const INES = { id: "ines", name: "Ines Albrecht" };
const KWAME = { id: "kwame", name: "Kwame Mensah" };
const MEI = { id: "mei", name: "Mei Tanaka" };

const ISSUES: WeekDashboardIssue[] = [
  { id: "APP-231", title: "Crash when rotating during checkout", status: "in-progress", project: "Mobile app", due: at(11, 0), assignee: INES, relations: ["assigned"], progress: 0.5 },
  { id: "APP-219", title: "Haptics on pull to refresh", status: "in-review", project: "Mobile app", due: at(10, 0), assignee: INES, relations: ["assigned"] },
  { id: "APP-228", title: "Save draft replies offline", status: "todo", project: "Mobile app", assignee: INES, relations: ["assigned"] },
  { id: "BIL-110", title: "Dunning email schedule", status: "backlog", project: "Billing", assignee: KWAME, relations: ["created"] },
];

const ACTIVITY: WeekDashboardActivity[] = [
  { id: "a1", actor: KWAME, kind: "handoff", at: new Date(+NOW - 12 * 60_000), issue: "APP-231", project: "Mobile app", unread: true, summary: <><strong>Kwame</strong> handed you <strong>APP-231</strong></> },
  { id: "a2", actor: MEI, kind: "reply", at: new Date(+NOW - 3 * 3_600_000), issue: "APP-219", project: "Mobile app", mention: true, summary: <><strong>Mei</strong> replied on <strong>APP-219</strong></> },
  { id: "a3", actor: KWAME, kind: "shipped", at: new Date(+NOW - 26 * 3_600_000), issue: "BIL-110", project: "Billing", summary: <><strong>Kwame</strong> shipped <strong>BIL-110</strong></> },
  { id: "a4", actor: MEI, kind: "risk", at: at(7, 9), issue: "APP-228", project: "Mobile app", summary: <><strong>Mei</strong> flagged <strong>APP-228</strong></> },
  { id: "a5", actor: KWAME, kind: "reply", at: at(7, 8), project: "Billing", summary: <><strong>Kwame</strong> replied on a thread</> },
];

const days = (first: number, spent: number[], booked: number[]) => spent.map((s, i) => ({ label: `Day ${i + 1}`, date: at(first + i, 0), spent: s, booked: booked[i] }));
const CYCLES = [
  { id: "now", label: "This cycle", name: "Cycle 14", detail: "2 days left", days: days(8, [18, 20, 9, 0, 0], [0, 0, 8, 16, 14]) },
  { id: "last", label: "Last cycle", name: "Cycle 13", detail: "Closed", days: days(1, [20, 21, 19, 18, 16], [0, 0, 0, 0, 0]) },
];
const DELIVERY = [
  {
    id: "mobile",
    label: "Mobile app",
    rows: [
      { person: INES, value: 92, change: 6 },
      { person: MEI, value: 71, change: -5 },
    ],
  },
  { id: "billing", label: "Billing", rows: [{ person: KWAME, value: 84, change: 0 }] },
];

describe("Week dashboard", () => {
  it("opens on the overview: sprint hours, delivery against the goal and the latest four updates", async () => {
    const { container } = mount(<WeekDashboard headingLevel={2} issues={ISSUES} cycles={CYCLES} delivery={DELIVERY} activity={ACTIVITY} viewers={[KWAME, MEI]} status="Synced just now" live now={NOW} />);
    expect(screen.getByRole("heading", { level: 2, name: /^My week/ })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /^Overview/ }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tab", { name: /^On me/ }).textContent).toContain("3");
    expect(screen.getByRole("tab", { name: /^Activity/ }).textContent).toContain("1");
    expect(screen.getByRole("img", { name: /^Cycle 14: Day 1 18 hours spent, 0 booked/ })).toBeTruthy();
    expect(screen.getByText("47h")).toBeTruthy();
    expect(screen.getByText("Ines Albrecht: shipped 92% of committed issues, up 6 points on last sprint")).toBeTruthy();
    expect(screen.getByText("Mei Tanaka: shipped 71% of committed issues, down 5 points on last sprint")).toBeTruthy();
    const latest = screen.getByRole("region", { name: "Latest" });
    expect(within(latest).getAllByRole("listitem")).toHaveLength(4);
    expect(within(latest).getByText("Unread:")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Also here: Kwame Mensah, Mei Tanaka" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    // The filter narrows the feed; Replies has one.
    await click(within(latest).getByRole("radio", { name: "Replies" }));
    expect(within(latest).getAllByRole("listitem")).toHaveLength(1);
  });

  it("switches the sprint and the project from their menus", async () => {
    const { container } = mount(<WeekDashboard issues={ISSUES} cycles={CYCLES} delivery={DELIVERY} now={NOW} />);
    await click(screen.getByRole("button", { name: "Sprint: This cycle" }));
    const menu = screen.getByRole("menu");
    expect(await violations(container)).toEqual([]);
    await click(within(menu).getByRole("menuitemradio", { name: /^Last cycle/ }));
    expect(screen.getByText("Cycle 13 · Closed")).toBeTruthy();
    expect(screen.getByText("94h")).toBeTruthy();

    await click(screen.getByRole("button", { name: "Project: Mobile app" }));
    await click(screen.getByRole("menuitemradio", { name: "Billing" }));
    expect(screen.getByText("Kwame Mensah: shipped 84% of committed issues, no change on last sprint")).toBeTruthy();
  });

  it("lists a tab's issues by status, filters them, and shows an empty state with New issue", async () => {
    const onTabChange = vi.fn();
    const onNewIssue = vi.fn();
    const onIssueOpen = vi.fn();
    const { container } = mount(<WeekDashboard issues={ISSUES} now={NOW} onTabChange={onTabChange} onNewIssue={onNewIssue} onIssueOpen={onIssueOpen} />);
    await click(screen.getByRole("tab", { name: /^On me/ }));
    expect(onTabChange).toHaveBeenLastCalledWith("assigned");
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByRole("heading", { name: "On me 3" })).toBeTruthy();
    expect(within(panel).getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual(["Todo1", "In progress1", "In review1"]);
    const row = within(panel).getByRole("button", { name: /Crash when rotating during checkout, 50% done/ });
    await click(row);
    expect(onIssueOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "APP-231" }));
    expect(await violations(container)).toEqual([]);

    await click(within(panel).getByRole("radio", { name: /^In review/ }));
    expect(within(panel).getByRole("heading", { name: "On me 1" })).toBeTruthy();
    expect(within(panel).queryByText("Crash when rotating during checkout")).toBeNull();

    // Changing tab clears the filter; a tab with nothing in it offers New issue.
    await click(screen.getByRole("tab", { name: /^Watching/ }));
    expect(screen.getByText("You aren't watching anything")).toBeTruthy();
    await click(screen.getByRole("button", { name: "New issue" }));
    expect(onNewIssue).toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);
  });

  it("opens an update: marks it read and jumps to its issue, which takes focus", async () => {
    const onActivityRead = vi.fn();
    mount(<WeekDashboard issues={ISSUES} activity={ACTIVITY} now={NOW} onActivityRead={onActivityRead} />);
    await click(screen.getByRole("button", { name: /^Unread:\s*Kwame handed you APP-231/ }));
    expect(onActivityRead).toHaveBeenCalledWith(expect.objectContaining({ id: "a1" }));
    expect(screen.getByRole("tab", { name: /^On me/ }).getAttribute("aria-selected")).toBe("true");
    const row = document.querySelector('[data-issue="APP-231"]') as HTMLElement;
    expect(row.getAttribute("data-flash")).toBe("true");
    expect(document.activeElement).toBe(row);
    // Read once is read: the Activity tab's count is gone.
    expect(screen.getByRole("tab", { name: /^Activity/ }).textContent).toBe("Activity");
  });

  it("groups the Activity tab by day, with a menu per update", async () => {
    const onActivityRead = vi.fn();
    const onActivityMute = vi.fn();
    const { container } = mount(<WeekDashboard issues={ISSUES} activity={ACTIVITY} now={NOW} defaultTab="activity" onActivityRead={onActivityRead} onActivityMute={onActivityMute} />);
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual(["Today", "Yesterday", "Monday, Dec 7"]);
    expect(within(panel).getByText("12m ago · Mobile app")).toBeTruthy();
    expect(within(panel).getByText("Mon · Mobile app")).toBeTruthy();

    const first = within(panel).getAllByRole("listitem")[0];
    await click(within(first).getByRole("button", { name: "More for this update" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["Open APP-231", "Mark as read", "Mute this thread"]);
    expect(await violations(container)).toEqual([]);
    await click(within(menu).getByRole("menuitem", { name: "Mark as read" }));
    expect(onActivityRead).toHaveBeenCalledWith(expect.objectContaining({ id: "a1" }));

    await click(within(first).getByRole("button", { name: "More for this update" }));
    expect(screen.getByRole("menuitem", { name: "Mark as read" }).getAttribute("aria-disabled")).toBe("true");
    await click(screen.getByRole("menuitem", { name: "Mute this thread" }));
    expect(onActivityMute).toHaveBeenCalledWith(expect.objectContaining({ id: "a1" }));
  });

  it("follows a controlled tab, and folds the aside into a drawer", async () => {
    const onTabChange = vi.fn();
    const { container } = mount(<WeekDashboard issues={ISSUES} now={NOW} tab="activity" onTabChange={onTabChange} aside={<p>Pairing until 3 PM</p>} asideLabel="Teammate" />);
    await click(screen.getByRole("tab", { name: /^Overview/ }));
    expect(onTabChange).toHaveBeenCalledWith("overview");
    expect(screen.getByRole("tab", { name: /^Activity/ }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("complementary", { name: "Teammate" })).toBeTruthy();

    await click(screen.getByRole("button", { name: "Show teammate" }));
    const drawer = screen.getByRole("dialog", { name: "Teammate" });
    expect(within(drawer).getByText("Pairing until 3 PM")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });
});

/* Dispatch board --------------------------------------------------------------------------------- */

const PEOPLE = [
  { id: "odalys", name: "Odalys Brennan", role: "CNA", area: "Riverside" },
  { id: "tobias", name: "Tobias Wendt", role: "HHA", area: "Old Town" },
  { id: "amara", name: "Amara Nwosu", role: "LPN", area: "Riverside" },
  { id: "dov", name: "Dov Abramov", role: "HHA", area: "Old Town" },
];

const VISITS: DispatchBoardVisit[] = [
  { id: "v1", person: "odalys", client: "Walter Pruitt", service: "Personal care", area: "Riverside", start: at(10, 7, 30), end: at(10, 9), status: "completed", checkIn: "Checked in 7:31 AM on site", verified: true },
  { id: "v2", person: "odalys", client: "Edith Okafor", service: "Companionship", area: "Riverside", start: at(10, 9, 15), end: at(10, 10, 45), status: "completed", travel: 12 },
  { id: "v3", person: "odalys", client: "Mabel Corrigan", service: "Meal prep", area: "Riverside", start: at(10, 13), end: at(10, 14), status: "confirmed", travel: 20 },
  { id: "v4", person: "tobias", client: "Gordon Pryce", service: "Personal care", area: "Old Town", start: at(10, 10, 30), end: at(10, 12), status: "in-progress" },
  { id: "v5", person: "tobias", client: "Lillian Sato", area: "Old Town", start: at(10, 12, 30), end: at(10, 13, 15), status: "at-risk", note: "Running late from the last visit" },
  { id: "v6", person: "amara", client: "Frank Oduya", area: "Riverside", start: at(10, 8), end: at(10, 9), status: "missed" },
  { id: "v7", person: "amara", client: "Walter Pruitt", area: "Riverside", start: at(11, 9), end: at(11, 11), status: "confirmed" },
];
const ABSENCES = [{ person: "dov", date: at(10, 0), reason: "On leave today · 2 visits moved" }];

describe("Dispatch board", () => {
  it("lays the day out by person, with coverage, an absence and a visit per block", async () => {
    const { container } = mount(<DispatchBoard headingLevel={2} people={PEOPLE} visits={VISITS} absences={ABSENCES} now={NOW} />);
    expect(screen.getByRole("heading", { level: 2, name: "Schedule" })).toBeTruthy();
    expect(screen.getByText("Thursday, December 10 · 6 visits · 3 on shift")).toBeTruthy();
    const table = screen.getByRole("table", { name: "Thu, Dec 10 · by caregiver: visits by time" });
    expect(within(table).getAllByRole("rowheader").map((r) => r.textContent)).toEqual([
      expect.stringContaining("2 need a look"),
      expect.stringContaining("Odalys Brennan"),
      expect.stringContaining("Tobias Wendt"),
      expect.stringContaining("Amara Nwosu"),
      expect.stringContaining("Dov Abramov"),
    ]);
    expect(within(table).getByRole("button", { name: "Walter Pruitt, 7:30 AM to 9:00 AM, Completed" })).toBeTruthy();
    expect(within(table).getByRole("button", { name: "Lillian Sato, 12:30 PM to 1:15 PM, At risk" })).toBeTruthy();
    expect(within(table).getByText("On leave today · 2 visits moved")).toBeTruthy();
    expect(within(table).getByText("Now,")).toBeTruthy();
    expect(screen.getByText("Showing 4 of 4 caregivers")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("opens a visit card that sends a message, and Escape closes it, giving focus back", async () => {
    const onMessage = vi.fn();
    const onVisitOpen = vi.fn();
    const { container } = mount(<DispatchBoard people={PEOPLE} visits={VISITS} now={NOW} onMessage={onMessage} onVisitOpen={onVisitOpen} />);
    const visit = screen.getByRole("button", { name: "Walter Pruitt, 7:30 AM to 9:00 AM, Completed" });
    act(() => visit.focus());
    await click(visit);
    const card = screen.getByRole("dialog", { name: "Walter Pruitt" });
    expect(visit.getAttribute("aria-expanded")).toBe("true");
    expect(within(card).getByText("Checked in 7:31 AM on site")).toBeTruthy();
    expect(within(card).getByText("7:30 AM to 9:00 AM")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    await click(within(card).getByRole("button", { name: /Open visit/ }));
    expect(onVisitOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "v1" }));
    await click(within(card).getByRole("button", { name: /Message/ }));
    const box = within(card).getByRole("textbox", { name: "Message to Odalys Brennan" });
    expect(document.activeElement).toBe(box);
    fireEvent.change(box, { target: { value: "Can you stay ten more minutes?" } });
    await click(within(card).getByRole("button", { name: /Send/ }));
    expect(onMessage).toHaveBeenCalledWith(expect.objectContaining({ id: "v1" }), "Can you stay ten more minutes?");
    expect(within(card).getByRole("status").textContent).toBe("Sent to Odalys · “Can you stay ten more minutes?”");

    await press("Escape");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(visit);
  });

  it("groups by client, searches, and pins rows until Show all", async () => {
    const onGroupByChange = vi.fn();
    mount(<DispatchBoard people={PEOPLE} visits={VISITS} absences={ABSENCES} now={NOW} pinnedRows={3} onGroupByChange={onGroupByChange} />);
    expect(screen.getByText("Showing 3 of 4 caregivers")).toBeTruthy();
    await click(screen.getByRole("button", { name: "Show all" }));
    expect(screen.getByText("Showing 4 of 4 caregivers")).toBeTruthy();

    await click(screen.getByRole("radio", { name: "Clients" }));
    expect(onGroupByChange).toHaveBeenCalledWith("clients");
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("rowheader").slice(1, 3).map((r) => r.textContent)).toEqual([expect.stringContaining("Walter Pruitt"), expect.stringContaining("Frank Oduya")]);
    // In client rows a visit is labelled with the caregiver's short name.
    expect(within(table).getAllByText("Odalys B.").length).toBeGreaterThan(0);

    const search = screen.getByRole("searchbox", { name: "Search caregivers and clients" });
    fireEvent.change(search, { target: { value: "lillian" } });
    expect(within(table).getAllByRole("rowheader")).toHaveLength(2);
    await press("Escape", search);
    expect((search as HTMLInputElement).value).toBe("");
  });

  it("shows the week as hours per day, and a day opens from it", async () => {
    const onViewChange = vi.fn();
    const onDateChange = vi.fn();
    const { container } = mount(<DispatchBoard people={PEOPLE} visits={VISITS} now={NOW} defaultDate={at(10, 0)} onViewChange={onViewChange} onDateChange={onDateChange} />);
    await click(screen.getByRole("radio", { name: "Week" }));
    expect(onViewChange).toHaveBeenLastCalledWith("week");
    const table = screen.getByRole("table", { name: "Week of Dec 7 · by caregiver: hours and visits per day" });
    expect(within(table).getByRole("columnheader", { name: "Thu 10" }).getAttribute("aria-current")).toBe("date");
    expect(await violations(container)).toEqual([]);
    await click(within(table).getByRole("button", { name: "Amara Nwosu, Friday, December 11: 2.0 hours, 1 visit. Open the day." }));
    expect(onViewChange).toHaveBeenLastCalledWith("day");
    expect(onDateChange).toHaveBeenLastCalledWith(at(11, 0));
    expect(screen.getByText("Friday, December 11", { selector: "[role=status]" })).toBeTruthy();
  });

  it("pages days, and follows a controlled date", async () => {
    const onDateChange = vi.fn();
    mount(<DispatchBoard people={PEOPLE} visits={VISITS} now={NOW} date={at(10, 0)} onDateChange={onDateChange} />);
    await click(screen.getByRole("button", { name: "Next day" }));
    expect(onDateChange).toHaveBeenCalledWith(at(11, 0));
    expect(screen.getByText("Thursday, December 10", { selector: "[role=status]" })).toBeTruthy();
    // Today is a no-op on today.
    await click(screen.getByRole("button", { name: "Today" }));
    expect(onDateChange).toHaveBeenCalledTimes(1);
  });

  it("adds a visit in a free slot, and the new block flashes once it arrives", async () => {
    function Board() {
      const [visits, setVisits] = useState(VISITS);
      return (
        <DispatchBoard
          people={PEOPLE}
          visits={visits}
          absences={ABSENCES}
          now={NOW}
          services={["Personal care", "Companionship"]}
          onVisitCreate={(draft) => setVisits((list) => [...list, { id: "new", status: "confirmed", ...draft }])}
        />
      );
    }
    const { container } = mount(<Board />);
    await click(screen.getByRole("button", { name: "New visit" }));
    const dialog = screen.getByRole("dialog", { name: "New visit" });
    // People who are off that day are not offered.
    await click(within(dialog).getByRole("combobox", { name: "Caregiver" }));
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([expect.stringContaining("Odalys"), expect.stringContaining("Tobias"), expect.stringContaining("Amara")]);
    await press("Escape");
    // The start is Odalys's next free slot after now: 11:00, clear of her 1 PM visit.
    expect(within(dialog).getByText("11:00 AM to 12:30 PM")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    await click(within(dialog).getByRole("button", { name: "Add visit" }));
    expect(within(dialog).getAllByText("Enter the client's name.").length).toBeGreaterThan(0);
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Client/ }), { target: { value: "Ruth Gallagher" } });
    await click(within(dialog).getByRole("button", { name: "Add visit" }));
    await settle();
    const added = screen.getByRole("button", { name: "Ruth Gallagher, 11:00 AM to 12:30 PM, Confirmed" });
    expect(added.className).toContain("outline-positive");
  });
});

/* Appointment calendar --------------------------------------------------------------------------- */

const STAFF = [
  { id: "juno", name: "Juno Achterberg" },
  { id: "rafe", name: "Rafe Castillo" },
];
const CUSTOMERS = [
  { id: "callum", name: "Callum Ashby", phone: "+1 555 0120" },
  { id: "delphine", name: "Delphine Roux" },
  { id: "ezra", name: "Ezra Whitlock" },
];
const SERVICES = [
  { id: "cut", name: "Haircut", minutes: 45, price: 55 },
  { id: "facial", name: "Facial", minutes: 60, price: 85 },
];
const APPOINTMENTS: AppointmentCalendarAppointment[] = [
  { id: "a1", customer: "callum", service: "cut", staff: "juno", start: at(10, 10), end: at(10, 10, 45), status: "confirmed", notes: "Shorter at the back" },
  { id: "a2", customer: "delphine", service: "facial", staff: "rafe", start: at(10, 10), end: at(10, 11), status: "booked" },
  { id: "a3", customer: "ezra", service: "cut", staff: "juno", start: at(9, 14), end: at(9, 14, 45), status: "completed" },
  { id: "a4", customer: "delphine", service: "cut", staff: "rafe", start: at(12, 9), end: at(12, 9, 45), status: "cancelled" },
];
const WAITLIST: AppointmentCalendarWaitlistEntry[] = [{ id: "w1", customer: "ezra", service: "facial", staff: "rafe", since: new Date(+NOW - 3 * 3_600_000) }];
const STATS = [
  { title: "Total appointments", value: 128, change: 8, hint: "Booked in the last 7 days." },
  { title: "No-shows", value: 4, unit: "%", change: -1, goodWhenUp: false },
];

function calendar(props: Partial<Parameters<typeof AppointmentCalendar>[0]> = {}) {
  return <AppointmentCalendar headingLevel={2} staff={STAFF} customers={CUSTOMERS} services={SERVICES} now={NOW} closedDays={[0]} {...props} />;
}

describe("Appointment calendar", () => {
  it("shows the week with stats, a column per day and a button per booking", async () => {
    const { container } = mount(calendar({ defaultAppointments: APPOINTMENTS, defaultWaitlist: WAITLIST, stats: STATS }));
    expect(screen.getByRole("heading", { level: 2, name: "Appointments" })).toBeTruthy();
    expect(screen.getByText("Week of December 7, 2026")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Total appointments" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Booked today: $140" })).toBeTruthy();
    const thursday = screen.getByRole("group", { name: "Thursday, December 10" });
    expect(within(thursday).getByRole("button", { name: "Callum Ashby, Haircut, Thursday 10:00 AM – 10:45 AM, Confirmed" })).toBeTruthy();
    expect(within(thursday).getByRole("button", { name: "Delphine Roux, Facial, Thursday 10:00 AM – 11:00 AM, Booked" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Sunday, December 13, closed" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Waitlist 1" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    const toggle = screen.getByRole("button", { name: "Hide stats" });
    await click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-label")).toBe("Show stats");
  });

  it("opens a booking's card: status moves on, Escape closes it and focus goes back", async () => {
    const onAppointmentsChange = vi.fn();
    const { container } = mount(calendar({ defaultAppointments: APPOINTMENTS, onAppointmentsChange }));
    const booking = screen.getByRole("button", { name: /^Callum Ashby, Haircut/ });
    act(() => booking.focus());
    await click(booking);
    const card = screen.getByRole("dialog", { name: "Haircut" });
    expect(within(card).getByText("Callum Ashby")).toBeTruthy();
    expect(within(card).getByRole("link", { name: "+1 555 0120" }).getAttribute("href")).toBe("tel:+15550120");
    expect(within(card).getByText("Shorter at the back")).toBeTruthy();
    expect(within(card).getByText("with Juno Achterberg")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    // It started at 10:00, so it can be marked a no-show; confirmed moves on to Check out.
    expect(within(card).getByRole("button", { name: "Mark no-show" })).toBeTruthy();
    await click(within(card).getByRole("button", { name: "Check out" }));
    expect(onAppointmentsChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ id: "a1", status: "completed" })]));
    expect(within(screen.getByRole("dialog", { name: "Haircut" })).queryByRole("button", { name: "Check out" })).toBeNull();

    await press("Escape");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(booking);
  });

  it("cancels with an Undo, and edits in a dialog that warns about a clash", async () => {
    const onAppointmentsChange = vi.fn();
    const { container } = mount(calendar({ defaultAppointments: APPOINTMENTS, onAppointmentsChange }));
    await click(screen.getByRole("button", { name: /^Callum Ashby, Haircut/ }));
    await click(screen.getByRole("button", { name: "Cancel appointment" }));
    expect(onAppointmentsChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ id: "a1", status: "cancelled" })]));
    expect(screen.getByText("Appointment cancelled")).toBeTruthy();
    await click(screen.getByRole("button", { name: "Undo" }));
    expect(onAppointmentsChange).toHaveBeenLastCalledWith(APPOINTMENTS);

    await click(screen.getByRole("button", { name: /^Callum Ashby, Haircut/ }));
    await click(screen.getByRole("button", { name: "Edit appointment" }));
    const dialog = screen.getByRole("dialog", { name: "Edit appointment" });
    expect(within(dialog).getByRole("combobox", { name: "Customer" }).textContent).toContain("Callum Ashby");
    // Rafe already has Delphine at 10.
    await pick("With", "Rafe", dialog);
    expect(within(dialog).getByText(/Rafe already has Delphine Roux at 10 – 11 AM/)).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Notes" }), { target: { value: "Bring the reference photo" } });
    await click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(onAppointmentsChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ id: "a1", staff: "rafe", notes: "Bring the reference photo" })]));
  });

  it("books a new appointment in the next free slot, after asking for what is missing", async () => {
    const onAppointmentsChange = vi.fn();
    mount(calendar({ defaultAppointments: APPOINTMENTS, onAppointmentsChange }));
    await click(screen.getByRole("button", { name: "New appointment" }));
    const dialog = screen.getByRole("dialog", { name: "New appointment" });
    await click(within(dialog).getByRole("button", { name: "Book appointment" }));
    expect(within(dialog).getAllByText("Choose a customer.").length).toBeGreaterThan(0);
    expect(within(dialog).getAllByText("Choose a service.").length).toBeGreaterThan(0);
    expect(onAppointmentsChange).not.toHaveBeenCalled();

    await pick("Customer", "Ezra", dialog);
    await pick("Service", "Facial", dialog);
    await click(within(dialog).getByRole("checkbox", { name: /Repeat weekly/ }));
    await click(within(dialog).getByRole("button", { name: "Book appointment" }));
    const list = onAppointmentsChange.mock.lastCall![0] as AppointmentCalendarAppointment[];
    const added = list.filter((a) => a.customer === "ezra" && a.service === "facial");
    // The first free slot from 11:00 is Juno's, and Repeat books four weeks.
    expect(added).toHaveLength(4);
    expect(added[0]).toMatchObject({ staff: "juno", status: "booked", start: at(10, 11), end: at(10, 12) });
    expect(added[3].start).toEqual(at(31, 11));
    expect(screen.getByText("Booked 4 weekly sessions")).toBeTruthy();
  });

  it("books from the waitlist, removes with an Undo, and auto-fills", async () => {
    const onWaitlistChange = vi.fn();
    const onAppointmentsChange = vi.fn();
    const { container } = mount(calendar({ defaultAppointments: APPOINTMENTS, defaultWaitlist: WAITLIST, onWaitlistChange, onAppointmentsChange }));
    const toggle = screen.getByRole("button", { name: "Waitlist 1" });
    await click(toggle);
    const panel = screen.getByRole("complementary", { name: "Waitlist 1" });
    expect(document.activeElement).toBe(within(panel).getByRole("button", { name: "Close waitlist" }));
    expect(within(panel).getByText("Facial · Rafe")).toBeTruthy();
    expect(within(panel).getByText("Waiting 3 h")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    await click(within(panel).getByRole("button", { name: "Book Ezra Whitlock" }));
    const dialog = screen.getByRole("dialog", { name: "New appointment" });
    expect(within(dialog).getByRole("combobox", { name: "Customer" }).textContent).toContain("Ezra Whitlock");
    expect(within(dialog).getByRole("combobox", { name: "With" }).textContent).toContain("Rafe Castillo");
    await click(within(dialog).getByRole("button", { name: "Book appointment" }));
    expect(onWaitlistChange).toHaveBeenLastCalledWith([]);
    expect(onAppointmentsChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ customer: "ezra", staff: "rafe", start: at(10, 11) })]));
  });

  it("removes from the waitlist with an Undo, and auto-fill books everyone it can", async () => {
    const onWaitlistChange = vi.fn();
    const onAppointmentsChange = vi.fn();
    mount(calendar({ defaultAppointments: APPOINTMENTS, defaultWaitlist: WAITLIST, onWaitlistChange, onAppointmentsChange }));
    await click(screen.getByRole("button", { name: "Waitlist 1" }));
    await click(screen.getByRole("button", { name: "Remove Ezra Whitlock from the waitlist" }));
    expect(onWaitlistChange).toHaveBeenLastCalledWith([]);
    await click(screen.getByRole("button", { name: "Undo" }));
    expect(onWaitlistChange).toHaveBeenLastCalledWith(WAITLIST);

    await click(screen.getByRole("button", { name: /Auto-fill/ }));
    expect(onWaitlistChange).toHaveBeenLastCalledWith([]);
    expect(onAppointmentsChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ customer: "ezra", staff: "rafe", start: at(10, 11), status: "booked" })]));
    expect(screen.getByText("Booked 1 from the waitlist")).toBeTruthy();

    // Escape closes the panel and focus goes back to its button.
    await press("Escape", screen.getByRole("button", { name: "Close waitlist" }));
    expect(screen.queryByRole("complementary", { name: /Waitlist/ })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Waitlist 0" }));
  });

  it("filters by status, and finds a booking from search", async () => {
    const { container } = mount(calendar({ defaultAppointments: APPOINTMENTS, defaultDate: at(10, 0) }));
    await click(screen.getByRole("button", { name: "Status filter: All statuses" }));
    expect(await violations(container)).toEqual([]);
    await click(screen.getByRole("menuitemcheckbox", { name: "Cancelled" }));
    await press("Escape");
    expect(screen.getByRole("button", { name: "Status filter: Cancelled" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Callum Ashby, Haircut/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Delphine Roux, Haircut, Saturday/ })).toBeTruthy();

    await click(screen.getByRole("button", { name: "Find an appointment" }));
    const box = screen.getByRole("searchbox", { name: "Customer, service or staff" });
    expect(document.activeElement).toBe(box);
    fireEvent.change(box, { target: { value: "ezra" } });
    const matches = screen.getByRole("list", { name: "Matches" });
    expect(await violations(container)).toEqual([]);
    await click(within(matches).getByRole("button", { name: /^Ezra Whitlock/ }));
    await settle();
    expect(screen.getByRole("dialog", { name: "Haircut" })).toBeTruthy();
  });

  it("shows staff columns and a month grid driven by the arrow keys", async () => {
    const onViewChange = vi.fn();
    const { container } = mount(calendar({ defaultAppointments: APPOINTMENTS, onViewChange }));
    await click(screen.getByRole("radio", { name: "Staff" }));
    expect(onViewChange).toHaveBeenLastCalledWith("staff");
    expect(screen.getByRole("group", { name: "Juno Achterberg, Thursday, December 10" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Rafe Castillo, Thursday, December 10" })).toBeTruthy();

    await click(screen.getByRole("radio", { name: "Month" }));
    const grid = screen.getByRole("grid", { name: "December 2026" });
    const today = within(grid).getByRole("gridcell", { selected: true });
    expect(today.textContent).toContain("Thursday, December 10, today, 2 appointments");
    expect(await violations(container)).toEqual([]);
    act(() => today.focus());
    await press("ArrowRight");
    expect(document.activeElement?.textContent).toContain("Friday, December 11, no appointments");
    await press("ArrowDown");
    expect(document.activeElement?.textContent).toContain("Friday, December 18");
    await press("PageDown");
    expect(screen.getByRole("grid", { name: "January 2027" })).toBeTruthy();
    expect(document.activeElement?.textContent).toContain("Monday, January 18");
    await press("Enter");
    expect(onViewChange).toHaveBeenLastCalledWith("day");
    expect(screen.getByRole("button", { name: "Next day" })).toBeTruthy();
  });

  it("follows a controlled view, date and list", async () => {
    const onViewChange = vi.fn();
    const onDateChange = vi.fn();
    const onAppointmentsChange = vi.fn();
    mount(calendar({ view: "day", date: at(10, 0), appointments: APPOINTMENTS, onViewChange, onDateChange, onAppointmentsChange }));
    await click(screen.getByRole("radio", { name: "Week" }));
    expect(onViewChange).toHaveBeenCalledWith("week");
    await click(screen.getByRole("button", { name: "Next day" }));
    expect(onDateChange).toHaveBeenCalledWith(at(11, 0));
    expect(screen.getByText("Thursday, December 10")).toBeTruthy();

    await click(screen.getByRole("button", { name: /^Delphine Roux, Facial/ }));
    await click(screen.getByRole("button", { name: "Confirm" }));
    expect(onAppointmentsChange).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ id: "a2", status: "confirmed" })]));
    // Controlled: the list does not change until the parent passes a new one.
    expect(within(screen.getByRole("dialog", { name: "Facial" })).getByText("Booked")).toBeTruthy();
  });

  it("takes every word it writes from labels, in the opened states too", async () => {
    const { container } = mount(calendar({ locale: "de-DE", labels: APPOINTMENT_LABELS, defaultAppointments: APPOINTMENTS, defaultWaitlist: WAITLIST, stats: STATS }));
    expect(screen.getByRole("button", { name: "«today»" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "«previousWeek»" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "«view»" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "«viewStaff»" })).toBeTruthy();
    expect(screen.getByText("«weekOf 7. Dezember 2026»")).toBeTruthy();
    expect(screen.getByRole("button", { name: "«waitlist» 1" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "«newAppointment»" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "«hideStats»" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "«bookedTodayTotal 140 $»" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "«about Total appointments»" })).toBeTruthy();
    expect(screen.getAllByText("«lastSevenDays»")).toHaveLength(2);
    expect(screen.getAllByText("«versusLastPeriod»")).toHaveLength(2);
    // The grid: columns, bookings and the hours, in German dates and on a 24-hour clock.
    const thursday = screen.getByRole("group", { name: "Donnerstag, 10. Dezember" });
    expect(within(thursday).getByRole("button", { name: "«bookingName Callum Ashby Haircut Donnerstag «timeRange 10:00 10:45» «confirmed»»" })).toBeTruthy();
    expect(within(thursday).getByText("«shortTimeRange 10:00 10:45»")).toBeTruthy();
    expect(screen.getByRole("group", { name: "«closedDay Sonntag, 13. Dezember»" })).toBeTruthy();
    expect(screen.getAllByText("«appointments 2»").length).toBeGreaterThan(0);
    expect(screen.getAllByText("«closed»").length).toBeGreaterThan(0);
    expect(screen.getByText("14:00")).toBeTruthy();
    expect(screen.getByText(/^«timeZone /)).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    // The status menu.
    await click(screen.getByRole("button", { name: "«statusFilter «allStatuses»»" }));
    expect(screen.getByRole("menu", { name: "«statusMenu»" })).toBeTruthy();
    await click(screen.getByRole("menuitemcheckbox", { name: "«noShow»" }));
    await click(screen.getByRole("menuitemcheckbox", { name: "«cancelled»" }));
    expect(screen.getByRole("menuitem", { name: "«showAllStatuses»" })).toBeTruthy();
    await press("Escape");
    expect(screen.getByRole("button", { name: "«statusFilter «someStatuses 2»»" })).toBeTruthy();
    await click(screen.getByRole("button", { name: "«statusFilter «someStatuses 2»»" }));
    await click(screen.getByRole("menuitem", { name: "«showAllStatuses»" }));

    // A booking's card, and the cancel bar.
    await click(screen.getByRole("button", { name: /^«bookingName Callum Ashby/ }));
    const card = screen.getByRole("dialog", { name: "Haircut" });
    expect(within(card).getByText("«confirmed»")).toBeTruthy();
    expect(within(card).getByText("«customerPrefix»")).toBeTruthy();
    expect(within(card).getByText("«notesPrefix»")).toBeTruthy();
    expect(within(card).getByText("Donnerstag, 10. Dez.")).toBeTruthy();
    expect(card.querySelector('svg[aria-label="«to»"]')).toBeTruthy();
    expect(within(card).getByText("· «duration 0 45»")).toBeTruthy();
    expect(within(card).getByText("«withStaff Juno Achterberg»")).toBeTruthy();
    expect(within(card).getByRole("button", { name: "«markNoShow»" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "«checkOut»" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "«close»" })).toBeTruthy();
    await click(within(card).getByRole("button", { name: "«cancelAppointment»" }));
    expect(screen.getAllByRole("status").some((status) => status.textContent?.includes("«appointmentCancelled»"))).toBe(true);
    expect(screen.getByRole("button", { name: "«dismiss»" })).toBeTruthy();
    await click(screen.getByRole("button", { name: "«undo»" }));

    // Search.
    await click(screen.getByRole("button", { name: "«find»" }));
    expect(screen.getByText("«searchHint»")).toBeTruthy();
    const box = screen.getByRole("searchbox", { name: "«searchField»" });
    fireEvent.change(box, { target: { value: "zzz" } });
    expect(screen.getByText("«noMatches zzz»")).toBeTruthy();
    fireEvent.change(box, { target: { value: "ezra" } });
    expect(within(screen.getByRole("list", { name: "«matches»" })).getByRole("button", { name: /Mi\., 9\. Dez\., 14:00/ })).toBeTruthy();
    await press("Escape", box);

    // The waitlist.
    await click(screen.getByRole("button", { name: "«waitlist» 1" }));
    const panel = screen.getByRole("complementary", { name: "«waitlist» 1" });
    expect(within(panel).getByText("«waited 180»")).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "«closeWaitlist»" })).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "«bookName Ezra Whitlock»" }).textContent).toBe("«book»");
    expect(within(panel).getByRole("button", { name: /«autoFill»/ })).toBeTruthy();
    await click(within(panel).getByRole("button", { name: "«remove Ezra Whitlock»" }));
    expect(screen.getByText("«removed Ezra»")).toBeTruthy();
    expect(within(panel).getByText("«nobodyWaiting»")).toBeTruthy();
    await click(within(panel).getByRole("button", { name: "«closeWaitlist»" }));

    // The booking dialog, with what it asks for.
    await click(screen.getByRole("button", { name: "«newAppointment»" }));
    const dialog = screen.getByRole("dialog", { name: "«newAppointment»" });
    expect(within(dialog).getByText("«newDescription»")).toBeTruthy();
    expect(within(dialog).getByRole("combobox", { name: "«withField»" })).toBeTruthy();
    expect(within(dialog).getByRole("checkbox", { name: /«repeat»/ })).toBeTruthy();
    expect(within(dialog).getByText("«repeatHint»")).toBeTruthy();
    expect(within(dialog).getByRole("textbox", { name: "«notesField»" }).getAttribute("placeholder")).toBe("«notesPlaceholder»");
    expect(within(dialog).getByRole("button", { name: "«close»" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "«discard»" })).toBeTruthy();
    await click(within(dialog).getByRole("button", { name: "«bookAppointment»" }));
    expect(within(dialog).getAllByText("«customerError»").length).toBeGreaterThan(0);
    expect(within(dialog).getAllByText("«serviceError»").length).toBeGreaterThan(0);
    await click(within(dialog).getByRole("combobox", { name: "«serviceField»" }));
    expect(screen.getByRole("option", { name: /«serviceMinutes 45»/ })).toBeTruthy();
    await press("Escape");
    await click(within(dialog).getByRole("button", { name: "«discard»" }));

    // The month: a day reads its own sentence.
    await click(screen.getByRole("radio", { name: "«viewMonth»" }));
    const grid = screen.getByRole("grid", { name: "Dezember 2026" });
    expect(within(grid).getByRole("gridcell", { selected: true }).textContent).toContain("«monthDay Donnerstag, 10. Dezember 2 true false»");
    expect(screen.getByRole("button", { name: "«nextMonth»" })).toBeTruthy();
  });

  it("starts its week on its locale's first day, or on Monday without a locale", () => {
    const firstColumn = () => within(screen.getByRole("grid")).getAllByRole("columnheader")[0].textContent;
    const { unmount } = mount(calendar({ defaultView: "month" }));
    expect(firstColumn()).toBe("Mon");
    unmount();
    const again = mount(calendar({ defaultView: "month", locale: "en-US" }));
    expect(firstColumn()).toBe("Sun");
    again.unmount();
    mount(calendar({ defaultView: "month", locale: "en-US", weekStartsOn: 6 }));
    expect(firstColumn()).toBe("Sat");
  });
});

/** Every word replaced by its key, with its values, so a test can tell where each one went. */
const APPOINTMENT_LABELS: AppointmentCalendarLabels = {
  booked: "«booked»", confirmed: "«confirmed»", completed: "«completed»", noShow: "«noShow»", cancelled: "«cancelled»",
  view: "«view»", viewDay: "«viewDay»", viewWeek: "«viewWeek»", viewMonth: "«viewMonth»", viewStaff: "«viewStaff»", today: "«today»",
  previousDay: "«previousDay»", previousWeek: "«previousWeek»", previousMonth: "«previousMonth»", nextDay: "«nextDay»", nextWeek: "«nextWeek»", nextMonth: "«nextMonth»",
  weekOf: "«weekOf {date}»",
  statusMenu: "«statusMenu»", statusFilter: "«statusFilter {value}»", allStatuses: "«allStatuses»", someStatuses: (count) => `«someStatuses ${count}»`, showAllStatuses: "«showAllStatuses»",
  staffMenu: "«staffMenu»", staffFilter: "«staffFilter {value}»", allStaff: "«allStaff»", someStaff: (count) => `«someStaff ${count}»`, showAllStaff: "«showAllStaff»",
  waitlist: "«waitlist»", newAppointment: "«newAppointment»", hideStats: "«hideStats»", showStats: "«showStats»",
  bookedToday: "«bookedToday»", bookedTodayTotal: "«bookedTodayTotal {total}»", nothingBookedToday: "«nothingBookedToday»",
  find: "«find»", searchField: "«searchField»", matches: "«matches»", noMatches: "«noMatches {query}»", searchHint: "«searchHint»",
  about: "«about {title}»", lastSevenDays: "«lastSevenDays»", versusLastPeriod: "«versusLastPeriod»",
  timeZone: "«timeZone {offset}»", closed: "«closed»", appointments: (count) => `«appointments ${count}»`, closedDay: "«closedDay {day}»", staffColumn: "«staffColumn {name} {day}»",
  bookingName: "«bookingName {customer} {service} {weekday} {time} {status}»", bookingNameNoService: "«bookingNameNoService {customer} {weekday} {time} {status}»",
  timeRange: "«timeRange {start} {end}»", shortTimeRange: "«shortTimeRange {start} {end}»", unknownCustomer: "«unknownCustomer»", unknown: "«unknown»",
  monthDay: (day, count, today, closed) => `«monthDay ${day} ${count} ${today} ${closed}»`, more: "«more {count}»",
  confirm: "«confirm»", checkOut: "«checkOut»", restore: "«restore»", markNoShow: "«markNoShow»", appointment: "«appointment»",
  editAppointment: "«editAppointment»", cancelAppointment: "«cancelAppointment»", close: "«close»", customerPrefix: "«customerPrefix»", notesPrefix: "«notesPrefix»",
  to: "«to»", withStaff: "«withStaff {name}»", duration: (hours, minutes) => `«duration ${hours} ${minutes}»`,
  newDescription: "«newDescription»", editDescription: "«editDescription {customer} {date}»", unnamedBooking: "«unnamedBooking»",
  discard: "«discard»", cancel: "«cancel»", bookAppointment: "«bookAppointment»", saveChanges: "«saveChanges»",
  customerField: "«customerField»", customerPlaceholder: "«customerPlaceholder»", customerError: "«customerError»",
  serviceField: "«serviceField»", servicePlaceholder: "«servicePlaceholder»", serviceError: "«serviceError»", serviceMinutes: "«serviceMinutes {minutes}»",
  withField: "«withField»", dayField: "«dayField»", dayError: "«dayError»", startsField: "«startsField»", endsField: "«endsField»", endError: "«endError»",
  clash: "«clash {staff} {customer} {time}»", they: "«they»", someone: "«someone»", repeat: "«repeat»", repeatHint: "«repeatHint»",
  notesField: "«notesField»", notesPlaceholder: "«notesPlaceholder»",
  autoFill: "«autoFill»", closeWaitlist: "«closeWaitlist»", waited: (minutes) => `«waited ${minutes}»`, book: "«book»", bookName: "«bookName {name}»",
  remove: "«remove {name}»", them: "«them»", nobodyWaiting: "«nobodyWaiting»",
  bookedWeekly: (count) => `«bookedWeekly ${count}»`, appointmentCancelled: "«appointmentCancelled»", noFreeSlot: "«noFreeSlot»", nothingToFill: "«nothingToFill»",
  bookedFromWaitlist: (count) => `«bookedFromWaitlist ${count}»`, removed: "«removed {name}»", undo: "«undo»", dismiss: "«dismiss»",
};
