// Feedback and marketing: the words a component writes itself can be replaced, a caller's ref reaches the root while
// the component keeps working, and the sign-up forms post like real forms: to a URL, to a React action or through a
// handler, with the server's message, a reset and a done state.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { createRef, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AlertBanner,
  AnnouncementPill,
  ChangelogEntry,
  CookieConsent,
  CopyPromptBox,
  Countdown,
  CtaBanner,
  DateChip,
  EmptyState,
  FeatureTabs,
  FeedbackWidget,
  NotificationCenterPanel,
  Progress,
  TestimonialWall,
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
} from "@kilnui/react/porcelain";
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
    const up = screen.getByText("+6,5 %").parentElement!;
    expect(up.className).toContain("text-positive-ink");
    expect(screen.getByText("-20 %").parentElement!.className).toContain("text-positive-ink");
    expect(screen.getByText("-4 %").parentElement!.className).toContain("text-critical-ink");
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

describe("Countdown and Date chip", () => {
  it("count down in the given locale and words", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const now = Date.UTC(2026, 11, 13, 9, 0, 0);
    const target = now + 2 * 86_400_000 + 3 * 3_600_000 + 500;
    still(
      <Countdown
        target={target}
        clock={() => now}
        locale="ar-EG"
        labels={{ label: "Der Ofen öffnet in", dayOther: "{count} Tage", hourOther: "{count} Stunden", minuteOther: "{count} Minuten", separator: " und " }}
      />,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    vi.useRealTimers();
    const timer = screen.getByRole("timer", { name: "Der Ofen öffnet in" });
    // Arabic-Indic digits, from Intl, and the replaced words.
    expect(timer.textContent).toContain("٠٢");
    expect(timer.textContent).toContain("٢ Tage");
    expect(timer.textContent).toContain("٣ Stunden");
  });

  it("render the same HTML on the server whatever the server's clock says", () => {
    const html = () => renderToString(<Countdown target="2027-03-01T06:00:00Z" />);
    const spy = vi.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 0, 1));
    const first = html();
    spy.mockReturnValue(Date.UTC(2026, 5, 1));
    const second = html();
    spy.mockRestore();
    expect(first).toBe(second);
    const chip = () => renderToString(<DateChip date="2027-03-01" />);
    expect(chip()).toBe(chip());
  });

  it("take every word of a date chip from labels, with the locale's plural rules", () => {
    still(
      <div>
        <div data-testid="german">
        <DateChip date="2026-12-15" now="2026-12-13" dueSoonDays={3} locale="de-DE" labels={{ inDaysOther: "In {count} Tagen", spokenInDaysOther: "{label} in {count} Tagen, {date}", due: "Fällig" }} />
        <DateChip date="2026-12-10" now="2026-12-13" locale="de-DE" labels={{ due: "Fällig", late: "{date} · {count} T. zu spät", spokenLateOther: "Überfällig: {label} {date}, {count} Tage zu spät" }} />
        </div>
        <DateChip date="2026-12-10" now="2026-12-13" labels={{ prefixOverdue: "Überfällig: " }}>
          Brot abholen
        </DateChip>
      </div>,
    );
    expect(screen.getByText("In 2 Tagen")).toBeTruthy();
    expect(screen.getByText(/T\. zu spät/)).toBeTruthy();
    expect(screen.getByText("Überfällig:", { normalizer: (t) => t.trim() })).toBeTruthy();
    expect(screen.getByTestId("german").textContent).not.toMatch(/Due|Overdue|days/);
  });
});

