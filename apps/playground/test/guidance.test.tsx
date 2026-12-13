// The guidance family opened, driven by the keyboard and checked with axe: Morph dialog, Morph popover, Feedback
// widget, Cookie consent, Onboarding checklist, Usage meter, Stepper, Timeline scrubber, Announcement bar and
// Countdown. Reduced motion throughout, so every move lands at once.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AnnouncementBar,
  announcementBarClearDismissal,
  Button,
  CookieConsent,
  cookieConsentClear,
  cookieConsentRead,
  Countdown,
  FeedbackWidget,
  Input,
  MorphDialog,
  MorphPopover,
  OnboardingChecklist,
  Stepper,
  TimelineScrubber,
  UsageMeter,
  type CookieConsentValue,
  type OnboardingChecklistStep,
} from "@kiln/ui/porcelain";
import { violations } from "./axe";

const still = (node: ReactNode) => render(<MotionConfig reducedMotion="always">{node}</MotionConfig>);
const flush = () => act(async () => {});
const click = async (el: Element) => {
  await act(async () => {
    fireEvent.click(el);
  });
};
const press = async (key: string, target: Element | null = document.activeElement, init: KeyboardEventInit = {}) => {
  await act(async () => {
    fireEvent.keyDown(target ?? document.body, { key, ...init });
    fireEvent.keyUp(target ?? document.body, { key, ...init });
  });
};
const type = async (el: Element, value: string) => {
  await act(async () => {
    fireEvent.change(el, { target: { value } });
  });
};

afterEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("MorphDialog", () => {
  function PlanDialog({ onViewChange }: { onViewChange?: (view: string) => void }) {
    return (
      <MorphDialog trigger={<Button>Change plan</Button>} defaultView="plans" onViewChange={onViewChange}>
        {({ view, setView, close }) =>
          view === "plans" ? (
            <div className="grid gap-3">
              <h2 className="pr-10">Choose a plan</h2>
              <Button onClick={() => setView("confirm")}>Continue with Team</Button>
            </div>
          ) : (
            <div className="grid gap-3">
              <h2 className="pr-10">Confirm the change</h2>
              <Button variant="secondary" onClick={() => setView("plans")}>
                Back
              </Button>
              <Button onClick={close}>Confirm</Button>
            </div>
          )
        }
      </MorphDialog>
    );
  }

  it("opens from its trigger, named by the view's heading, with focus on its first control, and passes axe", async () => {
    still(<PlanDialog />);
    const trigger = screen.getByRole("button", { name: "Change plan" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    await click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Choose a plan" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Continue with Team" })));
    expect(await violations()).toEqual([]);
  });

  it("moves between views, renaming itself and handing focus to the new view, then closes on Escape", async () => {
    const onViewChange = vi.fn();
    still(<PlanDialog onViewChange={onViewChange} />);
    const trigger = screen.getByRole("button", { name: "Change plan" });
    trigger.focus();
    await click(trigger);
    await click(screen.getByRole("button", { name: "Continue with Team" }));
    expect(onViewChange).toHaveBeenLastCalledWith("confirm");
    const dialog = await screen.findByRole("dialog", { name: "Confirm the change" });
    await waitFor(() => expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Back" })));
    expect(await violations()).toEqual([]);
    await press("Escape");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
    // Each opening starts from the first view again.
    await click(trigger);
    expect(screen.getByRole("dialog", { name: "Choose a plan" })).toBeTruthy();
  });

  it("follows a controlled open and view, and reports the close button", async () => {
    const onOpenChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(true);
      return (
        <MorphDialog
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next);
            setOpen(next);
          }}
          view="done"
          closeLabel="Close"
        >
          {({ view }) => <h2 className="pr-10">{view === "done" ? "Plan changed" : "Choose a plan"}</h2>}
        </MorphDialog>
      );
    }
    still(<Controlled />);
    const dialog = screen.getByRole("dialog", { name: "Plan changed" });
    await click(within(dialog).getByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("MorphPopover", () => {
  function Share(props: { open?: boolean; onOpenChange?: (open: boolean) => void }) {
    return (
      <MorphPopover {...props} title="Share board" width={320} trigger={<Button>Share</Button>}>
        {({ close }) => (
          <div className="grid gap-3">
            <Input label="Invite by email" placeholder="name@company.com" />
            <Button onClick={close}>Send invite</Button>
          </div>
        )}
      </MorphPopover>
    );
  }

  it("opens a non-modal dialog named by its title, focuses the first field, and passes axe", async () => {
    still(<Share />);
    const trigger = screen.getByRole("button", { name: "Share" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Share board" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Invite by email" })));
    expect(await violations()).toEqual([]);
  });

  it("closes on Escape and from its own close, handing focus back to the trigger", async () => {
    still(<Share />);
    const trigger = screen.getByRole("button", { name: "Share" });
    trigger.focus();
    await click(trigger);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Invite by email" })));
    await press("Escape");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    await click(trigger);
    await click(screen.getByRole("button", { name: "Send invite" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("follows a controlled open", async () => {
    const onOpenChange = vi.fn();
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Share
            open={open}
            onOpenChange={(next) => {
              onOpenChange(next);
              setOpen(next);
            }}
          />
          <Button onClick={() => setOpen(true)}>Open from outside</Button>
        </>
      );
    }
    still(<Controlled />);
    await click(screen.getByRole("button", { name: "Open from outside" }));
    expect(screen.getByRole("dialog", { name: "Share board" })).toBeTruthy();
    await click(screen.getByRole("button", { name: "Share" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});

describe("FeedbackWidget", () => {
  it("grows into a form named by its title, sends the message and thanks, then closes itself", async () => {
    const onSubmit = vi.fn(() => Promise.resolve());
    const onOpenChange = vi.fn();
    still(<FeedbackWidget strategy="absolute" onSubmit={onSubmit} onOpenChange={onOpenChange} />);
    const trigger = screen.getByRole("button", { name: "Send feedback" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    await click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Help us improve" });
    expect(dialog.getAttribute("aria-modal")).toBe("false");
    const field = within(dialog).getByRole("textbox", { name: "Help us improve" });
    await waitFor(() => expect(document.activeElement).toBe(field));
    const submit = within(dialog).getByRole("button", { name: "Submit" });
    expect(submit.hasAttribute("disabled")).toBe(true);
    expect(await violations()).toEqual([]);

    await type(field, "The export button is hard to find.");
    await click(submit);
    expect(onSubmit).toHaveBeenCalledWith({ message: "The export button is hard to find." });
    expect(await screen.findByRole("status")).toBeTruthy();
    expect(screen.getByText("Thanks!")).toBeTruthy();
    expect(await violations()).toEqual([]);
    await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(false), { timeout: 4000 });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Send feedback" })));
  });

  it("keeps the message after a failed send, with focus on Try again, which sends it again", async () => {
    let fail = true;
    const onSubmit = vi.fn(() => (fail ? Promise.reject(new Error("offline")) : Promise.resolve()));
    still(<FeedbackWidget strategy="absolute" defaultOpen onSubmit={onSubmit} />);
    await type(screen.getByRole("textbox", { name: "Help us improve" }), "Dark mode please.");
    await click(screen.getByRole("button", { name: "Submit" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Something went wrong");
    // The focus the form asked for on opening never lands once the send has begun.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Try again" }));
    expect(await violations()).toEqual([]);
    fail = false;
    await click(screen.getByRole("button", { name: "Try again" }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onSubmit).toHaveBeenLastCalledWith({ message: "Dark mode please." });
    expect(await screen.findByText("Thanks!")).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("dialog", { name: "Help us improve" })));
  });

  it("keeps the draft on Escape, clears it on Cancel, and follows a controlled open", async () => {
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Give feedback</Button>
          <FeedbackWidget strategy="absolute" open={open} onOpenChange={setOpen} />
        </>
      );
    }
    still(<Controlled />);
    await click(screen.getByRole("button", { name: "Give feedback" }));
    const field = screen.getByRole("textbox", { name: "Help us improve" });
    await type(field, "Half a thought");
    await press("Escape", field);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await click(screen.getByRole("button", { name: "Give feedback" }));
    expect((screen.getByRole("textbox", { name: "Help us improve" }) as HTMLTextAreaElement).value).toBe("Half a thought");
    await click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await click(screen.getByRole("button", { name: "Send feedback" }));
    expect((screen.getByRole("textbox", { name: "Help us improve" }) as HTMLTextAreaElement).value).toBe("");
  });
});

describe("CookieConsent", () => {
  const KEY = "kiln-test-cookies";

  it("asks with a bar, remembers Reject all, and folds into a reopen button that takes focus", async () => {
    const onValueChange = vi.fn();
    still(<CookieConsent strategy="absolute" storageKey={KEY} onValueChange={onValueChange} />);
    await flush();
    const bar = screen.getByRole("region", { name: "Cookie consent" });
    expect(await violations()).toEqual([]);
    await click(within(bar).getByRole("button", { name: "Reject all" }));
    const off = { necessary: true, preferences: false, analytics: false, marketing: false };
    expect(onValueChange).toHaveBeenLastCalledWith(off, expect.objectContaining({ action: "reject-all" }));
    expect(cookieConsentRead(KEY)?.value).toEqual(off);
    await waitFor(() => expect(screen.queryByRole("region", { name: "Cookie consent" })).toBeNull());
    const reopen = screen.getByRole("button", { name: "Cookie preferences" });
    await waitFor(() => expect(document.activeElement).toBe(reopen));
  });

  it("chooses per category in the panel, closes it on Escape, and saves the draft", async () => {
    const onValueChange = vi.fn();
    still(<CookieConsent strategy="absolute" onValueChange={onValueChange} />);
    await flush();
    await click(screen.getByRole("button", { name: "Customize" }));
    const panel = screen.getByRole("dialog", { name: "Cookie preferences" });
    expect(panel.getAttribute("aria-modal")).toBe("false");
    expect(within(panel).getByText("Always on")).toBeTruthy();
    const analytics = within(panel).getByRole("switch", { name: "Analytics" });
    expect(analytics.getAttribute("aria-checked")).toBe("false");
    expect(await violations()).toEqual([]);

    await press("Escape", analytics);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("region", { name: "Cookie consent" })).toBeTruthy();

    await click(screen.getByRole("button", { name: "Customize" }));
    await click(screen.getByRole("switch", { name: "Analytics" }));
    expect(screen.getByRole("switch", { name: "Analytics" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText("1 of 3 optional categories allowed")).toBeTruthy();
    await click(screen.getByRole("button", { name: "Save choices" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ necessary: true, preferences: false, analytics: true, marketing: false }, expect.objectContaining({ action: "save" }));
  });

  it("starts from a stored choice, and asks again after cookieConsentClear", async () => {
    window.localStorage.setItem(KEY, JSON.stringify({ value: { necessary: true, analytics: true }, version: "1", updatedAt: "2026-12-01T10:00:00.000Z" }));
    const onValueChange = vi.fn();
    still(<CookieConsent strategy="absolute" storageKey={KEY} onValueChange={onValueChange} />);
    await flush();
    expect(screen.queryByRole("region", { name: "Cookie consent" })).toBeNull();
    await click(screen.getByRole("button", { name: "Cookie preferences" }));
    expect(screen.getByRole("switch", { name: "Analytics" }).getAttribute("aria-checked")).toBe("true");
    await act(async () => {
      cookieConsentClear(KEY);
    });
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.objectContaining({ action: "reset" }));
    expect(screen.getByRole("region", { name: "Cookie consent" })).toBeTruthy();
  });

  it("follows a controlled value and preferencesOpen", async () => {
    const onPreferencesOpenChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState<CookieConsentValue | null>(null);
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Cookie settings</Button>
          <output aria-label="Saved">{JSON.stringify(value)}</output>
          <CookieConsent
            strategy="absolute"
            value={value}
            onValueChange={setValue}
            preferencesOpen={open}
            onPreferencesOpenChange={(next) => {
              onPreferencesOpenChange(next);
              setOpen(next);
            }}
          />
        </>
      );
    }
    still(<Controlled />);
    await flush();
    await click(screen.getByRole("button", { name: "Cookie settings" }));
    const panel = screen.getByRole("dialog", { name: "Cookie preferences" });
    await click(within(panel).getByRole("button", { name: "Accept all" }));
    expect(onPreferencesOpenChange).toHaveBeenLastCalledWith(false);
    expect(JSON.parse(screen.getByRole("status", { name: "Saved" }).textContent ?? "null")).toEqual({ necessary: true, preferences: true, analytics: true, marketing: true });
  });
});

describe("OnboardingChecklist", () => {
  const steps = (onAction?: () => Promise<void>): OnboardingChecklistStep[] => [
    { id: "profile", title: "Add a profile photo", description: "Teammates recognise you faster." },
    { id: "team", title: "Invite your team", description: "Send invites by email.", actionLabel: "Send invites", onAction },
    { id: "calendar", title: "Connect a calendar" },
  ];

  it("checks a step off, files it under Completed after a beat, and opens the next one", async () => {
    const onCompletedChange = vi.fn();
    const { container } = still(<OnboardingChecklist title="Set up your workspace" steps={steps()} onCompletedChange={onCompletedChange} />);
    const ring = screen.getByRole("progressbar", { name: "Setup progress" });
    expect(ring.getAttribute("aria-valuetext")).toBe("0 of 3 steps done");
    expect(screen.getByRole("button", { name: "Add a profile photo" }).getAttribute("aria-expanded")).toBe("true");
    expect(await violations(container)).toEqual([]);

    const check = screen.getByRole("checkbox", { name: "Add a profile photo" });
    check.focus();
    await click(check);
    expect(onCompletedChange).toHaveBeenLastCalledWith(["profile"]);
    expect(check.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe("Add a profile photo done. 1 of 3 complete.");
    const group = await screen.findByRole("button", { name: "1 completed" }, { timeout: 3000 });
    expect(group.getAttribute("aria-expanded")).toBe("false");
    // The next step opened, and focus followed to its action.
    expect(screen.getByRole("button", { name: "Invite your team" }).getAttribute("aria-expanded")).toBe("true");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Send invites" })));
    await click(group);
    expect(within(screen.getByRole("list", { name: "Completed steps" })).getByText("Add a profile photo")).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("walks the titles with the arrow keys, Home and End", async () => {
    still(<OnboardingChecklist title="Set up your workspace" steps={steps()} />);
    const titles = ["Add a profile photo", "Invite your team", "Connect a calendar"].map((name) => screen.getByRole("button", { name }));
    titles[0]!.focus();
    await press("ArrowDown");
    expect(document.activeElement).toBe(titles[1]);
    await press("End");
    expect(document.activeElement).toBe(titles[2]);
    await press("ArrowDown");
    expect(document.activeElement).toBe(titles[0]);
    await press("ArrowUp");
    expect(document.activeElement).toBe(titles[2]);
    await press("Home");
    expect(document.activeElement).toBe(titles[0]);
  });

  it("keeps a step open with the error when its action fails, and checks it off when it succeeds", async () => {
    let fail = true;
    const onAction = vi.fn(() => (fail ? Promise.reject(new Error("The invite service is down.")) : Promise.resolve()));
    const { container } = still(<OnboardingChecklist title="Set up your workspace" steps={steps(onAction)} defaultCompleted={["profile"]} />);
    expect(screen.getByRole("button", { name: "Invite your team" }).getAttribute("aria-expanded")).toBe("true");
    await click(screen.getByRole("button", { name: "Send invites" }));
    expect((await screen.findByRole("alert")).textContent).toBe("The invite service is down.");
    expect(screen.getByRole("checkbox", { name: "Invite your team" }).getAttribute("aria-checked")).toBe("false");
    expect(await violations(container)).toEqual([]);
    fail = false;
    await click(screen.getByRole("button", { name: "Send invites" }));
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Invite your team" }).getAttribute("aria-checked")).toBe("true"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("follows controlled completed and hidden", async () => {
    function Controlled() {
      const [completed, setCompleted] = useState<string[]>([]);
      const [hidden, setHidden] = useState(false);
      return (
        <>
          <Button onClick={() => setCompleted(["profile", "team", "calendar"])}>Finish all</Button>
          <OnboardingChecklist title="Set up your workspace" steps={steps()} completed={completed} onCompletedChange={setCompleted} hidden={hidden} onHiddenChange={setHidden} />
        </>
      );
    }
    still(<Controlled />);
    const toggle = screen.getByRole("button", { name: "Hide checklist" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    await click(toggle);
    expect(screen.getByRole("button", { name: "Show checklist" }).getAttribute("aria-expanded")).toBe("false");
    await click(screen.getByRole("button", { name: "Show checklist" }));
    await click(screen.getByRole("button", { name: "Finish all" }));
    expect(screen.getByRole("progressbar", { name: "Setup progress" }).getAttribute("aria-valuetext")).toBe("3 of 3 steps done");
    expect(screen.getByRole("heading", { name: "You’re all set" })).toBeTruthy();
    await screen.findByRole("button", { name: "3 completed" }, { timeout: 3000 });
  });
});

describe("UsageMeter", () => {
  const segments = [
    { id: "docs", label: "Documents", value: 42 },
    { id: "media", label: "Photos and video", value: 31 },
    { id: "mail", label: "Mail", value: 9 },
  ];

  it("summarises the track, and walks and pins the legend from the keyboard", async () => {
    const { container } = still(<UsageMeter label="Workspace storage" segments={segments} limit={100} unit="GB" decimals={0} />);
    expect(screen.getByRole("group", { name: "Workspace storage" }).getAttribute("data-status")).toBe("ok");
    expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/^Workspace storage: 82 GB of 100 GB used\. Documents 42 GB, Photos and video 31 GB, Mail 9 GB\. 18 GB free\.$/);
    const legend = within(screen.getByRole("group", { name: "Workspace storage by category" })).getAllByRole("button");
    expect(legend).toHaveLength(4);
    expect(legend.map((b) => b.tabIndex)).toEqual([0, -1, -1, -1]);
    legend[0]!.focus();
    await press("ArrowRight");
    expect(document.activeElement).toBe(legend[1]);
    expect(legend[1]!.tabIndex).toBe(0);
    await press("End");
    expect(document.activeElement).toBe(legend[3]);
    expect(legend[3]!.getAttribute("aria-label")).toMatch(/^Free, 18/);
    await press("ArrowRight");
    expect(document.activeElement).toBe(legend[0]);
    await press("Home");
    expect(document.activeElement).toBe(legend[0]);
    await click(legend[1]!);
    expect(legend[1]!.getAttribute("aria-pressed")).toBe("true");
    expect(await violations(container)).toEqual([]);
    await press("Escape", legend[1]!);
    expect(legend[1]!.getAttribute("aria-pressed")).toBe("false");
  });

  it("warns near the limit and names the overage past it", async () => {
    const { rerender } = still(<UsageMeter label="Seats" segments={[{ id: "members", label: "Members", value: 46 }]} limit={50} unit="seats" decimals={0} />);
    expect(screen.getByRole("group", { name: "Seats" }).getAttribute("data-status")).toBe("near");
    expect(screen.getByText("Almost full")).toBeTruthy();
    rerender(
      <MotionConfig reducedMotion="always">
        <UsageMeter label="Seats" segments={[{ id: "members", label: "Members", value: 54 }]} limit={50} unit="seats" decimals={0} />
      </MotionConfig>,
    );
    expect(screen.getByRole("group", { name: "Seats" }).getAttribute("data-status")).toBe("over");
    expect(screen.getByRole("button", { name: /^Over limit, 4/ })).toBeTruthy();
    expect(screen.getByText(/^Over the plan limit by 4/)).toBeTruthy();
  });
});

describe("Stepper", () => {
  const steps = [
    { id: "cart", label: "Cart" },
    { id: "shipping", label: "Shipping", description: "Address and speed" },
    { id: "payment", label: "Payment" },
    { id: "review", label: "Review" },
  ];

  it("goes back to completed steps by click and keyboard when navigable, uncontrolled", async () => {
    const onValueChange = vi.fn();
    const { container } = still(<Stepper steps={steps} defaultValue={2} navigable label="Checkout progress" onValueChange={onValueChange} />);
    const nav = screen.getByRole("navigation", { name: "Checkout progress" });
    const buttons = within(nav).getAllByRole("button");
    expect(buttons[2]!.getAttribute("aria-current")).toBe("step");
    expect(buttons[2]!.getAttribute("aria-disabled")).toBe("true");
    expect(buttons[3]!.getAttribute("aria-disabled")).toBe("true");
    expect(buttons[0]!.textContent).toContain("Completed");
    expect(screen.getByText("Step 3 of 4: Payment")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    buttons[0]!.focus();
    await press("ArrowRight");
    expect(document.activeElement).toBe(buttons[1]);
    await press("End");
    expect(document.activeElement).toBe(buttons[2]);
    await press("ArrowRight");
    expect(document.activeElement).toBe(buttons[2]);
    await press("Home");
    expect(document.activeElement).toBe(buttons[0]);

    await click(buttons[3]!);
    expect(onValueChange).not.toHaveBeenCalled();
    await click(buttons[1]!);
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    expect(within(nav).getAllByRole("button")[1]!.getAttribute("aria-current")).toBe("step");
  });

  it("is a read-only group without navigable, and follows a controlled value to the end", async () => {
    const { rerender } = still(<Stepper steps={steps} value={1} label="Checkout progress" completeLabel="Order placed" />);
    const group = screen.getByRole("group", { name: "Checkout progress" });
    expect(within(group).queryAllByRole("button")).toHaveLength(0);
    rerender(
      <MotionConfig reducedMotion="always">
        <Stepper steps={steps} value={4} label="Checkout progress" completeLabel="Order placed" />
      </MotionConfig>,
    );
    expect(group.querySelector("[aria-current]")).toBeNull();
    expect(within(group).getAllByText("Order placed").length).toBeGreaterThan(0);
  });
});

describe("TimelineScrubber", () => {
  const events = [
    { id: "alpha", date: "2024-03-04", title: "Private alpha" },
    { id: "beta", date: "2024-09-12", title: "Public beta" },
    { id: "launch", date: "2025-02-20", title: "Launch" },
    { id: "teams", date: "2025-11-03", title: "Teams plan" },
  ];

  it("keeps one tab stop and moves it with the arrow keys, Home and End, uncontrolled", async () => {
    const onValueChange = vi.fn();
    const { container } = still(<TimelineScrubber events={events} labels={{ label: "Release history" }} onValueChange={onValueChange} />);
    const region = screen.getByRole("region", { name: "Release history" });
    expect(region.getAttribute("aria-describedby")).toBeTruthy();
    const cards = within(region).getAllByRole("button");
    expect(cards.map((c) => c.tabIndex)).toEqual([0, -1, -1, -1]);
    expect(cards[0]!.getAttribute("aria-current")).toBe("step");
    expect(screen.getByRole("button", { name: /Mar 4 ’24.*Private alpha/ })).toBe(cards[0]);
    expect(await violations(container)).toEqual([]);

    cards[0]!.focus();
    await press("ArrowRight");
    expect(onValueChange).toHaveBeenLastCalledWith("beta");
    expect(document.activeElement).toBe(cards[1]);
    expect(cards[1]!.getAttribute("aria-current")).toBe("step");
    await press("End");
    expect(onValueChange).toHaveBeenLastCalledWith("teams");
    expect(document.activeElement).toBe(cards[3]);
    await press("ArrowRight");
    expect(document.activeElement).toBe(cards[3]);
    await press("Home");
    expect(onValueChange).toHaveBeenLastCalledWith("alpha");
    expect(document.activeElement).toBe(cards[0]);
    await click(cards[2]!);
    expect(onValueChange).toHaveBeenLastCalledWith("launch");
  });

  it("follows a controlled value", async () => {
    function Controlled() {
      const [value, setValue] = useState("alpha");
      return (
        <>
          <Button onClick={() => setValue("launch")}>Jump to launch</Button>
          <TimelineScrubber events={events} value={value} onValueChange={setValue} />
        </>
      );
    }
    still(<Controlled />);
    await click(screen.getByRole("button", { name: "Jump to launch" }));
    const cards = within(screen.getByRole("region", { name: "Timeline" })).getAllByRole("button");
    expect(cards[2]!.getAttribute("aria-current")).toBe("step");
    expect(cards.map((c) => c.tabIndex)).toEqual([-1, -1, 0, -1]);
  });
});

describe("AnnouncementBar", () => {
  const messages = [
    { id: "launch", message: "Kiln 2.0 is out.", action: { label: "Read the notes", href: "#notes" } },
    { id: "webinar", message: "Live Q&A on Thursday." },
    { id: "status", message: "Scheduled maintenance on Sunday." },
  ];

  it("steps through its messages with previous and next, and passes axe", async () => {
    const onIndexChange = vi.fn();
    const onAction = vi.fn();
    const { container } = still(<AnnouncementBar messages={messages} controls onIndexChange={onIndexChange} onAction={onAction} />);
    const region = screen.getByRole("region", { name: "Announcements" });
    expect(region.getAttribute("aria-roledescription")).toBe("carousel");
    expect(screen.getByRole("group", { name: "1 of 3" })).toBeTruthy();
    // Reduced motion never rotates, so there is no pause ring to offer.
    expect(screen.queryByRole("button", { name: "Pause announcements" })).toBeNull();
    expect(await violations(container)).toEqual([]);
    await click(screen.getByRole("link", { name: "Read the notes" }));
    expect(onAction).toHaveBeenCalledWith(messages[0]);
    await click(screen.getByRole("button", { name: "Next announcement" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    await waitFor(() => expect(screen.getByRole("group", { name: "2 of 3" }).textContent).toContain("Live Q&A"));
    await click(screen.getByRole("button", { name: "Previous announcement" }));
    await click(screen.getByRole("button", { name: "Previous announcement" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
  });

  it("remembers a dismissal under its key until it is cleared", async () => {
    const onOpenChange = vi.fn();
    const first = still(<AnnouncementBar messages={messages} storageKey="spring" onOpenChange={onOpenChange} />);
    await click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    await waitFor(() => expect(screen.queryByRole("region", { name: "Announcements" })).toBeNull());
    first.unmount();
    const second = still(<AnnouncementBar messages={messages} storageKey="spring" />);
    expect(screen.queryByRole("region", { name: "Announcements" })).toBeNull();
    second.unmount();
    announcementBarClearDismissal("spring");
    still(<AnnouncementBar messages={messages} storageKey="spring" />);
    expect(screen.getByRole("region", { name: "Announcements" })).toBeTruthy();
  });

  it("follows a controlled index and open", async () => {
    function Controlled() {
      const [index, setIndex] = useState(2);
      const [open, setOpen] = useState(true);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Show the bar</Button>
          <AnnouncementBar messages={messages} controls index={index} onIndexChange={setIndex} open={open} onOpenChange={setOpen} />
        </>
      );
    }
    still(<Controlled />);
    expect(screen.getByRole("group", { name: "3 of 3" })).toBeTruthy();
    await click(screen.getByRole("button", { name: "Next announcement" }));
    await waitFor(() => expect(screen.getByRole("group", { name: "1 of 3" })).toBeTruthy());
    await click(screen.getByRole("button", { name: "Dismiss" }));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Announcements" })).toBeNull());
    await click(screen.getByRole("button", { name: "Show the bar" }));
    expect(screen.getByRole("region", { name: "Announcements" })).toBeTruthy();
  });
});

describe("Countdown", () => {
  it("speaks the time left, then turns to its finished label and fires onComplete once", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let now = Date.UTC(2026, 11, 13, 9, 0, 0);
    const target = now + 2 * 86_400_000 + 3 * 3_600_000 + 500;
    const onComplete = vi.fn();
    const { container } = still(<Countdown target={target} clock={() => now} label="Keynote starts in" onComplete={onComplete} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    const timer = screen.getByRole("timer", { name: "Keynote starts in" });
    expect(timer.textContent).toContain("2 days, 3 hours");
    now = target + 10;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(timer.getAttribute("data-complete")).toBe("true");
    expect(timer.textContent).toContain("Live now");
    expect(onComplete).toHaveBeenCalledTimes(1);
    // axe waits on real timers.
    vi.useRealTimers();
    expect(await violations(container)).toEqual([]);
  });

  it("never fires onComplete for a moment that passed before it mounted", async () => {
    const onComplete = vi.fn();
    still(<Countdown target="2020-01-01T00:00:00Z" variant="compact" label="Sale ends in" completeLabel="Sale ended" onComplete={onComplete} />);
    await waitFor(() => expect(screen.getByRole("timer", { name: "Sale ends in" }).textContent).toContain("Sale ended"));
    expect(onComplete).not.toHaveBeenCalled();
  });
});
