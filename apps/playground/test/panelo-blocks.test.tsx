// The blocks ported from Panelo UI: Sign in, Sign up, Appearance settings, Workspace sidebar and Planner calendar.
// Each one's behaviour (validation, steps, dirty state, search, keyboard), with axe on the states the demos never reach.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AppearanceSettings,
  PlannerCalendar,
  SignIn,
  WorkspaceSignUp,
  WorkspaceSidebar,
  type AppearanceSettingsLabels,
  type AppearanceSettingsValue,
  type PlannerCalendarLabels,
  type PlannerEvent,
  type SignInLabels,
  type WorkspaceSidebarLabels,
  type WorkspaceSignUpLabels,
} from "@kilnui/react/porcelain/blocks";
import { violations } from "./axe";

function mount(ui: ReactNode) {
  return render(
    <MotionConfig reducedMotion="always">
      <main>{ui}</main>
    </MotionConfig>,
  );
}

/** Fields repeat their message in a live region, so a message is found twice. */
const shows = (text: string) => screen.queryAllByText(text).length > 0;

/** Lets promises, effects and reduced-motion exits settle. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));

function deferred() {
  let resolve!: () => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

afterEach(() => {
  vi.restoreAllMocks();
});

/* Sign in ---------------------------------------------------------------------------------------- */

