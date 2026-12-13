// The CRM pages ported from Panelo UI: Company record, Contact record and Designer profile. Each one's behaviour
// (filters, folds, panels that move, forms, menus, toggles), controlled and uncontrolled, with axe on opened states.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CompanyRecord,
  ContactRecord,
  type CompanyRecordGroup,
  type ContactRecordContact,
  type ContactRecordTask,
} from "@kiln/ui/porcelain/blocks";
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
});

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
});
