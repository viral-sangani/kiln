// Feedback and marketing: the words a component writes itself can be replaced, a caller's ref reaches the root while
// the component keeps working, and the sign-up forms post like real forms: to a URL, to a React action or through a
// handler, with the server's message, a reset and a done state.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { createRef, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CookieConsent,
  FeedbackWidget,
  NewsletterSignup,
  NotificationStack,
  OnboardingChecklist,
  PullToRefresh,
  ReactionPicker,
  Reactions,
  StatsBand,
  StickySignup,
  Toaster,
  WaitlistForm,
  toast,
} from "@kiln/ui/porcelain";
import { violations } from "./axe";

const still = (children: ReactNode) => render(<MotionConfig reducedMotion="always">{children}</MotionConfig>);
const wait = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));
const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });

describe("Toast", () => {
  afterEach(async () => {
    act(() => toast.dismiss());
    await wait(300);
  });

  it("takes its words from labels: the region, the close button and what is read out", async () => {
    still(<Toaster labels={{ region: "Meldungen", dismiss: "Schließen", success: "Erledigt", danger: "Fehler" }} />);
    act(() => {
      toast.success("Bestellung gespeichert");
    });
    const region = screen.getByRole("region", { name: "Meldungen (F8)" });
    expect(within(region).getByRole("button", { name: "Schließen" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Erledigt: Bestellung gespeichert");
    act(() => {
      toast.error("Zahlung fehlgeschlagen");
    });
    expect(screen.getByRole("alert").textContent).toBe("Fehler: Zahlung fehlgeschlagen");
  });

  it("reads each of several toasts once, even as they update one another's places", async () => {
    still(<Toaster />);
    act(() => {
      toast("Rye loaf added to your basket");
      toast("Two croissants added to your basket");
      toast("Pickup set for Saturday at 9:00");
    });
    const lines = () => Array.from(screen.getByRole("status").querySelectorAll("p")).map((p) => p.textContent);
    expect(lines()).toEqual(["Notice: Rye loaf added to your basket", "Notice: Two croissants added to your basket", "Notice: Pickup set for Saturday at 9:00"]);
    // The stack moving them around reads nothing again.
    fireEvent.pointerEnter(screen.getByRole("list"), { pointerType: "mouse" });
    fireEvent.pointerLeave(screen.getByRole("list"), { pointerType: "mouse" });
    expect(lines()).toHaveLength(3);
  });

  it("holds its timer while focus is in the stack, and lets it run once focus leaves", async () => {
    still(
      <>
        <button type="button">Elsewhere</button>
        <Toaster duration={300} />
      </>,
    );
    act(() => {
      toast("Order sent to the bakery");
    });
    const item = screen.getByRole("listitem");
    act(() => item.focus());
    await wait(700);
    expect(screen.queryByRole("listitem")).not.toBeNull();
    act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());
    await wait(700);
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("wraps a long word instead of running out of the toast", () => {
    still(<Toaster />);
    act(() => {
      toast("Copied", { description: "https://bakery.example/orders/2026-12-27/pickup-confirmation-for-saturday-morning" });
    });
    const description = within(screen.getByRole("listitem")).getByText(/pickup-confirmation/);
    expect(description.className).toContain("[overflow-wrap:anywhere]");
  });
});

describe("A caller's ref", () => {
  it("reaches Cookie consent's root, which still lays itself out", () => {
    const ref = createRef<HTMLDivElement>();
    still(<CookieConsent ref={ref} strategy="absolute" />);
    expect(ref.current?.dataset.position).toBe("bottom");
  });

  it("reaches Feedback widget's root, and a press outside still closes it", async () => {
    const ref = createRef<HTMLDivElement>();
    still(<FeedbackWidget ref={ref} defaultOpen strategy="absolute" />);
    expect(ref.current?.contains(screen.getByRole("dialog"))).toBe(true);
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("reaches Notification stack's section, and Escape still folds it", () => {
    const ref = createRef<HTMLElement>();
    const onExpandedChange = vi.fn();
    still(<NotificationStack ref={ref} defaultExpanded onExpandedChange={onExpandedChange} items={[{ id: "a", title: "Order 118 is ready for pickup" }]} />);
    expect(ref.current).toBe(screen.getByRole("region", { name: "Notifications" }));
    fireEvent.keyDown(screen.getByRole("button", { expanded: true }), { key: "Escape" });
    expect(onExpandedChange).toHaveBeenCalledWith(false);
  });

  it("reaches Onboarding checklist's section, which still moves focus to the next step", async () => {
    const ref = createRef<HTMLElement>();
    still(
      <OnboardingChecklist
        ref={ref}
        title="Open the online shop"
        steps={[
          { id: "menu", title: "Add this week's loaves" },
          { id: "pickup", title: "Set pickup times" },
        ]}
      />,
    );
    expect(ref.current).toBe(screen.getByRole("region", { name: "Open the online shop" }));
    const check = screen.getAllByRole("checkbox")[0]!;
    act(() => check.focus());
    fireEvent.click(check);
    await waitFor(() => expect(document.activeElement?.textContent).toContain("Set pickup times"));
  });

  it("reaches Pull to refresh's scroller, and its Refresh button still runs", async () => {
    const ref = createRef<HTMLElement>();
    const onRefresh = vi.fn(() => Promise.resolve());
    still(
      <PullToRefresh ref={ref} onRefresh={onRefresh} labels={{ refresh: "Neu laden", region: "Bestellungen" }}>
        <p>Today's orders</p>
      </PullToRefresh>,
    );
    expect(ref.current).toBe(screen.getByRole("region", { name: "Bestellungen" }));
    fireEvent.click(screen.getByRole("button", { name: "Neu laden" }));
    await waitFor(() => expect(onRefresh).toHaveBeenCalledOnce());
  });

  it("reaches Reaction picker's button, which still opens its tray", () => {
    const ref = createRef<HTMLButtonElement>();
    still(<ReactionPicker ref={ref} />);
    expect(ref.current).toBe(screen.getByRole("button", { name: "Add reaction" }));
    fireEvent.click(ref.current!);
    expect(screen.getByRole("toolbar", { name: "Reactions" })).toBeTruthy();
  });
});

describe("Reactions and Reaction picker", () => {
  it("count in the given locale and take their words from labels", () => {
    still(
      <>
        <ReactionPicker count={1283} locale="de-DE" labels={{ add: "Reagieren", countOther: "{count} Reaktionen" }} />
        <Reactions defaultValue={[{ id: "love", count: 1284, reacted: true }]} locale="de-DE" labels={{ group: "Reaktionen", pillOther: "{reaction}: {count}", yours: " (mit dir)" }} />
      </>,
    );
    const picker = screen.getByRole("button", { name: "Reagieren" });
    expect(picker.textContent).toContain("1.283");
    expect(document.getElementById(picker.getAttribute("aria-describedby")!)?.textContent).toBe("1.283 Reaktionen");
    const bar = screen.getByRole("group", { name: "Reaktionen" });
    expect(within(bar).getByRole("button", { name: "Love: 1.284 (mit dir)" })).toBeTruthy();
  });
});

describe("Stats band", () => {
  it("folds in the metric strip: a compact row with change lines, green or red by which way is good", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = still(
      <StatsBand
        ref={ref}
        variant="strip"
        aria-label="This week at the bakery"
        locale="de-DE"
        stats={[
          { value: 1140, label: "Loaves baked", delta: 6.5, comparison: "vs last week" },
          { value: 4, suffix: " min", label: "Wait at the counter", delta: -20, goodDirection: "down" },
          { value: 318, label: "Pre-orders", delta: -4 },
        ]}
      />,
    );
    expect(ref.current).toBe(screen.getByRole("region", { name: "This week at the bakery" }));
    expect(container.textContent).toContain("1.140");
    const up = screen.getByText("+6,5 %");
    expect(up.className).toContain("text-positive-ink");
    expect(screen.getByText("-20 %").className).toContain("text-positive-ink");
    expect(screen.getByText("-4 %").className).toContain("text-critical-ink");
    expect(await violations(container)).toEqual([]);
  });
});

describe("Sign-up forms", () => {
  it("post to a URL like a plain form once the address checks out", () => {
    still(<NewsletterSignup action="/subscribe" />);
    const form = screen.getByRole("textbox", { name: "Email address" }).closest("form")!;
    expect(form.getAttribute("action")).toBe("/subscribe");
    expect(form.getAttribute("method")).toBe("post");
    const field = screen.getByRole("textbox", { name: "Email address" });
    expect(field.getAttribute("name")).toBe("email");

    // A wrong address stops the post and says why.
    type(field, "ines@");
    expect(fireEvent.submit(form)).toBe(false);
    expect(screen.getByRole("alert").textContent).toContain("looks incomplete");

    // A good one goes through to the browser.
    type(field, "ines@bakery.example");
    expect(fireEvent.submit(form)).toBe(true);
    expect(screen.getByRole("status").textContent).toBe("Sending");
  });

  it("send the form's data to a React action, then say they are done", async () => {
    const action = vi.fn(async (_data: FormData) => {});
    still(<NewsletterSignup action={action} labels={{ doneTitle: "Bis bald" }} />);
    type(screen.getByRole("textbox", { name: "Email address" }), "tomasz@bakery.example");
    fireEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Bis bald" })).toBeTruthy());
    expect(action.mock.calls[0]![0].get("email")).toBe("tomasz@bakery.example");
    expect(screen.getByRole("status").textContent).toContain("tomasz@bakery.example");
  });

  it("show a thrown error's message and keep the address for another try", async () => {
    const action = vi.fn(async () => {
      throw new Error("This address is already on our list.");
    });
    still(<WaitlistForm action={action} />);
    const field = screen.getByRole("textbox", { name: "Email address" });
    type(field, "ines@bakery.example");
    fireEvent.click(screen.getByRole("button", { name: "Join waitlist" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("This address is already on our list."));
    expect((field as HTMLInputElement).value).toBe("ines@bakery.example");
  });

  it("never fall back to a GET that would put the address in the URL", () => {
    still(
      <>
        <NewsletterSignup title="With a handler" onSubscribe={() => undefined} />
        <WaitlistForm title="With nowhere to send" />
      </>,
    );
    const [withHandler, nowhere] = screen.getAllByRole("textbox", { name: "Email address" }).map((field) => (field as HTMLInputElement).form!);
    expect(withHandler!.getAttribute("method")).toBe("post");
    type(screen.getAllByRole("textbox", { name: "Email address" })[1]!, "ines@bakery.example");
    expect(fireEvent.submit(nowhere!)).toBe(false);
  });

  it("show a message from the server until the field is edited", async () => {
    still(<StickySignup open error="We only deliver within the village for now." />);
    expect(screen.getByRole("alert").textContent).toBe("We only deliver within the village for now.");
    type(screen.getByRole("textbox", { name: "Email address" }), "a");
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("go back to empty and idle when the form is reset", async () => {
    still(<NewsletterSignup error="Try again later." />);
    const field = screen.getByRole("textbox", { name: "Email address" }) as HTMLInputElement;
    type(field, "ines@bakery.example");
    act(() => field.form!.reset());
    expect(field.value).toBe("");
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("start done on the page a server answers with", async () => {
    const { container } = still(<NewsletterSignup defaultStatus="done" defaultValue="ines@bakery.example" />);
    expect(screen.getByRole("heading", { name: "Check your inbox" })).toBeTruthy();
    expect(container.textContent).toContain("ines@bakery.example");
    expect(await violations(container)).toEqual([]);
  });

  it("show no made-up count, names or share link by default", async () => {
    const onJoin = vi.fn(() => Promise.resolve());
    still(<WaitlistForm onJoin={onJoin} />);
    expect(screen.queryByText(/already waiting/)).toBeNull();
    type(screen.getByRole("textbox", { name: "Email address" }), "ines@bakery.example");
    fireEvent.click(screen.getByRole("button", { name: "Join waitlist" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "You're on the list" })).toBeTruthy());
    expect(screen.queryByRole("textbox", { name: "Your share link" })).toBeNull();
  });

  it("count the waiting list in the given locale", () => {
    still(<WaitlistForm count={1283} locale="de-DE" onJoin={() => undefined} />);
    expect(screen.getByText(/already waiting/).textContent).toBe("1.283 people are already waiting");
  });

  it("let Feedback widget post its message as a form", async () => {
    const action = vi.fn(async (_data: FormData) => {});
    still(<FeedbackWidget defaultOpen strategy="absolute" action={action} />);
    const field = await screen.findByRole("textbox", { name: "Help us improve" });
    expect(field.getAttribute("name")).toBe("message");
    type(field, "The rye sold out before nine.");
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(action.mock.calls[0]![0].get("message")).toBe("The rye sold out before nine.");
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Thanks"));
  });
});