describe("Sign in", () => {
  it("shows what to fix after the first submit, focuses the first field to fix, and never submits", async () => {
    const onSubmit = vi.fn();
    const { container } = mount(<SignIn headingLevel={2} onSubmit={onSubmit} />);
    const email = screen.getByLabelText("Email");
    // Nothing shows before a submit.
    expect(screen.queryByText("Enter your email address.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(shows("Enter your email address.")).toBe(true);
    expect(shows("Enter your password.")).toBe(true);
    expect(email.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(email);
    fireEvent.change(email, { target: { value: "mira@example" } });
    expect(shows("Enter a valid email address, like name@example.com.")).toBe(true);
    fireEvent.change(email, { target: { value: "mira@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(document.activeElement).toBe(screen.getByLabelText("Password"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);
  });

  it("is pending while the submit promise runs, and shows its rejection as the form error", async () => {
    const request = deferred();
    const onSubmit = vi.fn(() => request.promise);
    const { container } = mount(<SignIn layout="split" headingLevel={2} defaultEmail="mira@example.com" providers={[{ id: "sso", name: "SSO" }]} onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "orchard-42" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Remember me" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(onSubmit).toHaveBeenCalledWith({ email: "mira@example.com", password: "orchard-42", remember: true });
    expect(shows("Signing in…")).toBe(true);
    expect(screen.getByRole("button", { name: /Sign in/ }).getAttribute("aria-busy")).toBe("true");
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      request.reject(new Error("That email and password don't match."));
      await request.promise.catch(() => {});
    });
    await settle();
    expect(screen.getByRole("alert").textContent).toContain("That email and password don't match.");
    expect(shows("Signing in…")).toBe(false);
    expect(await violations(container)).toEqual([]);
  });

  it("names provider buttons and hands the picked one back", async () => {
    const onProviderSelect = vi.fn();
    mount(<SignIn providers={[{ id: "sso", name: "SSO" }, { id: "passkey", name: "Passkey" }]} onProviderSelect={onProviderSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Continue with Passkey" }));
    expect(onProviderSelect).toHaveBeenCalledWith({ id: "passkey", name: "Passkey" });
  });
});

/* Sign up ---------------------------------------------------------------------------------------- */

describe("Workspace sign up", () => {
  it("moves through the steps, keeps what was typed when going back, and finishes", async () => {
    const onStepSubmit = vi.fn();
    const onComplete = vi.fn();
    const onStepChange = vi.fn();
    const { container } = mount(
      <WorkspaceSignUp
        headingLevel={2}
        domain="fieldnote.app"
        plans={[
          { value: "free", label: "Free", price: "$0" },
          { value: "team", label: "Team", price: "$12 / seat" },
        ]}
        defaultValues={{ plan: "team" }}
        onStepSubmit={onStepSubmit}
        onStepChange={onStepChange}
        onComplete={onComplete}
      />,
    );
    expect(screen.getByRole("heading", { name: "Your account" })).toBeTruthy();

    // A step that isn't valid stays, with its messages.
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(shows("Enter your name.")).toBe(true);
    expect(shows("Enter your work email.")).toBe(true);
    expect(onStepSubmit).not.toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);

    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Mira Chen" } });
    fireEvent.change(screen.getByLabelText("Work email"), { target: { value: "mira@northwind.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "orchard-42" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await settle();
    expect(onStepSubmit).toHaveBeenLastCalledWith("account", expect.objectContaining({ account: { name: "Mira Chen", email: "mira@northwind.com", password: "orchard-42" } }));
    expect(onStepChange).toHaveBeenLastCalledWith("workspace");
    const workspaceHeading = screen.getByRole("heading", { name: "Your workspace" });
    expect(document.activeElement).toBe(workspaceHeading);

    // The URL follows the name until someone edits it.
    fireEvent.change(screen.getByLabelText("Workspace name"), { target: { value: "Northwind Trading" } });
    expect((screen.getByLabelText("Workspace URL") as HTMLInputElement).value).toBe("northwind-trading");
    fireEvent.click(screen.getByRole("radio", { name: "2–10" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await settle();
    expect(screen.getByRole("heading", { name: "Your team" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: /Team/ }).getAttribute("aria-checked")).toBe("true");
    expect(await violations(container)).toEqual([]);

    // Back keeps the workspace as typed.
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    await settle();
    expect((screen.getByLabelText("Workspace name") as HTMLInputElement).value).toBe("Northwind Trading");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    await settle();
    expect(onComplete).toHaveBeenCalledWith({
      account: { name: "Mira Chen", email: "mira@northwind.com", password: "orchard-42" },
      workspace: { name: "Northwind Trading", slug: "northwind-trading", size: "2–10" },
      plan: "team",
      invites: [],
    });
    expect(screen.getByRole("heading", { name: "You're all set, Mira" })).toBeTruthy();
    expect(container.querySelector("dl")?.textContent).toContain("Northwind Trading · northwind-trading.fieldnote.app");
    expect(await violations(container)).toEqual([]);
  });

  it("follows a controlled step and asks for changes through onStepChange", async () => {
    const onStepChange = vi.fn();
    mount(<WorkspaceSignUp step="workspace" onStepChange={onStepChange} />);
    expect(screen.getByRole("heading", { name: "Your workspace" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    await settle();
    expect(onStepChange).toHaveBeenCalledWith("account");
    expect(screen.getByRole("heading", { name: "Your workspace" })).toBeTruthy();
  });

  it("keeps the step and shows the message when onStepSubmit rejects", async () => {
    mount(<WorkspaceSignUp defaultValues={{ account: { name: "Mira Chen", email: "mira@northwind.com", password: "orchard-42" } }} onStepSubmit={() => Promise.reject(new Error("That email already has an account."))} />);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await settle();
    expect(screen.getByRole("alert").textContent).toContain("That email already has an account.");
    expect(screen.getByRole("heading", { name: "Your account" })).toBeTruthy();
  });
});

/* Appearance settings ----------------------------------------------------------------------------- */

const SETTINGS: AppearanceSettingsValue = { logo: null, brandColor: "#2C68F6", theme: "system", density: "comfortable", toggles: { avatars: true } };
const SWATCHES = [
  { value: "#2C68F6", label: "Blue" },
  { value: "#D6406A", label: "Rose" },
  { value: "#24965E", label: "Green" },
];

describe("Appearance settings", () => {
  it("tracks unsaved changes, and Reset drops them", async () => {
    const onReset = vi.fn();
    const { container } = mount(
      <AppearanceSettings defaultValue={SETTINGS} swatches={SWATCHES} toggles={[{ id: "avatars", label: "Show teammates' avatars" }]} onReset={onReset} />,
    );
    const save = screen.getByRole("button", { name: "Save changes" }) as HTMLButtonElement;
    const reset = screen.getByRole("button", { name: "Reset" }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    expect(reset.disabled).toBe(true);

    fireEvent.click(screen.getByRole("radio", { name: "Rose" }));
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    fireEvent.click(screen.getByRole("switch", { name: /avatars/ }));
    expect(screen.getByRole("radio", { name: "Rose" }).getAttribute("aria-checked")).toBe("true");
    expect((screen.getByLabelText("Custom colour") as HTMLInputElement).value).toBe("D6406A");
    expect(shows("You have unsaved changes")).toBe(true);
    expect(save.disabled).toBe(false);
    expect(await violations(container)).toEqual([]);

    fireEvent.click(reset);
    expect(onReset).toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "Blue" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "System" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("switch", { name: /avatars/ }).getAttribute("aria-checked")).toBe("true");
    expect(shows("You have unsaved changes")).toBe(false);
    expect(reset.disabled).toBe(true);
  });

  it("saves through a promise, then the saved settings are the new baseline", async () => {
    const request = deferred();
    const onSave = vi.fn(() => request.promise);
    mount(<AppearanceSettings defaultValue={SETTINGS} swatches={SWATCHES} onSave={onSave} />);
    fireEvent.click(screen.getByRole("radio", { name: "Compact" }));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(onSave).toHaveBeenCalledWith({ ...SETTINGS, density: "compact" });
    expect(screen.getByRole("button", { name: /Save changes/ }).getAttribute("aria-busy")).toBe("true");
    await act(async () => {
      request.resolve();
      await request.promise;
    });
    expect(shows("Changes saved")).toBe(true);
    expect((screen.getByRole("button", { name: "Reset" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows a failed save and keeps the changes", async () => {
    mount(<AppearanceSettings defaultValue={SETTINGS} swatches={SWATCHES} onSave={() => Promise.reject(new Error("The server didn't answer. Try again."))} />);
    fireEvent.click(screen.getByRole("radio", { name: "Green" }));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await settle();
    expect(shows("The server didn't answer. Try again.")).toBe(true);
    expect((screen.getByRole("button", { name: "Reset" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("takes a custom hex colour and explains a bad one", async () => {
    const onValueChange = vi.fn();
    mount(<AppearanceSettings defaultValue={SETTINGS} swatches={SWATCHES} onValueChange={onValueChange} />);
    const hex = screen.getByLabelText("Custom colour");
    fireEvent.change(hex, { target: { value: "zz12" } });
    fireEvent.blur(hex);
    expect(shows("Use six hex digits, like 2C68F6.")).toBe(true);
    fireEvent.change(hex, { target: { value: "24965e" } });
    expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ brandColor: "#24965E" }));
    expect(screen.getByRole("radio", { name: "Green" }).getAttribute("aria-checked")).toBe("true");
  });

  it("moves between swatches with the arrow keys, as one radio group", async () => {
    mount(<AppearanceSettings defaultValue={SETTINGS} swatches={SWATCHES} />);
    const blue = screen.getByRole("radio", { name: "Blue" });
    expect(blue.tabIndex).toBe(0);
    expect(screen.getByRole("radio", { name: "Rose" }).tabIndex).toBe(-1);
    act(() => blue.focus());
    fireEvent.keyDown(blue, { key: "ArrowRight" });
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Rose" }));
    expect(screen.getByRole("radio", { name: "Rose" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(screen.getByRole("radio", { name: "Green" }).getAttribute("aria-checked")).toBe("true");
  });
});

/* Workspace sidebar ------------------------------------------------------------------------------- */

const WORKSPACES = [
  { id: "northwind", name: "Northwind Studio", detail: "Team plan" },
  { id: "harbor", name: "Harbor & Pine", detail: "Business plan" },
];
const SECTIONS = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", href: "#home" },
      { id: "inbox", label: "Inbox", href: "#inbox", badge: 4 },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      {
        id: "website",
        label: "Website refresh",
        children: [
          { id: "roadmap", label: "Roadmap", href: "#roadmap" },
          { id: "backlog", label: "Backlog", href: "#backlog", badge: 12 },
        ],
      },
      { id: "billing", label: "Billing v2", href: "#billing" },
    ],
  },
];

describe("Workspace sidebar", () => {
  it("filters every item, groups included, and says when nothing matches", async () => {
    const { container } = mount(<WorkspaceSidebar workspaces={WORKSPACES} sections={SECTIONS} defaultActiveId="home" />);
    const search = screen.getByRole("searchbox", { name: "Search the sidebar" });
    fireEvent.change(search, { target: { value: "road" } });
    expect(screen.getByRole("link", { name: /Roadmap/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Inbox/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Backlog/ })).toBeNull();
    expect(screen.getByRole("button", { name: /Website refresh/ }).getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector("mark")?.textContent).toBe("Road");
    expect(await violations(container)).toEqual([]);

    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("Nothing matches “zzz”")).toBeTruthy();
    // Escape clears the query first.
    fireEvent.keyDown(search, { key: "Escape" });
    expect((search as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("link", { name: /Inbox/ })).toBeTruthy();
  });

  it("focuses the search on / from anywhere but a text field", async () => {
    mount(
      <>
        <input aria-label="Notes" />
        <WorkspaceSidebar workspaces={WORKSPACES} sections={SECTIONS} />
      </>,
    );
    const search = screen.getByRole("searchbox", { name: "Search the sidebar" });
    expect(search.getAttribute("aria-keyshortcuts")).toBe("/");
    // Typing a slash in another field is just typing.
    const notes = screen.getByRole("textbox", { name: "Notes" });
    act(() => notes.focus());
    fireEvent.keyDown(notes, { key: "/" });
    expect(document.activeElement).toBe(notes);
    act(() => notes.blur());
    fireEvent.keyDown(document.body, { key: "/" });
    expect(document.activeElement).toBe(search);
  });

  it("folds groups, marks the current page and moves between rows with the arrow keys", async () => {
    const onNavigate = vi.fn((_item: unknown, event: { preventDefault: () => void }) => event.preventDefault());
    mount(<WorkspaceSidebar workspaces={WORKSPACES} sections={SECTIONS} defaultActiveId="home" onNavigate={onNavigate} />);
    const group = screen.getByRole("button", { name: /Website refresh/ });
    expect(group.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(group);
    await settle();
    expect(group.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("link", { name: /Roadmap/ })).toBeNull();
    // Right opens a shut group, as in a tree.
    fireEvent.keyDown(group, { key: "ArrowRight" });
    expect(group.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(screen.getByRole("link", { name: /Roadmap/ }));
    expect(onNavigate).toHaveBeenCalledWith(expect.objectContaining({ id: "roadmap" }), expect.anything());
    expect(screen.getByRole("link", { name: /Roadmap/ }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /Home/ }).getAttribute("aria-current")).toBeNull();

    const home = screen.getByRole("link", { name: /Home/ });
    act(() => home.focus());
    fireEvent.keyDown(home, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: /Inbox/ }));
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: /Billing v2/ }));
  });

  it("collapses to an icon rail, and the rail's search unfolds it and focuses the field", async () => {
    const onCollapsedChange = vi.fn();
    const { container } = mount(<WorkspaceSidebar workspaces={WORKSPACES} sections={SECTIONS} defaultActiveId="roadmap" onCollapsedChange={onCollapsedChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    const expand = screen.getByRole("button", { name: "Expand sidebar" });
    expect(expand.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("link", { name: "Inbox, 4" })).toBeTruthy();
    // The group holding the current page shows it.
    expect(screen.getByRole("button", { name: "Website refresh, open group" }).getAttribute("aria-current")).toBe("true");
    expect(await violations(container)).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "Search the sidebar" }));
  });

  it("switches workspaces from a menu", async () => {
    const onWorkspaceChange = vi.fn();
    const { container } = mount(<WorkspaceSidebar workspaces={WORKSPACES} sections={SECTIONS} onWorkspaceChange={onWorkspaceChange} onWorkspaceCreate={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /Northwind Studio/ }));
    await settle();
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitemradio", { name: /Northwind Studio/ }).getAttribute("aria-checked")).toBe("true");
    expect(within(menu).getByRole("menuitem", { name: /Create workspace/ })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.click(within(menu).getByRole("menuitemradio", { name: /Harbor & Pine/ }));
    await settle();
    expect(onWorkspaceChange).toHaveBeenCalledWith("harbor");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: /Harbor & Pine/ })).toBeTruthy();
  });
});

/* Planner calendar --------------------------------------------------------------------------------- */

// Thursday 10 December 2026, 10:00. The week runs Monday 7 to Sunday 13.
const NOW = new Date(2026, 11, 10, 10, 0);
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m);
const EVENTS: PlannerEvent[] = [
  { id: "standup", title: "Stand-up", start: at(10, 9, 30), end: at(10, 9, 45), color: "accent" },
  {
    id: "review",
    title: "Design review",
    start: at(10, 11),
    end: at(10, 12),
    color: "plum",
    location: "Studio, room 2",
    meetingUrl: "https://meet.example.com/review",
    people: [
      { id: "lena", name: "Lena Park" },
      { id: "mira", name: "Mira Chen" },
    ],
    replies: { mira: "maybe" },
  },
  { id: "retro", title: "Retro", start: at(11, 9), end: at(11, 9, 30), color: "green" },
  { id: "lunch", title: "Lunch", start: at(11, 12, 30), end: at(11, 13, 30), color: "amber" },
  { id: "interview", title: "Interview", start: at(9, 10), end: at(9, 11), color: "red" },
];

describe("Planner calendar", () => {
  it("moves between days and events with the arrow keys, with one Tab stop", async () => {
    const { container } = mount(<PlannerCalendar headingLevel={2} events={EVENTS} now={NOW} defaultDate={NOW} />);
    expect(screen.getByRole("heading", { name: "December 2026" })).toBeTruthy();
    const week = screen.getByRole("group", { name: "Week 50, December 7 to December 13, 2026" });
    const thursday = within(week).getByRole("button", { name: /^Thursday, December 10, today, 2 events/ });
    // One stop in the Tab order: the focused day.
    expect(within(week).getAllByRole("button").filter((b) => b.tabIndex === 0)).toEqual([thursday]);
    expect(await violations(container)).toEqual([]);

    const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
    const focused = () => document.activeElement?.getAttribute("aria-label") ?? "";
    act(() => thursday.focus());
    press("ArrowDown");
    expect(focused()).toMatch(/^Stand-up/);
    press("ArrowDown");
    expect(focused()).toMatch(/^Design review/);
    // Sideways lands on the event nearest in time: 11:00 → Friday's 12:30 lunch, not its 9:00 retro.
    press("ArrowRight");
    expect(focused()).toMatch(/^Lunch/);
    press("ArrowLeft");
    expect(focused()).toMatch(/^Design review/);
    press("ArrowUp");
    press("ArrowUp");
    expect(focused()).toMatch(/^Thursday, December 10/);
    press("ArrowLeft");
    expect(focused()).toMatch(/^Wednesday, December 9/);
    press("Home");
    expect(focused()).toMatch(/^Monday, December 7/);
    // Past the edge it pages to the week before.
    await act(async () => {
      press("ArrowLeft");
    });
    expect(focused()).toMatch(/^Sunday, December 6/);
    expect(screen.getByRole("heading", { name: "Nov – Dec 2026" })).toBeTruthy();
  });

  it("opens an event card, which Escape closes, giving focus back", async () => {
    const onEventOpen = vi.fn();
    const onRsvp = vi.fn();
    const { container } = mount(<PlannerCalendar headingLevel={2} events={EVENTS} now={NOW} defaultDate={NOW} onEventOpen={onEventOpen} onRsvp={onRsvp} onEventDelete={() => {}} />);
    const event = screen.getByRole("button", { name: /^Design review, 11:00 AM – 12:00 PM, Studio, room 2/ });
    act(() => event.focus());
    fireEvent.click(event);
    await settle();
    const card = screen.getByRole("dialog", { name: "Design review" });
    expect(onEventOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "review" }));
    expect(event.getAttribute("aria-expanded")).toBe("true");
    expect(within(card).getByText("2 guests")).toBeTruthy();
    expect(within(card).getByText("1 going, 1 maybe")).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Join meeting" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    fireEvent.click(within(card).getByRole("radio", { name: "Yes" }));
    expect(onRsvp).toHaveBeenCalledWith(expect.objectContaining({ id: "review" }), "yes");

    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(event);
  });

  it("switches views, and the month is a date grid driven by the arrow and page keys", async () => {
    const onViewChange = vi.fn();
    const { container } = mount(<PlannerCalendar headingLevel={2} events={EVENTS} now={NOW} defaultDate={NOW} onViewChange={onViewChange} />);
    fireEvent.click(screen.getByRole("tab", { name: "Month" }));
    expect(onViewChange).toHaveBeenLastCalledWith("month");
    const grid = screen.getByRole("grid", { name: "December 2026" });
    const today = within(grid).getByRole("gridcell", { selected: true });
    expect(today.textContent).toContain("Thursday, December 10, today, 2 events");
    expect(await violations(container)).toEqual([]);

    act(() => today.focus());
    fireEvent.keyDown(today, { key: "ArrowRight" });
    expect(document.activeElement?.textContent).toContain("Friday, December 11");
    fireEvent.keyDown(document.activeElement!, { key: "PageDown" });
    expect(screen.getByRole("grid", { name: "January 2027" })).toBeTruthy();
    expect(document.activeElement?.textContent).toContain("Monday, January 11");
    fireEvent.keyDown(document.activeElement!, { key: "Enter" });
    expect(onViewChange).toHaveBeenLastCalledWith("day");
    expect(screen.getByRole("heading", { name: "Monday, January 11, 2027" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Next day" })).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Week" }));
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByRole("heading", { name: "December 2026" })).toBeTruthy();
  });

  it("follows a controlled view and date", async () => {
    const onViewChange = vi.fn();
    const onDateChange = vi.fn();
    mount(<PlannerCalendar events={EVENTS} now={NOW} view="month" date={NOW} onViewChange={onViewChange} onDateChange={onDateChange} />);
    fireEvent.click(screen.getByRole("tab", { name: "Week" }));
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(onViewChange).toHaveBeenCalledWith("week");
    expect(onDateChange).toHaveBeenCalledWith(new Date(2027, 0, 1));
    expect(screen.getByRole("grid", { name: "December 2026" })).toBeTruthy();
  });

  it("shows the next-up event and lets it be dismissed", async () => {
    mount(<PlannerCalendar events={EVENTS} now={at(10, 10, 30)} defaultDate={NOW} />);
    const next = screen.getByRole("region", { name: "Next up" });
    expect(within(next).getByText("Design review")).toBeTruthy();
    expect(within(next).getByText("Starts in 30 minutes")).toBeTruthy();
    expect(within(next).getByRole("button", { name: "Join Design review" })).toBeTruthy();
    fireEvent.click(within(next).getByRole("button", { name: "Dismiss" }));
    await settle();
    expect(screen.queryByRole("region", { name: "Next up" })).toBeNull();
  });

  it("lists the days in a narrow container, with the to-dos in a drawer", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 420, height: 700, top: 0, left: 0, right: 420, bottom: 700, x: 0, y: 0, toJSON: () => ({}) });
    const onTodoToggle = vi.fn();
    const onTodoCreate = vi.fn();
    const { container } = mount(
      <PlannerCalendar
        headingLevel={2}
        events={EVENTS}
        now={NOW}
        defaultDate={NOW}
        todos={[
          { id: "t1", label: "Send the Q1 deck", done: false, group: "today" },
          { id: "t2", label: "Book the room", done: true, group: "today" },
        ]}
        todoGroups={[{ id: "today", label: "Today" }]}
        onTodoToggle={onTodoToggle}
        onTodoCreate={onTodoCreate}
      />,
    );
    await settle();
    // The time grid gives way to a list of days.
    expect(screen.queryByRole("group", { name: /^Week 50/ })).toBeNull();
    expect(screen.getByRole("heading", { name: "Thu, Dec 10 · Today" })).toBeTruthy();
    expect(screen.getAllByText("Nothing planned").length).toBeGreaterThan(0);
    expect(screen.queryByRole("complementary", { name: /To-dos/ })).toBeNull();
    expect(await violations(container)).toEqual([]);

    const opener = screen.getByRole("button", { name: "To-dos" });
    act(() => opener.focus());
    fireEvent.click(opener);
    await settle();
    const drawer = screen.getByRole("complementary", { name: /To-dos/ });
    expect(document.activeElement).toBe(within(drawer).getByRole("button", { name: "Close to-dos" }));
    fireEvent.click(within(drawer).getByRole("checkbox", { name: "Send the Q1 deck" }));
    expect(onTodoToggle).toHaveBeenCalledWith("t1", true);
    fireEvent.click(within(drawer).getByRole("button", { name: "Add to-do" }));
    const field = within(drawer).getByRole("textbox", { name: "New to-do in Today" });
    fireEvent.change(field, { target: { value: "Write the release notes" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onTodoCreate).toHaveBeenCalledWith("today", "Write the release notes");
    expect(await violations(container)).toEqual([]);

    fireEvent.keyDown(within(drawer).getByRole("button", { name: "Close to-dos" }), { key: "Escape" });
    await settle();
    expect(screen.queryByRole("complementary", { name: /To-dos/ })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "To-dos" }));
  });

  it("takes every word it writes from labels, and writes dates and times in its locale", async () => {
    const events: PlannerEvent[] = [...EVENTS, { id: "sync", title: "Sync", start: at(10, 15), end: at(10, 15, 30) }, { id: "call", title: "Call", start: at(10, 16), end: at(10, 16, 30) }];
    const todos = [
      { id: "t1", label: "Send the Q1 deck", done: false },
      { id: "t2", label: "Book the room", done: true, group: "done" },
    ];
    const groups = [
      { id: "done", label: "Today" },
      { id: "later", label: "Later" },
    ];
    const { container } = mount(
      <PlannerCalendar
        headingLevel={2}
        locale="de-DE"
        labels={PLANNER_LABELS}
        events={events}
        now={at(10, 10, 30)}
        defaultDate={NOW}
        todos={todos}
        todoGroups={groups}
        onTodoCreate={() => {}}
        onEventEdit={() => {}}
        onEventDelete={() => {}}
        onRsvp={() => {}}
      />,
    );
    expect(screen.getByRole("heading", { name: "Dezember 2026" })).toBeTruthy();
    expect(screen.getByText("«weekNumber 50»")).toBeTruthy();
    expect(screen.getByRole("tablist", { name: "«view»" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "«previousWeek»" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "«nextWeek»" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "«today»" })).toBeTruthy();
    // The week: a 24-hour clock, as German writes it.
    const week = screen.getByRole("group", { name: "«weekSpoken 50 7. Dezember 13. Dezember 2026»" });
    expect(within(week).getByText("«gridHint»")).toBeTruthy();
    expect(within(week).getByRole("button", { name: "«dayHeading Donnerstag, 10. Dezember 4 true»" })).toBeTruthy();
    const thursday = within(week).getByRole("list", { name: "«dayEvents Donnerstag, 10. Dezember»" });
    expect(within(thursday).getByRole("button", { name: "«eventNameAt Design review «timeRange 11:00 12:00» Studio, room 2»" })).toBeTruthy();
    expect(within(thursday).getByRole("button", { name: "«eventName Stand-up «timeRange 09:30 09:45»»" })).toBeTruthy();
    expect(screen.getByText("10:30")).toBeTruthy();
    expect(screen.getAllByText("12:00").length).toBeGreaterThan(0);
    // Next up.
    const next = screen.getByRole("region", { name: "«nextUp»" });
    expect(within(next).getByText("«startsIn 30»")).toBeTruthy();
    expect(within(next).getByRole("button", { name: "«joinName Design review»" }).textContent).toBe("«join»");
    expect(within(next).getByRole("button", { name: "«dismiss»" })).toBeTruthy();
    // The to-dos.
    const sidebar = screen.getByRole("complementary", { name: "«todos» «left 1»" });
    expect(within(sidebar).getByRole("button", { name: /«otherTodos»/ })).toBeTruthy();
    expect(within(sidebar).getByText("«nothingYet»")).toBeTruthy();
    fireEvent.click(within(sidebar).getByRole("button", { name: "«hideCompleted»" }));
    expect(within(sidebar).getAllByText("«allDone»")).toHaveLength(2);
    fireEvent.click(within(sidebar).getAllByRole("button", { name: "«addTodo»" })[0]);
    expect(within(sidebar).getByRole("textbox", { name: "«newTodoIn Today»" }).getAttribute("placeholder")).toBe("«newTodo»");
    expect(await violations(container)).toEqual([]);

    // The event card.
    fireEvent.click(within(thursday).getByRole("button", { name: /^«eventNameAt Design review/ }));
    await settle();
    const card = screen.getByRole("dialog", { name: "Design review" });
    expect(within(card).getByText("Donnerstag, 10. Dezember")).toBeTruthy();
    expect(within(card).getByText(/«timeRange 11:00 12:00».*«duration 1 0»/)).toBeTruthy();
    expect(within(card).getByText("«detail «location»»")).toBeTruthy();
    expect(within(card).getByText("«detail «guests»»")).toBeTruthy();
    expect(within(card).getByText("«guestCount 2»")).toBeTruthy();
    expect(within(card).getByText("«guestReplies 1 1 0 0»")).toBeTruthy();
    expect(within(card).getByText("«organiser»")).toBeTruthy();
    expect(within(card).getByText("«going»")).toBeTruthy();
    expect(within(card).getByText("«maybe»")).toBeTruthy();
    expect(within(card).getByRole("button", { name: "«joinMeeting»" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "«editEvent»" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "«deleteEvent»" })).toBeTruthy();
    expect(within(card).getByRole("radiogroup", { name: "«rsvp»" })).toBeTruthy();
    expect(within(card).getByRole("radio", { name: "«rsvpMaybe»" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.click(within(card).getByRole("button", { name: "«close»" }));
    await settle();

    // The month.
    fireEvent.click(screen.getByRole("tab", { name: "«viewMonth»" }));
    const grid = screen.getByRole("grid", { name: "Dezember 2026" });
    expect(within(grid).getAllByRole("columnheader")[0].textContent).toBe("Mo");
    expect(within(grid).getByRole("gridcell", { selected: true }).textContent).toContain("«monthDay Donnerstag, 10. Dezember 4 true»");
    expect(within(grid).getByText("«more 1»")).toBeTruthy();
    expect(screen.getByRole("button", { name: "«nextMonth»" })).toBeTruthy();
  });

  it("takes its words from labels in a narrow container too", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 420, height: 700, top: 0, left: 0, right: 420, bottom: 700, x: 0, y: 0, toJSON: () => ({}) });
    mount(<PlannerCalendar locale="de-DE" labels={PLANNER_LABELS} events={EVENTS} now={NOW} defaultDate={NOW} todos={[{ id: "t1", label: "Send the Q1 deck", done: false }]} />);
    await settle();
    expect(screen.getByRole("heading", { name: "«agendaToday Do., 10. Dez.»" })).toBeTruthy();
    expect(screen.getAllByText("«nothingPlanned»").length).toBeGreaterThan(0);
    expect(screen.getByText("«timeRange 09:30 09:45»")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "«todos»" }));
    await settle();
    expect(screen.getByRole("button", { name: "«closeTodos»" })).toBeTruthy();
  });
});

/* Every word through labels ------------------------------------------------------------------------ */

describe("every word through labels", () => {
  it("Sign in: fields, messages, providers and what it announces", async () => {
    const labels: SignInLabels = {
      email: "E-Mail",
      emailPlaceholder: "name@firma.de",
      password: "Passwort",
      passwordPlaceholder: "Ihr Passwort",
      rememberMe: "Angemeldet bleiben",
      forgotPassword: "Passwort vergessen?",
      emailRequired: "Geben Sie Ihre E-Mail ein.",
      emailInvalid: "Geben Sie eine ganze Adresse ein.",
      passwordRequired: "Geben Sie Ihr Passwort ein.",
      unknownError: "Etwas ist schiefgelaufen.",
      signingIn: "Anmeldung läuft…",
      orSignInWith: "Oder anmelden mit",
      continueWith: "Weiter mit {provider}",
      passwordInput: { show: "Passwort zeigen" },
    };
    const request = deferred();
    const { container } = mount(
      <SignIn submitLabel="Anmelden" providers={[{ id: "sso", name: "SSO" }]} onForgotPassword={() => {}} onSubmit={() => request.promise} labels={labels} />,
    );
    const email = screen.getByLabelText("E-Mail");
    expect(email.getAttribute("placeholder")).toBe("name@firma.de");
    expect(screen.getByLabelText("Passwort").getAttribute("placeholder")).toBe("Ihr Passwort");
    expect(screen.getByRole("button", { name: "Passwort zeigen" })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Angemeldet bleiben" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Passwort vergessen?" })).toBeTruthy();
    expect(shows("Oder anmelden mit")).toBe(true);
    expect(screen.getByRole("button", { name: "Weiter mit SSO" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Anmelden" }));
    expect(shows("Geben Sie Ihre E-Mail ein.")).toBe(true);
    expect(shows("Geben Sie Ihr Passwort ein.")).toBe(true);
    fireEvent.change(email, { target: { value: "mira@example" } });
    expect(shows("Geben Sie eine ganze Adresse ein.")).toBe(true);
    fireEvent.change(email, { target: { value: "mira@example.com" } });
    fireEvent.change(screen.getByLabelText("Passwort"), { target: { value: "orchard-42" } });
    fireEvent.click(screen.getByRole("button", { name: "Anmelden" }));
    expect(shows("Anmeldung läuft…")).toBe(true);
    await act(async () => {
      request.reject(new Error(""));
      await request.promise.catch(() => {});
    });
    await settle();
    expect(screen.getByRole("alert").textContent).toContain("Etwas ist schiefgelaufen.");
    expect(await violations(container)).toEqual([]);
  });

  it("Workspace sign up: the steps, their fields and messages, and the finished summary", async () => {
    const labels: WorkspaceSignUpLabels = {
      accountStep: "Konto anlegen",
      accountTitle: "Ihr Konto",
      accountBody: "Name, Arbeits-E-Mail und Passwort.",
      workspaceStep: "Arbeitsbereich einrichten",
      workspaceTitle: "Ihr Arbeitsbereich",
      workspaceBody: "Benennen Sie ihn nach Ihrem Team.",
      teamStep: "Team einladen",
      teamTitle: "Ihr Team",
      teamBody: "Holen Sie Leute dazu, oder später.",
      progress: "Fortschritt",
      stepOf: "Schritt {step} von {total}: {label}",
      allDone: "Alle Schritte erledigt",
      stepDone: ", erledigt",
      stepCurrent: ", aktueller Schritt",
      stepUpcoming: ", noch nicht begonnen",
      inviteCount: (count) => `${count} Einladung${count === 1 ? "" : "en"}`,
      name: "Vollständiger Name",
      namePlaceholder: "Ada Muster",
      email: "Arbeits-E-Mail",
      emailPlaceholder: "name@firma.de",
      password: "Passwort",
      workspaceName: "Name des Arbeitsbereichs",
      workspaceNamePlaceholder: "Nordwind",
      workspaceUrl: "Adresse des Arbeitsbereichs",
      workspaceUrlPlaceholder: "nordwind",
      workspaceUrlHint: "Kleinbuchstaben, Ziffern und Striche.",
      teamSize: "Teamgröße",
      plan: "Tarif",
      inviteTeammates: "Kollegen einladen",
      invitePlaceholder: "kollege@firma.de",
      inviteHint: "Optional. Mehrere Adressen auf einmal einfügen.",
      nameRequired: "Geben Sie Ihren Namen ein.",
      emailRequired: "Geben Sie Ihre Arbeits-E-Mail ein.",
      emailInvalid: "Geben Sie eine gültige Adresse ein.",
      passwordRequired: "Legen Sie ein Passwort an.",
      passwordRulesUnmet: "Erfüllen Sie jede Regel.",
      workspaceRequired: "Benennen Sie den Arbeitsbereich.",
      slugTooShort: "Mindestens 3 Zeichen.",
      invitesInvalid: "Korrigieren Sie die roten Adressen.",
      unknownError: "Etwas ist schiefgelaufen.",
      signUpWith: "Registrieren mit {provider}",
      orUseEmail: "Oder per E-Mail",
      back: "Zurück",
      next: "Weiter",
      finish: "Fertigstellen",
      sendAndFinish: "Einladen und fertigstellen",
      saving: "Speichern…",
      allSet: (firstName) => (firstName ? `Alles bereit, ${firstName}` : "Alles bereit"),
      ready: "Konto und Arbeitsbereich sind bereit.",
      account: "Konto",
      workspace: "Arbeitsbereich",
      invites: "Einladungen",
      noPlan: "Keiner",
      noInvites: "Noch keine",
      passwordInput: { show: "Passwort zeigen" },
      chipInput: { placeholder: "E-Mail hinzufügen…" },
    };
    const account = deferred();
    const onStepSubmit = vi.fn((step: string) => (step === "account" ? account.promise : undefined));
    const onComplete = vi.fn().mockRejectedValueOnce(new Error("")).mockResolvedValue(undefined);
    const { container } = mount(
      <WorkspaceSignUp
        domain="fieldnote.app"
        providers={[{ id: "sso", name: "SSO" }]}
        plans={[{ value: "team", label: "Team" }]}
        onStepSubmit={onStepSubmit}
        onComplete={onComplete}
        labels={labels}
      />,
    );
    expect(screen.getByText("Schritt 1 von 3: Konto anlegen")).toBeTruthy();
    const progress = screen.getByRole("list", { name: "Fortschritt" });
    expect(progress.textContent).toContain("Konto anlegen, aktueller Schritt");
    expect(progress.textContent).toContain("Team einladen, noch nicht begonnen");
    expect(screen.getByRole("heading", { name: "Ihr Konto" })).toBeTruthy();
    expect(shows("Name, Arbeits-E-Mail und Passwort.")).toBe(true);
    expect(screen.getByRole("button", { name: "Registrieren mit SSO" })).toBeTruthy();
    expect(shows("Oder per E-Mail")).toBe(true);
    expect(screen.getByLabelText("Vollständiger Name").getAttribute("placeholder")).toBe("Ada Muster");
    expect(screen.getByLabelText("Arbeits-E-Mail").getAttribute("placeholder")).toBe("name@firma.de");
    expect(screen.getByRole("button", { name: "Passwort zeigen" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    expect(shows("Geben Sie Ihren Namen ein.")).toBe(true);
    expect(shows("Geben Sie Ihre Arbeits-E-Mail ein.")).toBe(true);
    expect(shows("Legen Sie ein Passwort an.")).toBe(true);
    fireEvent.change(screen.getByLabelText("Arbeits-E-Mail"), { target: { value: "mira@" } });
    fireEvent.change(screen.getByLabelText("Passwort"), { target: { value: "short" } });
    expect(shows("Geben Sie eine gültige Adresse ein.")).toBe(true);
    expect(shows("Erfüllen Sie jede Regel.")).toBe(true);
    fireEvent.change(screen.getByLabelText("Vollständiger Name"), { target: { value: "Mira Chen" } });
    fireEvent.change(screen.getByLabelText("Arbeits-E-Mail"), { target: { value: "mira@northwind.com" } });
    fireEvent.change(screen.getByLabelText("Passwort"), { target: { value: "orchard-42" } });
    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    expect(shows("Speichern…")).toBe(true);
    await act(async () => {
      account.resolve();
      await account.promise;
    });
    await settle();

    expect(screen.getByRole("heading", { name: "Ihr Arbeitsbereich" })).toBeTruthy();
    expect(shows("Benennen Sie ihn nach Ihrem Team.")).toBe(true);
    expect(screen.getByLabelText("Name des Arbeitsbereichs").getAttribute("placeholder")).toBe("Nordwind");
    expect(screen.getByLabelText("Adresse des Arbeitsbereichs").getAttribute("placeholder")).toBe("nordwind");
    expect(shows("Kleinbuchstaben, Ziffern und Striche.")).toBe(true);
    expect(screen.getByRole("radiogroup", { name: "Teamgröße" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Zurück" })).toBeTruthy();
    expect(progress.textContent).toMatch(/Konto anlegen.*, erledigt/);
    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    expect(shows("Benennen Sie den Arbeitsbereich.")).toBe(true);
    expect(shows("Mindestens 3 Zeichen.")).toBe(true);
    fireEvent.change(screen.getByLabelText("Name des Arbeitsbereichs"), { target: { value: "Northwind" } });
    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    await settle();

    expect(screen.getByRole("heading", { name: "Ihr Team" })).toBeTruthy();
    expect(shows("Holen Sie Leute dazu, oder später.")).toBe(true);
    expect(screen.getByRole("radiogroup", { name: "Tarif" })).toBeTruthy();
    const invite = screen.getByLabelText("Kollegen einladen");
    expect(invite.getAttribute("placeholder")).toBe("kollege@firma.de");
    expect(shows("Optional. Mehrere Adressen auf einmal einfügen.")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Fertigstellen" }));
    await settle();
    expect(screen.getByRole("alert").textContent).toContain("Etwas ist schiefgelaufen.");
    fireEvent.click(screen.getByRole("button", { name: "Fertigstellen" }));
    await settle();

    expect(screen.getByRole("heading", { name: "Alles bereit, Mira" })).toBeTruthy();
    expect(shows("Konto und Arbeitsbereich sind bereit.")).toBe(true);
    expect(shows("Alle Schritte erledigt")).toBe(true);
    const summary = container.querySelector("dl")!;
    for (const word of ["Konto", "Arbeitsbereich", "Teamgröße", "Tarif", "Einladungen", "Noch keine"]) expect(summary.textContent).toContain(word);
    expect(await violations(container)).toEqual([]);
  });

  it("Appearance settings: rows, logo, colour, footer and the file size in its locale", async () => {
    const labels: AppearanceSettingsLabels = {
      unsavedBadge: "Ungespeichert",
      unsaved: "Sie haben ungespeicherte Änderungen",
      changesSaved: "Änderungen gespeichert",
      reset: "Zurücksetzen",
      save: "Änderungen speichern",
      saved: "Gespeichert",
      saveFailed: "Nicht gespeichert.",
      logoTitle: "Firmenlogo",
      logoDescription: "In der Seitenleiste und in E-Mails.",
      currentLogo: "Aktuelles Logo",
      dropToUpload: "Zum Hochladen ablegen",
      replaceLogo: "Logo ersetzen",
      dropLogo: "Logo hier ablegen",
      logoHint: "Quadratisch, bis {size} MB.",
      remove: "Entfernen",
      replace: "Ersetzen",
      uploadLogo: "Logo hochladen",
      notImage: "Wählen Sie ein Bild.",
      tooLarge: "Wählen Sie ein Bild unter {size} MB.",
      uploadFailed: "Hochladen fehlgeschlagen.",
      brandTitle: "Markenfarbe",
      brandDescription: "Färbt Links und Schaltflächen.",
      customColour: "Eigene Farbe",
      hexInvalid: "Sechs Hex-Ziffern.",
      themeTitle: "Erscheinungsbild",
      themeDescription: "Hell, Dunkel oder wie das System.",
      light: "Hell",
      dark: "Dunkel",
      system: "System (Gerät)",
      densityTitle: "Tabellendichte",
      densityDescription: "Platz je Zeile.",
      comfortable: "Bequem",
      compact: "Kompakt",
      layoutTitle: "Anordnung",
      layoutDescription: "Kleine Änderungen am Layout.",
    };
    const { container } = mount(
      <AppearanceSettings
        defaultValue={SETTINGS}
        swatches={SWATCHES}
        toggles={[{ id: "avatars", label: "Avatare zeigen" }]}
        maxLogoBytes={1.5 * 1024 * 1024}
        locale="de-DE"
        onSave={() => Promise.reject(new Error(""))}
        labels={labels}
      />,
    );
    for (const heading of ["Firmenlogo", "Markenfarbe", "Erscheinungsbild", "Tabellendichte", "Anordnung"]) expect(screen.getByRole("heading", { name: heading })).toBeTruthy();
    for (const line of ["In der Seitenleiste und in E-Mails.", "Färbt Links und Schaltflächen.", "Hell, Dunkel oder wie das System.", "Platz je Zeile.", "Kleine Änderungen am Layout."])
      expect(shows(line)).toBe(true);
    expect(shows("Logo hier ablegen")).toBe(true);
    expect(shows("Quadratisch, bis 1,5 MB.")).toBe(true);
    expect(screen.getByRole("button", { name: "Logo hochladen" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Erscheinungsbild" })).toBeTruthy();
    for (const option of ["Hell", "Dunkel", "System (Gerät)", "Bequem", "Kompakt"]) expect(screen.getByRole("radio", { name: option })).toBeTruthy();

    const file = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    fireEvent.change(file, { target: { files: [new File(["x"], "notes.txt", { type: "text/plain" })] } });
    expect(shows("Wählen Sie ein Bild.")).toBe(true);
    fireEvent.change(file, { target: { files: [new File([new Uint8Array(2 * 1024 * 1024)], "big.png", { type: "image/png" })] } });
    expect(shows("Wählen Sie ein Bild unter 1,5 MB.")).toBe(true);

    const hex = screen.getByLabelText("Eigene Farbe");
    fireEvent.change(hex, { target: { value: "zz" } });
    fireEvent.blur(hex);
    expect(shows("Sechs Hex-Ziffern.")).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "Kompakt" }));
    expect(shows("Ungespeichert")).toBe(true);
    expect(shows("Sie haben ungespeicherte Änderungen")).toBe(true);
    expect(screen.getByRole("button", { name: "Zurücksetzen" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));
    await settle();
    expect(shows("Nicht gespeichert.")).toBe(true);
    expect(await violations(container)).toEqual([]);
  });

  it("Workspace sidebar: search, the rail, the add row and the switcher", async () => {
    const labels: WorkspaceSidebarLabels = {
      collapse: "Seitenleiste einklappen",
      expand: "Seitenleiste ausklappen",
      search: "Suchen",
      searchField: "Seitenleiste durchsuchen",
      noMatches: "Nichts passt zu „{query}“",
      openGroup: "{label}, Gruppe öffnen",
      withBadge: "{label} ({badge})",
      newItemPlaceholder: "Bezeichnung",
      workspace: "Arbeitsbereich {name}",
      workspaces: "Arbeitsbereiche",
      createWorkspace: "Arbeitsbereich erstellen",
    };
    const sections = [SECTIONS[0], { ...SECTIONS[1], addLabel: "Neues Projekt" }];
    const { container } = mount(<WorkspaceSidebar workspaces={WORKSPACES} sections={sections} onItemCreate={() => {}} onWorkspaceCreate={() => {}} labels={labels} />);
    const search = screen.getByRole("searchbox", { name: "Seitenleiste durchsuchen" });
    expect(search.getAttribute("placeholder")).toBe("Suchen");
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByText("Nichts passt zu „zzz“")).toBeTruthy();
    fireEvent.change(search, { target: { value: "" } });

    fireEvent.click(screen.getAllByRole("button", { name: "Neues Projekt" })[0]!);
    expect(screen.getByRole("textbox", { name: "Neues Projekt" }).getAttribute("placeholder")).toBe("Bezeichnung");

    // The letter tile's "N" comes first in the name.
    const trigger = screen.getByRole("button", { name: /Arbeitsbereich\s*Northwind Studio$/ });
    fireEvent.click(trigger);
    await settle();
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("group", { name: "Arbeitsbereiche" })).toBeTruthy();
    expect(within(menu).getByRole("menuitem", { name: "Arbeitsbereich erstellen" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    fireEvent.keyDown(menu, { key: "Escape" });
    await settle();

    fireEvent.click(screen.getByRole("button", { name: "Seitenleiste einklappen" }));
    expect(screen.getByRole("button", { name: "Seitenleiste ausklappen" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Suchen" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Inbox (4)" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Website refresh, Gruppe öffnen" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Arbeitsbereich Northwind Studio" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });
});

/** Every word replaced by its key, with its values, so a test can tell where each one went. */
const PLANNER_LABELS: PlannerCalendarLabels = {
  view: "«view»", viewDay: "«viewDay»", viewWeek: "«viewWeek»", viewMonth: "«viewMonth»", today: "«today»",
  previousDay: "«previousDay»", previousWeek: "«previousWeek»", previousMonth: "«previousMonth»", nextDay: "«nextDay»", nextWeek: "«nextWeek»", nextMonth: "«nextMonth»",
  weekNumber: "«weekNumber {week}»", weekSpoken: "«weekSpoken {week} {from} {to}»", todos: "«todos»", gridHint: "«gridHint»",
  dayHeading: (day, count, today) => `«dayHeading ${day} ${count} ${today}»`, dayEvents: "«dayEvents {day}»",
  eventName: "«eventName {title} {time}»", eventNameAt: "«eventNameAt {title} {time} {location}»", timeRange: "«timeRange {start} {end}»", noon: "«noon»",
  agendaToday: "«agendaToday {day}»", nothingPlanned: "«nothingPlanned»", monthDay: (day, count, today) => `«monthDay ${day} ${count} ${today}»`, more: "«more {count}»",
  editEvent: "«editEvent»", deleteEvent: "«deleteEvent»", close: "«close»", joinMeeting: "«joinMeeting»",
  location: "«location»", guests: "«guests»", notes: "«notes»", detail: "«detail {label}»",
  guestCount: (count) => `«guestCount ${count}»`, guestReplies: (going, maybe, declined, awaiting) => `«guestReplies ${going} ${maybe} ${declined} ${awaiting}»`,
  organiser: "«organiser»", going: "«going»", declined: "«declined»", maybe: "«maybe»", awaiting: "«awaiting»",
  rsvp: "«rsvp»", yes: "«yes»", no: "«no»", rsvpMaybe: "«rsvpMaybe»", duration: (hours, minutes) => `«duration ${hours} ${minutes}»`,
  nextUp: "«nextUp»", startsIn: (minutes) => `«startsIn ${minutes}»`, minutesLeft: (minutes) => `«minutesLeft ${minutes}»`, join: "«join»", joinName: "«joinName {title}»", dismiss: "«dismiss»",
  left: (count) => `«left ${count}»`, hideCompleted: "«hideCompleted»", closeTodos: "«closeTodos»", otherTodos: "«otherTodos»",
  allDone: "«allDone»", nothingYet: "«nothingYet»", newTodoIn: "«newTodoIn {group}»", newTodo: "«newTodo»", addTodo: "«addTodo»",
};
