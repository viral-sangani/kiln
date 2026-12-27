// The CRM pages ported from Panelo UI: Company record, Contact record and Designer profile. Each one's behaviour
// (filters, folds, panels that move, forms, menus, toggles), controlled and uncontrolled, with axe on opened states.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CompanyRecord,
  ContactRecord,
  DesignerProfile,
  type CompanyRecordGroup,
  type CompanyRecordLabels,
  type ContactRecordContact,
  type ContactRecordLabels,
  type ContactRecordTask,
  type DesignerProfileCaseStudy,
  type DesignerProfileLabels,
  type DesignerProfileProps,
} from "@kilnui/react/porcelain/blocks";
import { violations } from "./axe";

function mount(ui: ReactNode) {
  return render(
    <MotionConfig reducedMotion="always">
      <main>{ui}</main>
    </MotionConfig>,
  );
}

/** Lets promises, effects and reduced-motion exits settle. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));

const press = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el);
  });
  await settle();
};

const keyDown = async (el: Element, key: string) => {
  await act(async () => {
    fireEvent.keyDown(el, { key });
  });
  await settle();
};

const type = async (el: Element, value: string) => {
  await act(async () => {
    fireEvent.change(el, { target: { value } });
  });
};

/** The block's polite live region. */
const live = (root: HTMLElement) => root.querySelector("[aria-live=polite]")?.textContent?.replace(/ /g, "") ?? "";

afterEach(() => {
  vi.restoreAllMocks();
});

const COMPANY_X: CompanyRecordLabels = {
  activity: "Ⓧ Activity",
  emails: "Ⓧ Emails",
  files: "Ⓧ Files",
  notes: "Ⓧ Notes",
  notesAndComments: "Ⓧ Notes and comments",
  team: "Ⓧ Team",
  tasks: "Ⓧ Tasks",
  meetings: "Ⓧ Meetings",
  recordChanges: "Ⓧ Record changes",
  filters: "Ⓧ Filters",
  filtersNarrowed: "Ⓧ Filters, {shown} of {total} kinds shown",
  filterMenu: "Ⓧ Show these kinds of activity",
  showEverything: "Ⓧ Show everything",
  items: (count, n) => `Ⓧ ${n} ${count === 1 ? "item" : "items"}`,
  people: (count, n) => `Ⓧ ${n} ${count === 1 ? "person" : "people"}`,
  noMatches: "Ⓧ Nothing matches these filters",
  noMatchesHint: "Ⓧ Turn a kind back on, or show everything on the record.",
  noActivity: "Ⓧ No activity yet",
  noActivityHint: "Ⓧ Meetings, emails, notes and tasks show here as they happen.",
  emptyTab: (label) => `Ⓧ No ${label.toLowerCase()} yet`,
  emptyTabHint: (label, company) => `Ⓧ ${label} logged against ${company} show here.`,
  invited: (count) => `Ⓧ {guests} ${count === 1 ? "is" : "are"} invited to a meeting`,
  met: "Ⓧ {guests} met",
  completedTask: "Ⓧ {actor} completed a task {task}",
  hasTask: "Ⓧ {actor} has a task {task}",
  done: "Ⓧ , done",
  addedFile: "Ⓧ {actor} added {file} to {files}",
  addedToList: "Ⓧ {actor} added {company} to {list}",
  leftComment: "Ⓧ {actor} left a comment",
  addedNote: "Ⓧ {actor} added a note",
  sentEmail: "Ⓧ {actor} sent an email",
  movedDeal: "Ⓧ {actor} moved {deal} from {from} {to}",
  to: "Ⓧ to",
  scheduled: "Ⓧ Scheduled",
  completed: "Ⓧ Completed",
  messagesInThread: (count, n) => `Ⓧ ${n} ${count === 1 ? "message" : "messages"} in thread`,
  showUpcoming: (count, n) => `Ⓧ Show ${n} upcoming ${count === 1 ? "activity" : "activities"}`,
  hideUpcoming: (count, n) => `Ⓧ Hide ${n} upcoming ${count === 1 ? "activity" : "activities"}`,
  going: "Ⓧ Going",
  maybe: "Ⓧ Maybe",
  awaiting: "Ⓧ Awaiting",
  goingCount: "Ⓧ {count} going",
  maybeCount: "Ⓧ {count} maybe",
  awaitingCount: "Ⓧ {count} awaiting",
  weak: "Ⓧ Weak",
  good: "Ⓧ Good",
  strong: "Ⓧ Strong",
  veryStrong: "Ⓧ Very strong",
  strengthWith: "Ⓧ {strength} with {name}",
  recordDetails: "Ⓧ Record details",
  connection: "Ⓧ Connection",
  connectionWith: "Ⓧ With {name}",
  about: "Ⓧ About",
  deal: "Ⓧ Deal",
  lists: "Ⓧ Lists",
  star: "Ⓧ Star {name}",
  backTo: "Ⓧ Back to {page}",
  record: "Ⓧ {name} record",
  lastEmail: "Ⓧ Last email from {name}, {when}",
  close: "Ⓧ Close",
  moreCrumbs: (count) => `Ⓧ Show ${count} more`,
};

/* Company record --------------------------------------------------------------------------------- */

const MAYA = { name: "Maya Ortiz", role: "CEO" };
const LENA = { name: "Lena Park", role: "Account executive" };
const OMAR = { name: "Omar Haddad" };

const GROUPS: CompanyRecordGroup[] = [
  {
    id: "upcoming",
    label: "Upcoming",
    upcoming: true,
    items: [
      {
        id: "e1",
        kind: "meeting",
        dateTime: "2026-12-14T15:00",
        when: "Tomorrow",
        title: "Rollout planning",
        time: "3:00 PM – 3:45 PM",
        status: "scheduled",
        guests: [
          { person: MAYA, rsvp: "yes" },
          { person: LENA, rsvp: "maybe" },
        ],
      },
    ],
  },
  {
    id: "week",
    label: "This week",
    year: 2026,
    items: [
      { id: "m1", kind: "email", dateTime: "2026-12-10T09:12", when: "3 days ago", actor: MAYA, subject: "Re: Signed agreement", snippet: "Signed copy attached." },
      { id: "n1", kind: "note", dateTime: "2026-12-09T11:05", when: "Dec 9", actor: OMAR, title: "Security review", text: "SAML SSO on day one." },
    ],
  },
];

function company(extra: Partial<Parameters<typeof CompanyRecord>[0]> = {}) {
  return (
    <CompanyRecord
      company={{ name: "Northwind", subtitle: "Developer tools", about: "Design-to-code tooling." }}
      activity={GROUPS}
      team={[{ ...MAYA, strength: "strong" }]}
      facts={[{ label: "Location", value: "Lisbon" }]}
      connection={{ strength: "strong", with: "Lena Park", basis: "52 emails" }}
      lastEmail={{ from: "Maya Ortiz", when: "3 days ago" }}
      breadcrumbs={[{ label: "Companies", href: "#companies" }]}
      {...extra}
    />
  );
}