describe("Every word replaceable, every root open to native props", () => {
  it("formats the percent of a progress bar in its locale", () => {
    still(<Progress value={40} locale="de-DE" label="Teig geht auf" />);
    expect(screen.getByRole("progressbar", { name: "Teig geht auf" }).textContent).toContain("40\u00a0%");
  });

  it("names the notification panel, its views and its counts from labels", () => {
    still(
      <NotificationCenterPanel
        labels={{ title: "Bestellungen", summaryOther: "{count} neue Bestellungen", all: "Alle", unread: "Ungelesen", markAllRead: "Alle gelesen" }}
        defaultNotifications={[
          { id: "a", title: "Bestellung 118", time: "2 Min." },
          { id: "b", title: "Bestellung 119", time: "5 Min." },
        ]}
      />,
    );
    expect(screen.getByRole("region", { name: "Bestellungen" })).toBeTruthy();
    expect(screen.getByText("2 neue Bestellungen")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Alle gelesen/ })).toBeTruthy();
    expect(screen.getByText("Ungelesen")).toBeTruthy();
  });

  it("takes the changelog's tags and toggle, and the copy box's words, from labels", () => {
    still(
      <div>
        <ChangelogEntry version="Frühling" date="6. März" title="Neue Brote" changes={[{ kind: "new", text: "Roggen" }]} details={<p>Mehr</p>} labels={{ new: "Neu", readMore: "Mehr lesen" }} />
        <CopyPromptBox prompt="Hallo" labels={{ label: "Kopieren Sie das:", copy: "Kopieren" }} />
      </div>,
    );
    expect(screen.getByText("Neu")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Mehr lesen/ })).toBeTruthy();
    expect(screen.getByText("Kopieren Sie das:")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Kopieren" })).toBeTruthy();
  });

  it("passes id, style, data attributes, refs and handlers to the root", () => {
    const refs = { banner: createRef<HTMLDivElement>(), wall: createRef<HTMLElement>(), pill: createRef<HTMLElement>() };
    const onKeyDown = vi.fn();
    const native = (id: string) => ({ id, "data-test": id, style: { marginTop: 3 } });
    still(
      <div>
        <AlertBanner {...native("banner")} ref={refs.banner} title="Ofen ist heiß" />
        <EmptyState {...native("empty")} title="Noch keine Bestellungen" />
        <CtaBanner {...native("cta")} title="Bestellen" primary={{ label: "Los" }} />
        <FeatureTabs {...native("tabs")} onKeyDown={onKeyDown} autoPlay={false} items={[{ id: "a", title: "A", preview: "a" }, { id: "b", title: "B", preview: "b" }]} />
        <TestimonialWall {...native("wall")} ref={refs.wall} paused quotes={[{ quote: "Gut", name: "Ada" }]} labels={{ region: "Stimmen" }} />
        <AnnouncementPill {...native("pill")} ref={refs.pill} labels={{ tag: "Neu" }}>Online-Laden</AnnouncementPill>
        <ChangelogEntry {...native("log")} version="1" date="heute" title="T" />
        <CopyPromptBox {...native("copy")} prompt="p" />
      </div>,
    );
    for (const id of ["banner", "empty", "cta", "tabs", "wall", "pill", "log", "copy"]) {
      const el = document.getElementById(id);
      expect(el, id).toBeTruthy();
      expect(el!.dataset.test).toBe(id);
      expect(el!.style.marginTop).toBe("3px");
    }
    expect(refs.banner.current?.id).toBe("banner");
    expect(refs.wall.current?.id).toBe("wall");
    expect(refs.pill.current?.id).toBe("pill");
    expect(screen.getByRole("region", { name: "Stimmen" })).toBeTruthy();
    expect(screen.getAllByText("Neu").length).toBeGreaterThan(0);
    fireEvent.keyDown(screen.getByRole("tab", { name: "A" }), { key: "ArrowDown" });
    expect(onKeyDown).toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: "B" }).getAttribute("aria-selected")).toBe("true");
  });
});

describe("Cookie consent", () => {
  it("sends each choice to the server first, keeps the bar open with its error, and says when it is saved", async () => {
    let fail = true;
    const sent: [string, string[]][] = [];
    const action = vi.fn(async (data: FormData) => {
      sent.push([String(data.get("choice")), data.getAll("consent").map(String)]);
      if (fail) throw new Error("The shop is offline. Try again in a minute.");
    });
    const onValueChange = vi.fn();
    still(<CookieConsent strategy="absolute" action={action} onValueChange={onValueChange} />);
    const bar = await screen.findByRole("region", { name: "Cookie consent" });
    fireEvent.click(within(bar).getByRole("button", { name: "Reject all" }));
    expect(await within(bar).findByRole("alert")).toHaveProperty("textContent", "The shop is offline. Try again in a minute.");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(sent[0]).toEqual(["reject-all", ["necessary"]]);
    fail = false;
    fireEvent.click(within(bar).getByRole("button", { name: "Accept all" }));
    await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
    expect(sent[1]).toEqual(["accept-all", ["necessary", "preferences", "analytics", "marketing"]]);
    expect(screen.getByRole("status").textContent).toBe("Cookie choices saved");
    await waitFor(() => expect(screen.queryByRole("region", { name: "Cookie consent" })).toBeNull());
  });
});