describe("Company record", () => {
  it("narrows the timeline from the Filters menu and widens it again", async () => {
    const onFiltersChange = vi.fn();
    const { container } = mount(company({ onFiltersChange }));
    expect(screen.getByText("Re: Signed agreement")).toBeTruthy();
    await press(screen.getByRole("button", { name: "Filters" }));
    const menu = screen.getByRole("menu", { name: "Show these kinds of activity" });
    const emails = within(menu).getByRole("menuitemcheckbox", { name: /Emails/ });
    expect(emails.getAttribute("aria-checked")).toBe("true");
    expect(within(menu).getByRole("menuitem", { name: "Show everything" }).getAttribute("aria-disabled")).toBe("true");
    expect(await violations(document.body)).toEqual([]);

    await press(emails);
    expect(onFiltersChange).toHaveBeenLastCalledWith(["meetings", "notes", "files", "tasks", "changes"]);
    expect(screen.queryByText("Re: Signed agreement")).toBeNull();
    expect(screen.getByText("Security review")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Filters, 5 of 6 kinds shown" })).toBeTruthy();

    await press(screen.getByRole("menuitem", { name: "Show everything" }));
    expect(onFiltersChange).toHaveBeenLastCalledWith(["meetings", "emails", "notes", "files", "tasks", "changes"]);
    expect(container.textContent).toContain("Re: Signed agreement");
  });

  it("follows controlled filters and shows a way back when nothing matches", async () => {
    mount(company({ filters: ["files"] }));
    expect(screen.queryByText("Rollout planning")).toBeNull();
    expect(screen.getByText("Nothing matches these filters")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show everything" })).toBeTruthy();
  });

  it("lists meeting guests in a popover", async () => {
    mount(company());
    const trigger = screen.getAllByRole("button", { name: /2 people/ })[0]!;
    await press(trigger);
    const pop = screen.getByRole("dialog", { name: "Rollout planning" });
    expect(within(pop).getByText("Maya Ortiz")).toBeTruthy();
    expect(within(pop).getByText("1 going · 1 maybe")).toBeTruthy();
    expect(await violations(document.body)).toEqual([]);
  });

  it("folds a group and stars the record", async () => {
    const onStarredChange = vi.fn();
    mount(company({ onStarredChange }));
    const fold = screen.getByRole("button", { name: /This week/ });
    expect(fold.getAttribute("aria-expanded")).toBe("true");
    await press(fold);
    expect(fold.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Security review")).toBeNull();

    const star = screen.getByRole("button", { name: "Star Northwind" });
    expect(star.getAttribute("aria-pressed")).toBe("false");
    await press(star);
    expect(star.getAttribute("aria-pressed")).toBe("true");
    expect(onStarredChange).toHaveBeenCalledWith(true);
  });

  it("opens the Emails tab from the last-email chip", async () => {
    const onTabChange = vi.fn();
    mount(company({ onTabChange }));
    await press(screen.getByRole("button", { name: "Last email from Maya Ortiz, 3 days ago" }));
    expect(onTabChange).toHaveBeenCalledWith("emails");
    expect(screen.getByRole("tab", { name: /Emails/ }).getAttribute("aria-selected")).toBe("true");
  });

  it("moves the details into a drawer when the block is narrow", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 600, height: 800, top: 0, left: 0, right: 600, bottom: 800, x: 0, y: 0, toJSON: () => ({}) });
    mount(company());
    await settle();
    expect(screen.queryByRole("complementary")).toBeNull();
    const toggle = screen.getByRole("button", { name: "Record details" });
    await press(toggle);
    const drawer = screen.getByRole("dialog", { name: "Record details" });
    expect(within(drawer).getByText("Lisbon")).toBeTruthy();
    expect(within(drawer).getByRole("heading", { name: "About", level: 3 })).toBeTruthy();
    expect(await violations(document.body)).toEqual([]);
  });

  it("passes axe in Light and with its details beside the timeline", async () => {
    const { container } = mount(company({ headingLevel: 3 }));
    expect(screen.getByRole("complementary", { name: "Record details" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Northwind", level: 3 })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("writes every word from its labels, with counts in its locale", async () => {
    const view = mount(company({ labels: COMPANY_X, locale: "ar-EG" }));
    expect(screen.getByRole("tablist", { name: "Ⓧ Northwind record" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /Ⓧ Activity/ }).getAttribute("aria-selected")).toBe("true");
    expect(view.container.textContent).toMatch(/Ⓧ .*Omar Haddad added a note/);
    expect(view.container.textContent).toContain("Ⓧ Scheduled");
    expect(screen.getByRole("button", { name: "This week, Ⓧ ٢ items" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ⓧ Star Northwind" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ⓧ Last email from Maya Ortiz, 3 days ago" })).toBeTruthy();
    const details = screen.getByRole("complementary", { name: "Ⓧ Record details" });
    expect(within(details).getByRole("heading", { name: "Ⓧ About" })).toBeTruthy();
    expect(within(details).getByText("Ⓧ Connection")).toBeTruthy();
    expect(view.container.textContent).toContain("Ⓧ Ⓧ Strong with Lena Park");

    await press(screen.getAllByRole("button", { name: /Ⓧ ٢ people/ })[0]!);
    expect(within(screen.getByRole("dialog", { name: "Rollout planning" })).getByText("Ⓧ ١ going · Ⓧ ١ maybe")).toBeTruthy();
    await keyDown(document.activeElement!, "Escape");

    await press(screen.getByRole("button", { name: "Ⓧ Filters" }));
    const menu = screen.getByRole("menu", { name: "Ⓧ Show these kinds of activity" });
    const emails = within(menu).getByRole("menuitemcheckbox", { name: /Ⓧ Emails/ });
    expect(emails.textContent).toContain("Ⓧ ١ item");
    await press(emails);
    expect(screen.getByRole("button", { name: "Ⓧ Filters, ٥ of ٦ kinds shown" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Ⓧ Show everything" })).toBeTruthy();
    view.unmount();

    mount(company({ labels: COMPANY_X, filters: ["files"] }));
    expect(screen.getByText("Ⓧ Nothing matches these filters")).toBeTruthy();
    expect(screen.getByText("Ⓧ Turn a kind back on, or show everything on the record.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ⓧ Show everything" })).toBeTruthy();
    await press(screen.getByRole("tab", { name: /Ⓧ Files/ }));
    expect(screen.getByText("Ⓧ Ⓧ Files logged against Northwind show here.")).toBeTruthy();
  });
});

const CONTACT_X: ContactRecordLabels = {
  call: "Ⓧ Call",
  meeting: "Ⓧ Meeting",
  note: "Ⓧ Note",
  followUp: "Ⓧ Follow-up",
  todo: "Ⓧ To do",
  inProgress: "Ⓧ In progress",
  done: "Ⓧ Done",
  high: "Ⓧ High",
  medium: "Ⓧ Medium",
  low: "Ⓧ Low",
  outgoingCall: "Ⓧ Outgoing call",
  incomingCall: "Ⓧ Incoming call",
  missedCall: "Ⓧ Missed call",
  contactInformation: "Ⓧ Contact information",
  about: "Ⓧ About",
  companyInformation: "Ⓧ Company information",
  movePanel: "Ⓧ Move {panel}",
  moveHint: "Ⓧ Drag to move, or use the arrow keys: up and down reorder, left and right switch column.",
  dropHere: "Ⓧ Drop a section here",
  movedFirst: "Ⓧ {panel} moved to the first column, position {position} of {total}.",
  movedLast: "Ⓧ {panel} moved to the last column, position {position} of {total}.",
  emailField: "Ⓧ Email",
  phone: "Ⓧ Phone",
  address: "Ⓧ Address",
  localTime: "Ⓧ Local time",
  unknownTimeZone: "Ⓧ Unknown time zone",
  description: "Ⓧ Description",
  industry: "Ⓧ Industry",
  keywords: "Ⓧ Keywords",
  links: "Ⓧ Links",
  showMore: "Ⓧ Show more",
  showLess: "Ⓧ Show less",
  moreKeywords: "Ⓧ {count} more",
  showFewer: "Ⓧ Show fewer",
  copyLink: "Ⓧ Copy link",
  copied: "Ⓧ Copied",
  openCompany: "Ⓧ Open {name}",
  linkToCopied: "Ⓧ Link to {name} copied",
  copyLinkFailed: "Ⓧ Couldn’t copy the link.",
  history: "Ⓧ {name}’s history",
  activity: "Ⓧ Activity",
  tasks: "Ⓧ Tasks",
  calls: "Ⓧ Calls",
  deals: "Ⓧ Deals",
  email: "Ⓧ Email",
  entries: (count, n) => `Ⓧ ${n} ${count === 1 ? "entry" : "entries"}`,
  nothingLogged: "Ⓧ Nothing logged yet.",
  taskCount: (count, n) => `Ⓧ ${n} ${count === 1 ? "task" : "tasks"}`,
  tasksTotal: "Ⓧ {tasks} · {open} open",
  noTasks: "Ⓧ No tasks on this contact yet.",
  statusIs: "Ⓧ Status: {status}",
  statusOf: "Ⓧ Status of {task}",
  changeStatus: "Ⓧ Status: {status}. Change the status of {task}",
  status: "Ⓧ Status",
  priorityIs: "Ⓧ Priority: {priority}",
  minutesTalked: "Ⓧ {count} min talked",
  minutes: "Ⓧ {count} min",
  noCalls: "Ⓧ No calls yet.",
  openValue: "Ⓧ {value} open",
  closes: "Ⓧ closes {date}",
  dealStage: "Ⓧ {deal} stage",
  stageOf: "Ⓧ {stage}, stage {position} of {total}",
  noDeals: "Ⓧ No deals yet.",
  unread: "Ⓧ {count} unread",
  threads: (count, n) => `Ⓧ ${n} ${count === 1 ? "thread" : "threads"}`,
  unreadSubject: "Ⓧ {subject}, unread",
  fromYou: "Ⓧ You · {when}",
  noEmail: "Ⓧ No email yet.",
  backTo: "Ⓧ Back to {page}",
  create: "Ⓧ Create",
  addToContact: "Ⓧ Add to this contact",
  composeTask: "Ⓧ Task",
  composeCall: "Ⓧ Call log",
  archivedBadge: "Ⓧ Archived",
  roleAt: "Ⓧ {role} at {company}",
  emailPerson: "Ⓧ Email {name}",
  callPerson: "Ⓧ Call {name}",
  scheduleMeeting: "Ⓧ Schedule a meeting",
  meetingWith: "Ⓧ Meeting with {name}",
  createTask: "Ⓧ Create task",
  addToList: "Ⓧ Add to list",
  onLists: (count, n) => `Ⓧ on ${n} ${count === 1 ? "list" : "lists"}`,
  lists: "Ⓧ Lists",
  addedTo: "Ⓧ Added to {list}",
  removedFrom: "Ⓧ Removed from {list}",
  edit: "Ⓧ Edit",
  moreActions: "Ⓧ More actions",
  copyEmail: "Ⓧ Copy email",
  emailCopied: "Ⓧ Email copied",
  copyContactLink: "Ⓧ Copy link to contact",
  linkCopied: "Ⓧ Link copied",
  copyFailed: "Ⓧ Couldn’t copy. Select the text and copy it instead.",
  restoreContact: "Ⓧ Restore contact",
  archiveContact: "Ⓧ Archive contact",
  restored: "Ⓧ {name} restored",
  archived: "Ⓧ {name} archived",
  taskAdded: "Ⓧ Task added for {name}",
  logged: "Ⓧ {kind} logged",
  contactSaved: "Ⓧ Contact saved",
  logTitle: (label) => `Ⓧ Log a ${label.toLowerCase()}`,
  taskHint: "Ⓧ It lands on {name}’s tasks as to do.",
  logHint: "Ⓧ It is added to {name}’s activity, dated now.",
  logIt: "Ⓧ Log it",
  cancel: "Ⓧ Cancel",
  save: "Ⓧ Save",
  typeOfWork: "Ⓧ Type of work",
  whatHappened: "Ⓧ What happened",
  titleField: "Ⓧ Title",
  titlePlaceholder: "Ⓧ What needs doing?",
  details: "Ⓧ Details",
  summary: "Ⓧ Summary",
  optional: "Ⓧ Optional.",
  logShortcut: "Ⓧ Ctrl or Cmd+Enter logs it.",
  summaryPlaceholder: "Ⓧ What was said or decided?",
  priority: "Ⓧ Priority",
  due: "Ⓧ Due",
  titleError: "Ⓧ Give the task a title.",
  dueError: "Ⓧ Pick when it is due.",
  textError: "Ⓧ Say what happened.",
  editContact: "Ⓧ Edit contact",
  editHint: "Ⓧ Changes show on the record straight away.",
  name: "Ⓧ Name",
  role: "Ⓧ Role",
  company: "Ⓧ Company",
  city: "Ⓧ City",
  nameError: "Ⓧ Enter a name.",
  emailError: "Ⓧ Enter an email like name@company.com.",
  close: "Ⓧ Close",
  moreCrumbs: (count) => `Ⓧ Show ${count} more`,
};

/* Contact record --------------------------------------------------------------------------------- */

const ANA: ContactRecordContact = {
  name: "Ana Ruiz",
  role: "Head of finance",
  company: "Lumen Labs",
  city: "Porto",
  email: "ana@lumen.example",
  phones: [{ number: "+351 210 000 000", label: "Work" }],
  address: "Rua Nova 1, Porto",
  timeZone: "Europe/Lisbon",
  bio: "Ana runs finance at Lumen Labs and owns the budget for the new billing platform. She reads every invoice line, signs off anything over fifty thousand and wants a phased rollout with a fixed quote before the board meets in January.",
  href: "#contacts/ana",
};

const TASKS: ContactRecordTask[] = [
  { id: "t1", kind: "follow-up", title: "Send the quote", when: "Due Dec 16", status: "todo", priority: "high" },
  { id: "t2", kind: "call", title: "Confirm invoicing", when: "Done Dec 9", status: "done", priority: "low" },
];

const NOW = new Date("2026-12-13T10:00:00Z");

function contact(extra: Partial<Parameters<typeof ContactRecord>[0]> = {}) {
  return (
    <ContactRecord
      contact={ANA}
      company={{ name: "Lumen Labs", tagline: "Billing", href: "#companies/lumen", keywords: ["a", "b", "c", "d", "e", "f", "g", "h"], links: [{ label: "Website", href: "#site", kind: "website" }] }}
      about={[{ label: "Lifecycle stage", value: "Customer" }]}
      activity={[{ id: "a1", kind: "call", when: "Dec 11", text: "Went through pricing." }]}
      tasks={TASKS}
      calls={[{ id: "c1", direction: "missed", when: "Dec 2", minutes: 0 }]}
      deals={[{ id: "d1", name: "Billing platform", value: 96000, stage: "Proposal" }]}
      emails={[{ id: "m1", subject: "Re: Quote", snippet: "Two phases works.", when: "Dec 12", from: "them", unread: true }]}
      breadcrumbs={[{ label: "Contacts", href: "#contacts" }]}
      availableLists={["Renewals", "Champions"]}
      defaultLists={["Renewals"]}
      onTaskCreate={() => {}}
      onActivityLog={() => {}}
      onTaskStatusChange={() => {}}
      onContactSave={() => {}}
      now={NOW}
      {...extra}
    />
  );
}

/** The panel titles in the order they sit in the DOM. */
const panelOrder = () => screen.getAllByRole("button", { name: /^Move / }).map((b) => b.getAttribute("aria-label")!.replace("Move ", ""));

describe("Contact record", () => {
  it("moves side panels with the grip's arrow keys and says where they went", async () => {
    const onLayoutChange = vi.fn();
    const { container } = mount(contact({ onLayoutChange }));
    expect(panelOrder()).toEqual(["Contact information", "About", "Company information"]);

    const about = screen.getByRole("button", { name: "Move About" });
    expect(about.getAttribute("aria-describedby")).toBeTruthy();
    await keyDown(about, "ArrowUp");
    expect(onLayoutChange).toHaveBeenLastCalledWith({ start: ["about", "contact"], end: ["company"] });
    expect(panelOrder()).toEqual(["About", "Contact information", "Company information"]);
    expect(live(container)).toBe("About moved to the first column, position 1 of 2.");

    // Up from the top does nothing; right moves it to the other column at the same position.
    await keyDown(screen.getByRole("button", { name: "Move About" }), "ArrowUp");
    expect(onLayoutChange).toHaveBeenCalledTimes(1);
    await keyDown(screen.getByRole("button", { name: "Move About" }), "ArrowRight");
    expect(onLayoutChange).toHaveBeenLastCalledWith({ start: ["contact"], end: ["about", "company"] });
    expect(live(container)).toBe("About moved to the last column, position 1 of 2.");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Move About" }));
  });

  it("follows a controlled layout and shows a drop target in an empty column", async () => {
    mount(contact({ layout: { start: ["contact", "about", "company"], end: [] } }));
    expect(panelOrder()).toEqual(["Contact information", "About", "Company information"]);
    expect(screen.getByText("Drop a section here")).toBeTruthy();
    await keyDown(screen.getByRole("button", { name: "Move Contact information" }), "ArrowDown");
    // Controlled without a handler: nothing moves.
    expect(panelOrder()).toEqual(["Contact information", "About", "Company information"]);
  });

  it("creates a task, checking the title first", async () => {
    const onTaskCreate = vi.fn();
    const { container } = mount(contact({ onTaskCreate }));
    await press(screen.getByRole("button", { name: "Create task" }));
    const dialog = screen.getByRole("dialog", { name: "Create task" });
    expect(within(dialog).getByRole("radio", { name: "Follow-up" }).getAttribute("aria-checked")).toBe("true");
    expect(await violations(document.body)).toEqual([]);

    await press(within(dialog).getByRole("button", { name: "Create task" }));
    expect(onTaskCreate).not.toHaveBeenCalled();
    const title = within(dialog).getByRole("textbox", { name: /Title/ });
    expect(title.getAttribute("aria-invalid")).toBe("true");
    expect(within(dialog).getAllByText("Give the task a title.").length).toBeGreaterThan(0);
    expect(document.activeElement).toBe(title);
    expect(await violations(document.body)).toEqual([]);

    await type(title, "  Book the review  ");
    await press(within(dialog).getByRole("radio", { name: "High" }));
    await press(within(dialog).getByRole("button", { name: "Create task" }));
    expect(onTaskCreate).toHaveBeenCalledWith(expect.objectContaining({ kind: "follow-up", title: "Book the review", priority: "high", due: expect.any(Date) }));
    expect(screen.queryByRole("dialog", { name: "Create task" })).toBeNull();
    expect(live(container)).toBe("Task added for Ana");
  });

  it("schedules a meeting as a task with a title filled in", async () => {
    mount(contact());
    await press(screen.getByRole("button", { name: "Schedule a meeting" }));
    const dialog = screen.getByRole("dialog", { name: "Create task" });
    expect((within(dialog).getByRole("textbox", { name: /Title/ }) as HTMLInputElement).value).toBe("Meeting with Ana");
    expect(within(dialog).getByRole("radio", { name: "Meeting" }).getAttribute("aria-checked")).toBe("true");
  });

  it("logs a note from the Create menu", async () => {
    const onActivityLog = vi.fn();
    const onTabChange = vi.fn();
    mount(contact({ onActivityLog, onTabChange, defaultTab: "calls" }));
    await press(screen.getByRole("button", { name: "Create" }));
    expect(await violations(document.body)).toEqual([]);
    await press(screen.getByRole("menuitem", { name: "Note" }));
    const dialog = screen.getByRole("dialog", { name: "Log a note" });
    await press(within(dialog).getByRole("button", { name: "Log it" }));
    expect(within(dialog).getAllByText("Say what happened.").length).toBeGreaterThan(0);
    await type(within(dialog).getByRole("textbox", { name: /Summary/ }), "Agreed to two phases.");
    await press(within(dialog).getByRole("button", { name: "Log it" }));
    expect(onActivityLog).toHaveBeenCalledWith(expect.objectContaining({ kind: "note", text: "Agreed to two phases.", at: expect.any(Date) }));
    expect(onTabChange).toHaveBeenCalledWith("activity");
  });

  it("changes a task's status from its menu", async () => {
    const onTaskStatusChange = vi.fn();
    mount(contact({ onTaskStatusChange, defaultTab: "tasks" }));
    await press(screen.getByRole("button", { name: "Status: To do. Change the status of Send the quote" }));
    const menu = screen.getByRole("menu", { name: "Status of Send the quote" });
    expect(within(menu).getByRole("menuitemradio", { name: "To do" }).getAttribute("aria-checked")).toBe("true");
    expect(await violations(document.body)).toEqual([]);
    await press(within(menu).getByRole("menuitemradio", { name: "Done" }));
    expect(onTaskStatusChange).toHaveBeenCalledWith("t1", "done");
  });

  it("adds the contact to lists, uncontrolled", async () => {
    const onListsChange = vi.fn();
    const { container } = mount(contact({ onListsChange }));
    const trigger = screen.getByRole("button", { name: /Add to list, on 1 list/ });
    await press(trigger);
    await press(screen.getByRole("menuitemcheckbox", { name: "Champions" }));
    expect(onListsChange).toHaveBeenCalledWith(["Renewals", "Champions"]);
    expect(screen.getByRole("menuitemcheckbox", { name: "Champions" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("button", { name: /Add to list, on 2 lists/ })).toBeTruthy();
    expect(live(container)).toBe("Added to Champions");
  });

  it("archives and restores, and copies the email", async () => {
    const onArchivedChange = vi.fn();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    const { container } = mount(contact({ onArchivedChange }));
    await press(screen.getByRole("button", { name: "More actions" }));
    await press(screen.getByRole("menuitem", { name: "Copy email" }));
    expect(writeText).toHaveBeenCalledWith("ana@lumen.example");
    expect(live(container)).toBe("Email copied");

    await press(screen.getByRole("button", { name: "More actions" }));
    await press(screen.getByRole("menuitem", { name: "Archive contact" }));
    expect(onArchivedChange).toHaveBeenCalledWith(true);
    expect(within(screen.getByRole("heading", { name: /Ana Ruiz/ })).getByText("Archived")).toBeTruthy();
    await press(screen.getByRole("button", { name: "More actions" }));
    await press(screen.getByRole("menuitem", { name: "Restore contact" }));
    expect(onArchivedChange).toHaveBeenLastCalledWith(false);
  });

  it("edits the contact and checks the email", async () => {
    const onContactSave = vi.fn();
    mount(contact({ onContactSave }));
    await press(screen.getByRole("button", { name: "Edit" }));
    const dialog = screen.getByRole("dialog", { name: "Edit contact" });
    const email = within(dialog).getByRole("textbox", { name: "Email" });
    await type(email, "ana@");
    await press(within(dialog).getByRole("button", { name: "Save" }));
    expect(onContactSave).not.toHaveBeenCalled();
    expect(email.getAttribute("aria-invalid")).toBe("true");
    expect(await violations(document.body)).toEqual([]);
    await type(email, "ana.ruiz@lumen.example ");
    await type(within(dialog).getByRole("textbox", { name: "City" }), "Lisbon");
    await press(within(dialog).getByRole("button", { name: "Save" }));
    expect(onContactSave).toHaveBeenCalledWith({ name: "Ana Ruiz", role: "Head of finance", company: "Lumen Labs", city: "Lisbon", email: "ana.ruiz@lumen.example" });
  });

  it("folds the bio and the keywords, and shows their local time", async () => {
    mount(contact());
    const more = screen.getAllByRole("button", { name: "Show more" })[0]!;
    expect(more.getAttribute("aria-expanded")).toBe("false");
    await press(more);
    expect(more.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/before the board meets in January\./)).toBeTruthy();
    await press(screen.getByRole("button", { name: "2 more" }));
    expect(screen.getByText("h")).toBeTruthy();
    expect(screen.getByText("10:00 AM")).toBeTruthy();
  });

  it("counts the history in its tabs and passes axe", async () => {
    const { container } = mount(contact({ headingLevel: 3 }));
    expect(screen.getByRole("tablist", { name: "Ana’s history" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /Tasks/ }).textContent).toContain("1");
    expect(screen.getByRole("heading", { name: "Ana Ruiz", level: 3 })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Contact information", level: 4 })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    await press(screen.getByRole("tab", { name: /Deals/ }));
    expect(screen.getByRole("meter", { name: "Billing platform stage" }).getAttribute("aria-valuetext")).toBe("Proposal, stage 3 of 5");
    expect(await violations(container)).toEqual([]);
    await press(screen.getByRole("tab", { name: /Email/ }));
    expect(screen.getByText("Re: Quote, unread")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("writes every word from its labels, in its menus, dialogs and announcements too", async () => {
    const { container } = mount(contact({ labels: CONTACT_X }));
    expect(screen.getByRole("tablist", { name: "Ⓧ Ana’s history" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Ⓧ Contact information" })).toBeTruthy();
    expect(screen.getByText("Ⓧ 1 entry")).toBeTruthy();
    expect(screen.getByText("Ⓧ Ⓧ 2 tasks · 1 open")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ⓧ Status: Ⓧ To do. Change the status of Send the quote" })).toBeTruthy();
    expect(screen.getByText("Ⓧ Priority: Ⓧ High")).toBeTruthy();
    expect(screen.getByText("Ⓧ Local time")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ⓧ 2 more" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ⓧ Show more" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ⓧ Copy link" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ⓧ Open Lumen Labs" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ⓧ Email Ana" })).toBeTruthy();
    expect(screen.getByText("Ⓧ Back to Contacts")).toBeTruthy();

    await keyDown(screen.getByRole("button", { name: "Ⓧ Move Ⓧ About" }), "ArrowUp");
    expect(live(container)).toBe("Ⓧ Ⓧ About moved to the first column, position 1 of 2.");

    await press(screen.getByRole("button", { name: "Ⓧ Create" }));
    await press(screen.getByRole("menuitem", { name: "Ⓧ Call log" }));
    const log = screen.getByRole("dialog", { name: /^Ⓧ Log a/ });
    await press(within(log).getByRole("button", { name: "Ⓧ Log it" }));
    expect(within(log).getAllByText("Ⓧ Say what happened.").length).toBeGreaterThan(0);
    expect(within(log).getByRole("radiogroup", { name: "Ⓧ What happened" })).toBeTruthy();
    await press(within(log).getByRole("button", { name: "Ⓧ Close" }));

    await press(screen.getByRole("button", { name: "Ⓧ Add to list, Ⓧ on 1 list" }));
    await press(screen.getByRole("menuitemcheckbox", { name: "Champions" }));
    expect(live(container)).toBe("Ⓧ Added to Champions");

    await press(screen.getByRole("button", { name: "Ⓧ Edit" }));
    const edit = screen.getByRole("dialog", { name: "Ⓧ Edit contact" });
    await type(within(edit).getByRole("textbox", { name: /Ⓧ Name/ }), " ");
    await press(within(edit).getByRole("button", { name: "Ⓧ Save" }));
    expect(within(edit).getAllByText("Ⓧ Enter a name.").length).toBeGreaterThan(0);
    await press(within(edit).getByRole("button", { name: "Ⓧ Cancel" }));

    await press(screen.getByRole("button", { name: "Ⓧ More actions" }));
    await press(screen.getByRole("menuitem", { name: "Ⓧ Archive contact" }));
    expect(screen.getByText("Ⓧ Archived")).toBeTruthy();
    expect(live(container)).toBe("Ⓧ Ana archived");

    await press(screen.getByRole("tab", { name: /Ⓧ Calls/ }));
    expect(screen.getByText("Ⓧ Missed call")).toBeTruthy();
    expect(screen.getByText("Ⓧ 0 min talked")).toBeTruthy();
    await press(screen.getByRole("tab", { name: /Ⓧ Deals/ }));
    expect(screen.getByRole("meter", { name: "Ⓧ Billing platform stage" }).getAttribute("aria-valuetext")).toBe("Ⓧ Proposal, stage 3 of 5");
    expect(screen.getByText("Ⓧ $96,000 open")).toBeTruthy();
    await press(screen.getByRole("tab", { name: /Ⓧ Email/ }));
    expect(screen.getByText("Ⓧ Re: Quote, unread")).toBeTruthy();
    expect(screen.getByText("Ⓧ 1 unread")).toBeTruthy();
  });
});

const PROFILE_X: DesignerProfileLabels = {
  verified: "Ⓧ Verified designer",
  onlineNow: "Ⓧ Online now",
  moreOptions: "Ⓧ More options",
  hireMe: "Ⓧ Hire me",
  follow: "Ⓧ Follow",
  following: "Ⓧ Following",
  followed: "Ⓧ You’re following {name}",
  unfollowed: "Ⓧ You unfollowed {name}",
  copyProfileLink: "Ⓧ Copy profile link",
  shareProfile: "Ⓧ Share profile",
  muteUpdates: "Ⓧ Mute updates",
  reportProfile: "Ⓧ Report profile",
  profileLinkCopied: "Ⓧ Profile link copied",
  copyFailed: "Ⓧ Couldn’t copy the link.",
  mutedNotice: "Ⓧ Updates from {name} muted",
  unmutedNotice: "Ⓧ Updates from {name} back on",
  reported: "Ⓧ Thanks. We’ll review this profile.",
  experience: "Ⓧ Experience",
  aboutMe: "Ⓧ About me",
  featured: "Ⓧ My work has been featured on {links}.",
  readMore: "Ⓧ Read more",
  readLess: "Ⓧ Read less",
  details: "Ⓧ Details",
  skills: "Ⓧ Skills",
  filterBySkill: "Ⓧ Filter case studies by skill",
  all: "Ⓧ All",
  location: "Ⓧ Location",
  website: "Ⓧ Website",
  email: "Ⓧ Email",
  opensInNewTab: "Ⓧ , opens in a new tab",
  addToList: "Ⓧ Add to list",
  inList: "Ⓧ In {list}",
  inLists: (_, n) => `Ⓧ In ${n} lists`,
  saveTo: "Ⓧ Save {name} to",
  newListName: "Ⓧ New list name",
  newListPlaceholder: "Ⓧ New list, then Enter",
  savedTo: "Ⓧ Saved to {list}",
  removedFrom: "Ⓧ Removed from {list}",
  message: "Ⓧ Message",
  caseStudies: "Ⓧ Case studies",
  caseStudiesRegion: (count, n) => `Ⓧ Case studies, ${n} ${count === 1 ? "project" : "projects"}`,
  clearSkill: "Ⓧ Clear the {skill} filter",
  previous: "Ⓧ Previous case studies",
  next: "Ⓧ Next case studies",
  viewAll: "Ⓧ View all {count}",
  showFewer: "Ⓧ Show fewer",
  noStudies: "Ⓧ No case studies tagged {skill} yet.",
  visitSite: "Ⓧ Visit site",
  askAboutThis: "Ⓧ Ask about this",
  askDraft: "Ⓧ About “{title}”: ",
  hireTitle: "Ⓧ Hire {name}",
  hireHint: "Ⓧ Share the basics and {name} will reply with availability and a quote.",
  requestSent: "Ⓧ Request sent to {name}",
  requestSentHint: (name, replies) => `Ⓧ ${replies ? `${name} ${replies.charAt(0).toLowerCase()}${replies.slice(1)}. ` : ""}The reply lands in your inbox.`,
  done: "Ⓧ Done",
  cancel: "Ⓧ Cancel",
  sendRequest: "Ⓧ Send request",
  projectType: "Ⓧ Project type",
  budget: "Ⓧ Budget",
  start: "Ⓧ Start",
  projectDetails: "Ⓧ Project details",
  detailsPlaceholder: "Ⓧ What are you building, and where could {name} help?",
  detailsHint: "Ⓧ A sentence or two is plenty.",
  detailsError: "Ⓧ Add a sentence or two so {name} can quote.",
  requestFailed: "Ⓧ The request didn’t go through. Try again.",
  messageHint: "Ⓧ Send {name} a message.",
  conversation: "Ⓧ Conversation with {name}",
  you: "Ⓧ You",
  messageMeta: "Ⓧ {name} · {at}",
  emptyThread: "Ⓧ Say hello, or ask {name} about a project. Messages stay in your inbox.",
  messageTo: "Ⓧ Message {name}",
  messagePlaceholder: "Ⓧ Message {name}…",
  send: "Ⓧ Send",
  messageSent: "Ⓧ Message sent",
  close: "Ⓧ Close",
};

/* Designer profile ------------------------------------------------------------------------------- */

const STUDIES: DesignerProfileCaseStudy[] = [
  { id: "s1", client: "Larkspur Health", title: "Booking in three taps", summary: "A new booking flow.", year: 2026, role: "Lead designer", skills: ["Product design", "UX research"], href: "https://larkspur.example" },
  { id: "s2", client: "Orbit Freight", title: "A dispatcher’s board", summary: "One screen for every truck.", skills: ["Product design"] },
  { id: "s3", client: "Mesa Grocers", title: "A site the team can edit", summary: "Webflow and a component library.", skills: ["Webflow"] },
];

const profile = (props: Partial<DesignerProfileProps> = {}) => (
  <DesignerProfile
    person={{ name: "Nadia Brandt", tagline: "Product designer", verified: true, online: true, replies: "Usually replies within a day", location: "Lisbon", website: "https://nadia.example", email: "nadia@nadia.example", href: "#people/nadia" }}
    experience="Ten years on product teams."
    about={["I design calm software."]}
    more={["I take two clients at a time."]}
    featured={[{ label: "Interface Almanac", href: "https://almanac.example" }]}
    skills={["Product design", "UX research", "Webflow", "Branding"]}
    caseStudies={STUDIES}
    availableLists={["Shortlist", "Brand designers"]}
    onHireRequest={() => {}}
    onMessageSend={() => {}}
    {...props}
  />
);

/** The profile's own live region (a Checkbox in it has one too). */
const said = (root: HTMLElement) => root.querySelector("section > p[aria-live=polite]")?.textContent?.replace(/\u00a0/g, "") ?? "";
const cards = () => screen.queryAllByRole("button", { name: /^(Larkspur Health|Orbit Freight|Mesa Grocers):/ });
const checked = (el: Element) => el.getAttribute("aria-checked") === "true" || (el as HTMLInputElement).checked === true;

describe("Designer profile", () => {
  it("follows and unfollows, uncontrolled and controlled", async () => {
    const onFollowingChange = vi.fn();
    const { container, unmount } = mount(profile({ onFollowingChange }));
    const follow = screen.getByRole("button", { name: "Follow" });
    expect(follow.getAttribute("aria-pressed")).toBe("false");
    await press(follow);
    expect(onFollowingChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Following" }).getAttribute("aria-pressed")).toBe("true");
    expect(said(container)).toBe("You’re following Nadia");
    unmount();

    const onChange = vi.fn();
    mount(profile({ following: false, onFollowingChange: onChange }));
    await press(screen.getByRole("button", { name: "Follow" }));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Follow" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("filters the case studies by skill, and clears the filter", async () => {
    const onSkillChange = vi.fn();
    mount(profile({ onSkillChange }));
    const chips = screen.getByRole("radiogroup", { name: "Filter case studies by skill" });
    expect(within(chips).getByRole("radio", { name: "All 3" }).getAttribute("aria-checked")).toBe("true");
    expect(cards()).toHaveLength(3);
    await press(within(chips).getByRole("radio", { name: "Product design 2" }));
    expect(onSkillChange).toHaveBeenLastCalledWith("Product design");
    expect(cards()).toHaveLength(2);
    expect(screen.getByRole("region", { name: "Case studies, 2 projects" })).toBeTruthy();
    await press(screen.getByRole("button", { name: "Clear the Product design filter" }));
    expect(onSkillChange).toHaveBeenLastCalledWith(null);
    expect(cards()).toHaveLength(3);
    await press(within(chips).getByRole("radio", { name: "Branding 0" }));
    expect(screen.getByText("No case studies tagged Branding yet.")).toBeTruthy();
  });

  it("takes a controlled skill", async () => {
    const onSkillChange = vi.fn();
    mount(profile({ skill: "Webflow", onSkillChange }));
    expect(cards().map((c) => c.getAttribute("aria-label"))).toEqual(["Mesa Grocers: A site the team can edit"]);
    await press(screen.getByRole("radio", { name: "All 3" }));
    expect(onSkillChange).toHaveBeenCalledWith(null);
    expect(cards()).toHaveLength(1);
  });

  it("checks the hire request, sends it and confirms", async () => {
    const onHireRequest = vi.fn(() => Promise.resolve());
    const { container } = mount(profile({ onHireRequest }));
    await press(screen.getByRole("button", { name: "Hire me" }));
    const dialog = screen.getByRole("dialog", { name: "Hire Nadia" });
    await press(within(dialog).getByRole("button", { name: "Send request" }));
    expect(onHireRequest).not.toHaveBeenCalled();
    const details = within(dialog).getByRole("textbox", { name: /Project details/ });
    expect(details.getAttribute("aria-invalid")).toBe("true");
    expect(within(dialog).getAllByText("Add a sentence or two so Nadia can quote.").length).toBeGreaterThan(0);
    expect(await violations(document.body)).toEqual([]);
    await type(details, "  A booking app for clinics.  ");
    await press(within(dialog).getByRole("button", { name: "Send request" }));
    expect(onHireRequest).toHaveBeenCalledWith({ project: "Product design", budget: "$5k – $15k", start: "Within a month", details: "A booking app for clinics." });
    expect(screen.getByRole("dialog", { name: "Request sent to Nadia" })).toBeTruthy();
    expect(said(container)).toBe("Request sent to Nadia");
    expect(await violations(document.body)).toEqual([]);
  });

  it("says so when the hire request fails", async () => {
    mount(profile({ onHireRequest: () => Promise.reject(new Error("offline")), hireOptions: { projects: ["Audit"] } }));
    await press(screen.getByRole("button", { name: "Hire me" }));
    const dialog = screen.getByRole("dialog", { name: "Hire Nadia" });
    await type(within(dialog).getByRole("textbox", { name: /Project details/ }), "An audit of our onboarding.");
    await press(within(dialog).getByRole("button", { name: "Send request" }));
    expect(within(dialog).getByRole("alert").textContent).toContain("didn’t go through");
  });

  it("sends a message with Enter, and keeps Shift+Enter for new lines", async () => {
    const onMessageSend = vi.fn();
    mount(profile({ onMessageSend, messages: [{ id: "m1", text: "Hi Nadia!", at: "9:12 AM" }, { id: "m2", text: "Hello!", at: "9:40 AM", from: "them" }] }));
    await press(screen.getByRole("button", { name: "Message" }));
    const dialog = screen.getByRole("dialog", { name: "Nadia Brandt" });
    const thread = within(dialog).getByRole("list", { name: "Conversation with Nadia" });
    expect(within(thread).getByText("Nadia · 9:40 AM")).toBeTruthy();
    const box = within(dialog).getByRole("textbox", { name: "Message Nadia" });
    expect((within(dialog).getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(true);
    await type(box, "Are you free in March?");
    await act(async () => {
      fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    });
    expect(onMessageSend).not.toHaveBeenCalled();
    await keyDown(box, "Enter");
    expect(onMessageSend).toHaveBeenCalledWith("Are you free in March?");
    expect((box as HTMLTextAreaElement).value).toBe("");
    expect(await violations(document.body)).toEqual([]);
  });

  it("saves to lists, including a new one", async () => {
    const onListsChange = vi.fn();
    mount(profile({ onListsChange }));
    await press(screen.getByRole("button", { name: "Add to list" }));
    const panel = screen.getByRole("dialog", { name: "Save Nadia to" });
    expect(await violations(document.body)).toEqual([]);
    await press(within(panel).getByRole("checkbox", { name: "Shortlist" }));
    expect(onListsChange).toHaveBeenLastCalledWith(["Shortlist"]);
    expect(screen.getByRole("button", { name: "In Shortlist" })).toBeTruthy();
    const name = within(panel).getByRole("textbox", { name: "New list name" });
    await type(name, " Mentors ");
    await act(async () => {
      fireEvent.submit(name.closest("form")!);
    });
    await settle();
    expect(onListsChange).toHaveBeenLastCalledWith(["Shortlist", "Mentors"]);
    expect(checked(within(panel).getByRole("checkbox", { name: "Mentors" }))).toBe(true);
    expect(screen.getByRole("button", { name: "In 2 lists" })).toBeTruthy();
  });

  it("copies the profile link, mutes and reports from the menu", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    const onMutedChange = vi.fn();
    const onReport = vi.fn();
    const { container } = mount(profile({ onMutedChange, onReport }));
    await press(screen.getByRole("button", { name: "More options" }));
    expect(await violations(document.body)).toEqual([]);
    await press(screen.getByRole("menuitem", { name: "Copy profile link" }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^http.*#people\/nadia$/));
    expect(said(container)).toBe("Profile link copied");
    await press(screen.getByRole("button", { name: "More options" }));
    await press(screen.getByRole("menuitemcheckbox", { name: "Mute updates" }));
    expect(onMutedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("menuitemcheckbox", { name: "Mute updates" }).getAttribute("aria-checked")).toBe("true");
    await press(screen.getByRole("menuitem", { name: "Report profile" }));
    expect(onReport).toHaveBeenCalled();
  });

  it("opens a case study, and asks about it in a message", async () => {
    mount(profile());
    await press(screen.getByRole("button", { name: "Larkspur Health: Booking in three taps" }));
    const dialog = screen.getByRole("dialog", { name: "Booking in three taps" });
    expect(within(dialog).getByText("Larkspur Health · 2026 · Lead designer")).toBeTruthy();
    expect(within(dialog).getByRole("link", { name: "Visit site, opens in a new tab" }).getAttribute("href")).toBe("https://larkspur.example");
    expect(await violations(document.body)).toEqual([]);
    await press(within(dialog).getByRole("button", { name: "Ask about this" }));
    const box = screen.getByRole("textbox", { name: "Message Nadia" }) as HTMLTextAreaElement;
    expect(box.value).toBe("About “Booking in three taps”: ");
  });

  it("expands the about card and shows every case study", async () => {
    mount(profile());
    const more = screen.getByRole("button", { name: "Read more" });
    expect(more.getAttribute("aria-expanded")).toBe("false");
    await press(more);
    expect(screen.getByRole("button", { name: "Read less" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("I take two clients at a time.")).toBeTruthy();
    const all = screen.getByRole("button", { name: "View all 3" });
    await press(all);
    expect(all.getAttribute("aria-expanded")).toBe("true");
    expect(screen.queryByRole("region", { name: /Case studies,/ })).toBeNull();
    expect(cards()).toHaveLength(3);
  });

  it("names its parts, sets its heading levels and passes axe", async () => {
    const { container } = mount(profile({ headingLevel: 3 }));
    expect(screen.getByRole("region", { name: "Nadia Brandt" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Nadia Brandt", level: 3 })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "About me", level: 4 })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Case studies", level: 4 })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Verified designer" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Online now" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "nadia.example, opens in a new tab" }).getAttribute("target")).toBe("_blank");
    expect(screen.getByRole("link", { name: "nadia@nadia.example" }).getAttribute("href")).toBe("mailto:nadia@nadia.example");
    expect(await violations(container)).toEqual([]);
  });

  it("writes every word from its labels, in its menus and dialogs too", async () => {
    const { container } = mount(profile({ labels: PROFILE_X }));
    expect(screen.getByRole("img", { name: "Ⓧ Verified designer" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Ⓧ Online now" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Ⓧ Experience" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Ⓧ About me" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Ⓧ Case studies" })).toBeTruthy();
    expect(container.textContent).toContain("Ⓧ My work has been featured on Interface Almanac.");
    expect(screen.getByRole("link", { name: /nadia\.exampleⓍ , opens in a new tab/ })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Ⓧ Case studies, 3 projects" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ⓧ Read more" })).toBeTruthy();

    await press(screen.getByRole("button", { name: "Ⓧ Follow" }));
    expect(said(container)).toBe("Ⓧ You’re following Nadia");
    expect(screen.getByRole("button", { name: "Ⓧ Following" })).toBeTruthy();

    const chips = screen.getByRole("radiogroup", { name: "Ⓧ Filter case studies by skill" });
    expect(within(chips).getByRole("radio", { name: /^Ⓧ All/ })).toBeTruthy();
    await press(within(chips).getByRole("radio", { name: "Branding 0" }));
    expect(screen.getByText("Ⓧ No case studies tagged Branding yet.")).toBeTruthy();
    await press(screen.getByRole("button", { name: "Ⓧ Clear the Branding filter" }));

    await press(screen.getByRole("button", { name: "Ⓧ More options" }));
    await press(screen.getByRole("menuitem", { name: "Ⓧ Report profile" }));
    expect(said(container)).toBe("Ⓧ Thanks. We’ll review this profile.");

    await press(screen.getByRole("button", { name: "Ⓧ Add to list" }));
    const lists = screen.getByRole("dialog", { name: "Ⓧ Save Nadia to" });
    expect(within(lists).getByRole("textbox", { name: "Ⓧ New list name" }).getAttribute("placeholder")).toBe("Ⓧ New list, then Enter");
    await keyDown(document.activeElement!, "Escape");

    await press(screen.getByRole("button", { name: "Ⓧ Hire me" }));
    const hire = screen.getByRole("dialog", { name: "Ⓧ Hire Nadia" });
    expect(within(hire).getByText("Ⓧ Share the basics and Nadia will reply with availability and a quote.")).toBeTruthy();
    await press(within(hire).getByRole("button", { name: "Ⓧ Send request" }));
    expect(within(hire).getAllByText("Ⓧ Add a sentence or two so Nadia can quote.").length).toBeGreaterThan(0);
    await press(within(hire).getByRole("button", { name: "Ⓧ Close" }));

    await press(screen.getByRole("button", { name: "Ⓧ Message" }));
    const chat = screen.getByRole("dialog", { name: "Nadia Brandt" });
    expect(within(chat).getByRole("list", { name: "Ⓧ Conversation with Nadia" })).toBeTruthy();
    expect(within(chat).getByText("Ⓧ Say hello, or ask Nadia about a project. Messages stay in your inbox.")).toBeTruthy();
    expect(within(chat).getByRole("textbox", { name: "Ⓧ Message Nadia" }).getAttribute("placeholder")).toBe("Ⓧ Message Nadia…");
    expect(within(chat).getByRole("button", { name: "Ⓧ Send" })).toBeTruthy();
  });

  it("leaves out Hire me and Message without their callbacks", () => {
    mount(profile({ onHireRequest: undefined, onMessageSend: undefined }));
    expect(screen.queryByRole("button", { name: "Hire me" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Message" })).toBeNull();
    expect(screen.getByRole("button", { name: "Add to list" })).toBeTruthy();
  });
});
