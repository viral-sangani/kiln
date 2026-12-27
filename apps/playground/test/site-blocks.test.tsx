// The site blocks ported from Arc: Site header, Site footer, Hero section, Page header and Contact section.
// Each one's behaviour (panels and keys, tabs, condensing, forms, channels), with axe on the states the
// demos never reach.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { createRef, type MouseEvent, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ContactSection,
  HeroSection,
  HeroSectionWindow,
  PageHeader,
  SiteFooter,
  SiteHeader,
  type ContactSectionChannel,
  type ContactSectionLabels,
  type SiteFooterColumn,
  type SiteHeaderItem,
} from "@kilnui/react/porcelain/blocks";
import { violations } from "./axe";

function mount(ui: ReactNode) {
  return render(
    <MotionConfig reducedMotion="always">
      <main>{ui}</main>
    </MotionConfig>,
  );
}

/** Lets promises, effects, animation frames and reduced-motion exits settle. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));

const press = async (key: string, target: Element = document.activeElement ?? document.body, init: Partial<KeyboardEventInit> = {}) => {
  await act(async () => {
    fireEvent.keyDown(target, { key, ...init });
  });
};

const click = async (target: Element) => {
  await act(async () => {
    fireEvent.click(target);
  });
};

/** Fields repeat their message in a live region, so a message is found twice. */
const shows = (text: string) => screen.queryAllByText(text).length > 0;

/** Hash links would make jsdom try to navigate; the tests stop them the way an app's router would. */
const stay = (_: unknown, event: MouseEvent<HTMLElement>) => event.preventDefault();

afterEach(() => {
  vi.restoreAllMocks();
});

/* Site header ------------------------------------------------------------------------------------ */

const ITEMS: SiteHeaderItem[] = [
  {
    value: "product",
    label: "Product",
    links: [
      { label: "Planner", description: "Plan the week", href: "#planner" },
      { label: "Inbox", description: "Every request in one place", href: "#inbox" },
    ],
    feature: { title: "What's new in 3.2", href: "#changelog" },
  },
  { value: "resources", label: "Resources", links: [{ label: "Docs", href: "#docs" }, { label: "Guides", href: "#guides" }] },
  { value: "pricing", label: "Pricing", href: "#pricing" },
];

function header(props: Partial<Parameters<typeof SiteHeader>[0]> = {}) {
  return mount(
    <SiteHeader brand={{ name: "Fieldnote", href: "#home" }} items={ITEMS} onNavigate={stay} primaryAction={{ label: "Start free" }} secondaryAction={{ label: "Sign in" }} {...props} />,
  );
}

describe("Site header", () => {
  it("hands its root to a caller's ref and still knows a press inside it from one outside", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = header({ ref, id: "top" });
    expect(ref.current).toBe(container.querySelector("header#top"));
    const product = screen.getByRole("button", { name: "Product" });
    await click(product);
    const panel = screen.getByRole("region", { name: "Product" });
    await act(async () => {
      fireEvent.pointerDown(panel);
    });
    expect(product.getAttribute("aria-expanded")).toBe("true");
    await act(async () => {
      fireEvent.pointerDown(document.body);
    });
    expect(product.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens a panel on click, follows ← and → across items, and Escape closes it back onto the trigger", async () => {
    const { container } = header();
    const product = screen.getByRole("button", { name: "Product" });
    await click(product);
    expect(product.getAttribute("aria-expanded")).toBe("true");
    const panel = screen.getByRole("region", { name: "Product" });
    expect(product.getAttribute("aria-controls")).toBe(panel.id);
    expect(within(panel).getByRole("link", { name: /Planner/ })).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    product.focus();
    await press("ArrowRight");
    const resources = screen.getByRole("button", { name: "Resources" });
    expect(document.activeElement).toBe(resources);
    expect(screen.getByRole("region", { name: "Resources" })).toBeTruthy();
    // Landing on a plain link closes the panel.
    await press("ArrowRight");
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Pricing" }));
    expect(screen.queryByRole("region")).toBeNull();

    await press("ArrowLeft");
    await click(resources);
    await press("Escape", resources);
    await settle();
    expect(screen.queryByRole("region")).toBeNull();
    expect(resources.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(resources);
  });

  it("↓ opens a panel onto its first link; ↑ ↓ Home and End move inside, and ↑ from the top closes it", async () => {
    header();
    const product = screen.getByRole("button", { name: "Product" });
    product.focus();
    await press("ArrowDown");
    await settle();
    const panel = screen.getByRole("region", { name: "Product" });
    const links = within(panel).getAllByRole("link");
    expect(links).toHaveLength(3);
    expect(document.activeElement).toBe(links[0]);
    await press("ArrowDown");
    expect(document.activeElement).toBe(links[1]);
    await press("End");
    expect(document.activeElement).toBe(links[2]);
    await press("Home");
    expect(document.activeElement).toBe(links[0]);
    await press("ArrowUp");
    await settle();
    expect(screen.queryByRole("region")).toBeNull();
    expect(document.activeElement).toBe(product);
  });

  it("Tab runs from the trigger through the panel and on to the next item", async () => {
    header();
    const product = screen.getByRole("button", { name: "Product" });
    await click(product);
    product.focus();
    await press("Tab");
    const links = within(screen.getByRole("region", { name: "Product" })).getAllByRole("link");
    expect(document.activeElement).toBe(links[0]);
    await press("Tab", links[0], { shiftKey: true });
    expect(document.activeElement).toBe(product);
    links[2]!.focus();
    await press("Tab");
    await settle();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Resources" }));
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("a press outside closes the panel", async () => {
    header();
    await click(screen.getByRole("button", { name: "Product" }));
    await act(async () => {
      fireEvent.pointerDown(document.body);
    });
    await settle();
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("marks the chosen section current, uncontrolled or controlled, and reports where to go", async () => {
    const onValueChange = vi.fn();
    const onNavigate = vi.fn(stay);
    const { unmount } = header({ onValueChange, onNavigate });
    await click(screen.getByRole("link", { name: "Pricing" }));
    expect(onValueChange).toHaveBeenLastCalledWith("pricing");
    expect(onNavigate.mock.calls.at(-1)?.[0]).toEqual({ label: "Pricing", href: "#pricing", section: "pricing" });
    expect(screen.getByRole("link", { name: "Pricing" }).getAttribute("aria-current")).toBe("page");

    await click(screen.getByRole("button", { name: "Product" }));
    await click(screen.getByRole("link", { name: /Inbox/ }));
    await settle();
    expect(onValueChange).toHaveBeenLastCalledWith("product");
    expect(onNavigate.mock.calls.at(-1)?.[0]).toEqual({ label: "Inbox", href: "#inbox", section: "product" });
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getByRole("link", { name: "Pricing" }).getAttribute("aria-current")).toBeNull();
    unmount();

    // Controlled: the header asks, and shows what it's told.
    header({ value: "pricing", onValueChange });
    await click(screen.getByRole("button", { name: "Product" }));
    await click(screen.getByRole("link", { name: /Planner/ }));
    expect(onValueChange).toHaveBeenLastCalledWith("product");
    expect(screen.getByRole("link", { name: "Pricing" }).getAttribute("aria-current")).toBe("page");
  });

  it("on a narrow page, the menu button opens a sheet with groups, and Escape closes it onto the button", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 390, height: 64, top: 0, left: 0, right: 390, bottom: 64, x: 0, y: 0, toJSON: () => ({}) });
    const { container } = header();
    await settle();
    const toggle = screen.getByRole("button", { name: "Open menu" });
    await click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.getAttribute("aria-label")).toBe("Close menu");
    const sheet = document.getElementById(toggle.getAttribute("aria-controls")!)!;
    const group = within(sheet).getByRole("button", { name: "Product" });
    await click(group);
    expect(group.getAttribute("aria-expanded")).toBe("true");
    expect(within(sheet).getByRole("link", { name: /Inbox/ })).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    within(sheet).getByRole("link", { name: /Inbox/ }).focus();
    await press("Escape");
    await settle();
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  });
});

/* Site footer ------------------------------------------------------------------------------------ */

const COLUMNS: SiteFooterColumn[] = [
  { title: "Product", links: [{ label: "Planner", href: "#planner" }, { label: "Pricing", href: "#pricing" }] },
  { title: "Company", links: [{ label: "About", href: "#about" }, { label: "Careers", href: "#careers" }] },
];

describe("Site footer", () => {
  it("writes the year it is given, and never reads the clock for one", () => {
    const now = vi.spyOn(Date.prototype, "getFullYear");
    const { unmount } = mount(<SiteFooter brand={{ name: "Fieldnote" }} columns={COLUMNS} onNavigate={stay} />);
    expect(now).not.toHaveBeenCalled();
    expect(shows("© Fieldnote")).toBe(true);
    unmount();
    mount(<SiteFooter brand={{ name: "Fieldnote" }} columns={COLUMNS} year={2026} onNavigate={stay} />);
    expect(shows("© 2026 Fieldnote")).toBe(true);
    now.mockRestore();
  });

  it("checks the newsletter address, then confirms it", async () => {
    const onSubscribe = vi.fn(() => Promise.resolve());
    const { container } = mount(
      <SiteFooter
        brand={{ name: "Fieldnote" }}
        columns={COLUMNS}
        legal={[{ label: "Privacy", href: "#privacy" }]}
        newsletter={{ title: "Monthly notes", description: "One email a month.", onSubscribe }}
        year={2026}
        onNavigate={stay}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Email address" });
    const subscribe = screen.getByRole("button", { name: "Subscribe" });
    await click(subscribe);
    expect(shows("Enter your email address")).toBe(true);
    await act(async () => {
      fireEvent.change(input, { target: { value: "ada@" } });
    });
    expect(shows("That email doesn't look right")).toBe(true);
    expect(onSubscribe).not.toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);

    await act(async () => {
      fireEvent.change(input, { target: { value: "ada@example.com" } });
    });
    await click(subscribe);
    await settle();
    expect(onSubscribe).toHaveBeenCalledWith("ada@example.com");
    // Shown as the field's hint, and announced once: the field's own live region speaks only for errors.
    expect(screen.getByText("Check ada@example.com to confirm", { selector: "[role=status]" })).toBeTruthy();
    expect(screen.getAllByText("Check ada@example.com to confirm")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Subscribed" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("keeps the address and says so when subscribing fails", async () => {
    mount(<SiteFooter brand={{ name: "Fieldnote" }} newsletter={{ title: "Monthly notes", onSubscribe: () => Promise.reject(new Error("offline")) }} />);
    const input = screen.getByRole("textbox", { name: "Email address" });
    await act(async () => {
      fireEvent.change(input, { target: { value: "ada@example.com" } });
    });
    await click(screen.getByRole("button", { name: "Subscribe" }));
    await settle();
    expect(shows("We couldn't subscribe you. Try again in a moment")).toBe(true);
    expect((input as HTMLInputElement).value).toBe("ada@example.com");
    expect((input as HTMLInputElement).readOnly).toBe(false);
  });

  it("names its link lists and reports the link chosen", async () => {
    const onNavigate = vi.fn(stay);
    mount(<SiteFooter brand={{ name: "Fieldnote" }} columns={COLUMNS} legal={[{ label: "Privacy", href: "#privacy" }]} headingLevel={3} onNavigate={onNavigate} />);
    const nav = screen.getByRole("navigation", { name: "Footer" });
    expect(within(nav).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(["Product", "Company"]);
    await click(within(nav).getByRole("link", { name: "Careers" }));
    expect(onNavigate.mock.calls[0]?.[0]).toMatchObject({ label: "Careers", href: "#careers" });
    expect(within(screen.getByRole("list", { name: "Legal" })).getByRole("link", { name: "Privacy" })).toBeTruthy();
  });
});

/* Hero section ----------------------------------------------------------------------------------- */

describe("Hero section", () => {
  it("puts the title at the chosen level, actions as links or buttons, and a named window and logo row", async () => {
    const onDemo = vi.fn();
    const { container } = mount(
      <HeroSection
        variant="split"
        headingLevel={2}
        title="Plan the week before it plans you"
        description="One inbox for requests, notes and deadlines."
        primaryAction={{ label: "Start free trial", href: "#trial" }}
        secondaryAction={{ label: "Book a demo", onClick: onDemo }}
        install={{ command: "pnpm add @fieldnote/sdk" }}
        logos={[{ name: "Kestrel" }, { name: "Juniper" }]}
        logosLabel="Teams planning with Fieldnote"
        media={<HeroSectionWindow url="app.fieldnote.example" label="The Fieldnote inbox" />}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Plan the week before it plans you" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Start free trial/ }).getAttribute("href")).toBe("#trial");
    await click(screen.getByRole("button", { name: "Book a demo" }));
    expect(onDemo).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Copy install command" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "The Fieldnote inbox" })).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Teams planning with Fieldnote" })).getAllByRole("listitem")).toHaveLength(2);
    expect(await violations(container)).toEqual([]);
  });
});

/* Page header ------------------------------------------------------------------------------------ */

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "issues", label: "Issues", count: 8 },
  { value: "files", label: "Files" },
];

function pageHeader(props: Partial<Parameters<typeof PageHeader>[0]> = {}) {
  return mount(
    <PageHeader
      breadcrumbs={[{ label: "Projects", href: "#projects" }, { label: "Checkout redesign" }]}
      title="Checkout redesign"
      description="Fewer steps between the cart and the receipt."
      actions={[{ id: "follow", label: "Follow" }, { id: "share", label: "Share" }]}
      menu={[{ id: "copy", label: "Copy link" }, { id: "archive", label: "Archive", tone: "danger" }]}
      primaryAction={{ id: "new", label: "New issue" }}
      tabs={TABS}
      defaultValue="issues"
      {...props}
    >
      {(value) => <p>Showing {value}</p>}
    </PageHeader>,
  );
}

describe("Page header", () => {
  it("switches its body with the tabs, uncontrolled or controlled", async () => {
    const onValueChange = vi.fn();
    const { unmount } = pageHeader({ onValueChange });
    expect(screen.getByRole("tabpanel", { name: "Issues" }).textContent).toBe("Showing issues");
    await click(screen.getByRole("tab", { name: /Files/ }));
    await settle();
    expect(onValueChange).toHaveBeenLastCalledWith("files");
    expect(screen.getByRole("tab", { name: /Files/ }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel", { name: "Files" }).textContent).toBe("Showing files");
    unmount();

    pageHeader({ value: "overview", onValueChange });
    await click(screen.getByRole("tab", { name: /Issues/ }));
    await settle();
    expect(onValueChange).toHaveBeenLastCalledWith("issues");
    expect(screen.getByRole("tabpanel", { name: "Overview" }).textContent).toBe("Showing overview");
  });

  it("condenses once its body scrolls: the breadcrumbs give way to a back-to-top title that focuses the heading", async () => {
    const { container } = pageHeader();
    const compact = screen.getByRole("button", { name: "Checkout redesign, back to top" });
    expect(compact.inert).toBe(true);
    const body = screen.getByRole("tabpanel");
    Object.defineProperty(body, "scrollTop", { configurable: true, value: 40 });
    await act(async () => {
      fireEvent.scroll(body);
    });
    expect(compact.inert).toBe(false);
    expect(screen.getByRole("navigation", { name: /breadcrumb/i }).closest("[inert]")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    await click(compact);
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Checkout redesign" }));
    // Back near the top it expands again, past the release point rather than the threshold.
    Object.defineProperty(body, "scrollTop", { configurable: true, value: 10 });
    await act(async () => {
      fireEvent.scroll(body);
    });
    expect(compact.inert).toBe(false);
    Object.defineProperty(body, "scrollTop", { configurable: true, value: 0 });
    await act(async () => {
      fireEvent.scroll(body);
    });
    expect(compact.inert).toBe(true);
  });

  it("does not condense when told not to", async () => {
    pageHeader({ condense: false });
    const body = screen.getByRole("tabpanel");
    Object.defineProperty(body, "scrollTop", { configurable: true, value: 400 });
    await act(async () => {
      fireEvent.scroll(body);
    });
    expect(screen.getByRole("button", { name: "Checkout redesign, back to top" }).inert).toBe(true);
  });

  it("folds its actions into the More actions menu when the bar runs out of room", async () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(150);
    const onFollow = vi.fn();
    const { container } = pageHeader({ actions: [{ id: "follow", label: "Follow", onSelect: onFollow }, { id: "share", label: "Share" }] });
    await settle();
    expect(screen.getByRole("button", { name: "Follow" }).closest("[inert]")).toBeTruthy();
    await click(screen.getByRole("button", { name: "More actions" }));
    await settle();
    const menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Follow", "Share", "Copy link", "Archive"]);
    expect(await violations(container)).toEqual([]);
    await click(within(menu).getByRole("menuitem", { name: "Follow" }));
    expect(onFollow).toHaveBeenCalledTimes(1);
  });
});

/* Contact section -------------------------------------------------------------------------------- */

const CHANNELS: ContactSectionChannel[] = [
  { value: "chat", label: "Chat with support", meta: "Replies in minutes", detail: <p>Start a chat from the app.</p> },
  { value: "email", label: "Email support", meta: "Replies within a day", detail: <p>Write to help@fieldnote.example.</p> },
  { value: "sales", label: "Talk to sales", meta: "Weekdays", detail: <p>Book a call with the team.</p> },
];

describe("Contact section", () => {
  const fill = async (name: string, email: string, message: string) => {
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: name } });
      fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: email } });
      fireEvent.change(screen.getByRole("textbox", { name: "Message" }), { target: { value: message } });
    });
  };

  it("checks the form, focusing the first field to fix", async () => {
    const onSubmit = vi.fn();
    const { container } = mount(<ContactSection title="Talk to our team" topics={["Sales", "Support"]} onSubmit={onSubmit} />);
    await click(screen.getByRole("button", { name: "Send message" }));
    expect(shows("Enter your name")).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Name" }));
    await fill("Ada Park", "ada@", "Too short");
    await click(screen.getByRole("button", { name: "Send message" }));
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Email" }));
    expect(shows("Add a little more detail, at least 20 characters")).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await violations(container)).toEqual([]);
  });

  it("sends a valid message, focuses the thanks, and starts over on the name field", async () => {
    const onSubmit = vi.fn(() => Promise.resolve());
    const { container } = mount(<ContactSection title="Talk to our team" topics={["Sales", "Support"]} onSubmit={onSubmit} />);
    await click(screen.getByRole("radio", { name: "Support" }));
    await fill("Ada Park", "ada@example.com", "Our calendar sync stopped on Friday afternoon.");
    await click(screen.getByRole("button", { name: "Send message" }));
    await settle();
    expect(onSubmit).toHaveBeenCalledWith({ name: "Ada Park", email: "ada@example.com", topic: "Support", message: "Our calendar sync stopped on Friday afternoon." });
    const thanks = screen.getByRole("heading", { name: "Thanks, Ada" });
    expect(document.activeElement).toBe(thanks);
    expect(screen.getByText(/We’ll reply to ada@example.com/)).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    await click(screen.getByRole("button", { name: "Send another message" }));
    await settle();
    const name = screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement;
    expect(name.value).toBe("");
    expect(document.activeElement).toBe(name);
  });

  it("keeps what was typed and raises an alert when sending fails", async () => {
    const { container } = mount(<ContactSection title="Talk to our team" onSubmit={() => Promise.reject(new Error("offline"))} />);
    await fill("Ada Park", "ada@example.com", "Our calendar sync stopped on Friday afternoon.");
    await click(screen.getByRole("button", { name: "Send message" }));
    await settle();
    expect(screen.getByRole("alert").textContent).toMatch(/couldn't send your message/);
    expect((screen.getByRole("textbox", { name: "Message" }) as HTMLTextAreaElement).value).toBe("Our calendar sync stopped on Friday afternoon.");
    expect(await violations(container)).toEqual([]);
  });

  it("channels are a vertical tablist: arrows and Home and End choose, uncontrolled", async () => {
    const onChannelChange = vi.fn();
    const { container } = mount(<ContactSection variant="channels" title="Get help your way" channels={CHANNELS} onChannelChange={onChannelChange} />);
    const list = screen.getByRole("tablist", { name: "Ways to reach us" });
    expect(list.getAttribute("aria-orientation")).toBe("vertical");
    const tabs = within(list).getAllByRole("tab");
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
    tabs[0]!.focus();
    await press("ArrowDown");
    await settle();
    expect(document.activeElement).toBe(tabs[1]);
    expect(onChannelChange).toHaveBeenLastCalledWith("email");
    expect(tabs[1]!.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toContain("help@fieldnote.example");
    await press("End");
    await settle();
    expect(document.activeElement).toBe(tabs[2]);
    await press("ArrowDown");
    await settle();
    expect(document.activeElement).toBe(tabs[0]);
    await press("ArrowUp");
    await press("Home");
    await settle();
    expect(document.activeElement).toBe(tabs[0]);
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(tabs[0]!.id);
    expect(await violations(container)).toEqual([]);
  });

  it("channels follow their owner when controlled", async () => {
    const onChannelChange = vi.fn();
    mount(<ContactSection variant="channels" title="Get help your way" channels={CHANNELS} channel="sales" onChannelChange={onChannelChange} />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs[2]!.getAttribute("aria-selected")).toBe("true");
    await click(tabs[0]!);
    await settle();
    expect(onChannelChange).toHaveBeenCalledWith("chat");
    expect(tabs[2]!.getAttribute("aria-selected")).toBe("true");
  });

  it("offices show their local time and whether they're open, from a pinned now", async () => {
    const { container } = mount(
      <ContactSection
        variant="offices"
        title="Visit us"
        now={new Date("2026-12-14T17:30:00Z")}
        offices={[
          { city: "Portland", timeZone: "America/Los_Angeles", address: ["410 Alder Street", "Portland, OR 97204"] },
          { city: "Tokyo", timeZone: "Asia/Tokyo", address: ["1-2-3 Jingumae", "Shibuya, Tokyo"], hours: [10, 19] },
        ]}
      />,
    );
    await settle();
    const [portland, tokyo] = screen.getAllByRole("listitem");
    expect(portland!.textContent).toMatch(/9:30\sAM/u);
    expect(portland!.textContent).toContain("Open until 6pm");
    expect(tokyo!.textContent).toContain("Closed now");
    expect(screen.getByRole("button", { name: "Copy the Tokyo address" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("takes every word through labels: the form, its messages, the thanks and the offices", async () => {
    const labels: ContactSectionLabels = {
      form: "Kontaktformular",
      name: "Ihr Name",
      email: "Ihre E-Mail",
      topic: "Thema",
      message: "Nachricht",
      send: "Nachricht senden",
      nameRequired: "Geben Sie Ihren Namen ein",
      emailRequired: "Geben Sie Ihre E-Mail ein",
      emailInvalid: "Eine Adresse wie name@beispiel.de",
      messageRequired: "Wie können wir helfen?",
      messageTooShort: "Etwas mehr bitte, mindestens {count} Zeichen",
      sendFailed: "Nicht gesendet. Prüfen Sie die Verbindung.",
      thanks: "Danke, {name}",
      onItsWay: "Unterwegs. Wir antworten an {email}.",
      sendAnother: "Noch eine Nachricht",
      copyDetail: "{label} kopieren",
      localTime: "Ortszeit",
      checkingHours: "Öffnungszeiten werden geprüft",
      openUntil: (time) => `Geöffnet bis ${time}`,
      closedNow: "Jetzt geschlossen",
      copyAddress: "Adresse kopieren",
      copyOfficeAddress: "Adresse in {city} kopieren",
      copyButton: { copy: "Kopieren" },
      textarea: { used: "Zeichen belegt" },
    };
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    const { container, unmount } = mount(
      <ContactSection title="Schreiben Sie uns" topics={["Vertrieb", "Hilfe"]} details={[{ label: "hallo@fieldnote.example", copyValue: "hallo@fieldnote.example" }]} onSubmit={onSubmit} labels={labels} />,
    );
    expect(screen.getByRole("form", { name: "Kontaktformular" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Thema" })).toBeTruthy();
    expect(shows("Thema")).toBe(true);
    expect(screen.getByRole("button", { name: "hallo@fieldnote.example kopieren" })).toBeTruthy();
    expect(container.textContent).toContain("Zeichen belegt");
    await click(screen.getByRole("button", { name: "Nachricht senden" }));
    for (const message of ["Geben Sie Ihren Namen ein", "Geben Sie Ihre E-Mail ein", "Wie können wir helfen?"]) expect(shows(message)).toBe(true);
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox", { name: "Ihr Name" }), { target: { value: "Ada Park" } });
      fireEvent.change(screen.getByRole("textbox", { name: "Ihre E-Mail" }), { target: { value: "ada@" } });
      fireEvent.change(screen.getByRole("textbox", { name: "Nachricht" }), { target: { value: "Zu kurz" } });
    });
    expect(shows("Eine Adresse wie name@beispiel.de")).toBe(true);
    expect(shows("Etwas mehr bitte, mindestens 20 Zeichen")).toBe(true);
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox", { name: "Ihre E-Mail" }), { target: { value: "ada@example.com" } });
      fireEvent.change(screen.getByRole("textbox", { name: "Nachricht" }), { target: { value: "Der Kalender synchronisiert seit Freitag nicht." } });
    });
    await click(screen.getByRole("button", { name: "Nachricht senden" }));
    await settle();
    expect(screen.getByRole("alert").textContent).toBe("Nicht gesendet. Prüfen Sie die Verbindung.");
    await click(screen.getByRole("button", { name: "Nachricht senden" }));
    await settle();
    expect(screen.getByRole("heading", { name: "Danke, Ada" })).toBeTruthy();
    expect(screen.getByText("Unterwegs. Wir antworten an ada@example.com.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Noch eine Nachricht" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
    unmount();

    const offices = mount(
      <ContactSection
        variant="offices"
        title="Besuchen Sie uns"
        locale="de-DE"
        now={new Date("2026-12-14T17:30:00Z")}
        offices={[
          { city: "Portland", timeZone: "America/Los_Angeles", address: ["410 Alder Street"] },
          { city: "Tokio", timeZone: "Asia/Tokyo", address: ["1-2-3 Jingumae"] },
        ]}
        labels={labels}
      />,
    );
    await settle();
    const [portland, tokyo] = screen.getAllByRole("listitem");
    expect(portland!.textContent).toContain("Ortszeit");
    expect(portland!.textContent).toContain("Geöffnet bis 18 Uhr");
    expect(tokyo!.textContent).toContain("Jetzt geschlossen");
    expect(within(tokyo!).getByRole("button", { name: "Adresse in Tokio kopieren" }).textContent).toContain("Adresse kopieren");
    expect(await violations(offices.container)).toEqual([]);
  });
});

/** Each label as ⟨key⟩, with the slots of the ones that hold a value, so a test sees which of its words show. */
const mark = (keys: string[], slots: Record<string, string> = {}) => Object.fromEntries(keys.map((k) => [k, slots[k] ? `⟨${k} ${slots[k]}⟩` : `⟨${k}⟩`]));
/** What a person reads or hears on the page: its text, and the names, tooltips and placeholders. */
const heard = () =>
  [document.body.textContent, ...Array.from(document.body.querySelectorAll("*"), (el) => ["aria-label", "title", "placeholder", "aria-valuetext"].map((a) => el.getAttribute(a) ?? "").join(" "))].join(" ");
/** The keys whose word is nowhere on the page. */
const unheard = (keys: string[]) => keys.filter((k) => !heard().includes(`⟨${k}`));

describe("Site blocks in another language", () => {
  it("Site header's menu button", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 390, height: 64, top: 0, left: 0, right: 390, bottom: 64, x: 0, y: 0, toJSON: () => ({}) });
    header({ labels: { openMenu: "⟨openMenu⟩", closeMenu: "⟨closeMenu⟩" } });
    await click(screen.getByRole("button", { name: "⟨openMenu⟩" }));
    expect(screen.getByRole("button", { name: "⟨closeMenu⟩" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("Site header's arrow keys follow the writing direction", async () => {
    const { container } = header();
    container.setAttribute("dir", "rtl");
    const product = screen.getByRole("button", { name: "Product" });
    product.focus();
    await press("ArrowLeft", product);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Resources" }));
  });

  it("Site footer, its links and its newsletter", async () => {
    const keys = ["opensInNewTab", "externalIconLink", "email", "emailRequired", "emailInvalid", "subscribeFailed", "subscribed", "confirm", "social", "footer", "legal"];
    const labels = mark(keys, { externalIconLink: "{label}", confirm: "{email}" });
    const columns = [{ title: "Product", links: [{ label: "Docs", href: "#docs", external: true }] }];
    const socials = [{ label: "GitHub", href: "#gh", external: true, icon: <svg /> }];
    const onSubscribe = vi.fn(() => Promise.resolve());
    const { unmount } = mount(<SiteFooter brand={{ name: "Fieldnote" }} columns={columns} socials={socials} legal={[{ label: "Privacy", href: "#p" }]} newsletter={{ onSubscribe }} onNavigate={stay} labels={labels} />);
    expect(screen.getByRole("navigation", { name: "⟨footer⟩" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "⟨legal⟩" })).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "⟨social⟩" })).getByRole("link", { name: "⟨externalIconLink GitHub⟩" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /^Docs\s*⟨opensInNewTab⟩$/ })).toBeTruthy();
    const input = screen.getByRole("textbox", { name: "⟨email⟩" });
    await click(screen.getByRole("button", { name: "Subscribe" }));
    expect(shows("⟨emailRequired⟩")).toBe(true);
    await act(async () => {
      fireEvent.change(input, { target: { value: "ada@" } });
    });
    expect(shows("⟨emailInvalid⟩")).toBe(true);
    await act(async () => {
      fireEvent.change(input, { target: { value: "ada@example.com" } });
    });
    await click(screen.getByRole("button", { name: "Subscribe" }));
    await settle();
    expect(screen.getByText("⟨confirm ada@example.com⟩", { selector: "[role=status]" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "⟨subscribed⟩" })).toBeTruthy();
    unmount();
    mount(<SiteFooter brand={{ name: "Fieldnote" }} newsletter={{ onSubscribe: () => Promise.reject(new Error("offline")) }} labels={labels} />);
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "ada@example.com" } });
    });
    await click(screen.getByRole("button", { name: "Subscribe" }));
    await settle();
    expect(shows("⟨subscribeFailed⟩")).toBe(true);
  });

  it("Hero section", () => {
    mount(
      <HeroSection
        title="Plan the week"
        primaryAction={{ label: "Docs", href: "#docs", external: true }}
        install={{ command: "pnpm add @fieldnote/sdk" }}
        logos={[{ name: "Kestrel" }]}
        labels={{ opensInNewTab: "⟨opensInNewTab⟩", copyInstall: "⟨copyInstall⟩", customers: "⟨customers⟩" }}
      />,
    );
    expect(screen.getByRole("link", { name: /^Docs\s*⟨opensInNewTab⟩$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "⟨copyInstall⟩" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "⟨customers⟩" })).toBeTruthy();
  });

  it("Page header, and its breadcrumbs' own words", () => {
    const labels = mark(["backToTop", "moreActions", "content"], { backToTop: "{title}", content: "{title}" });
    const crumbs = ["A", "B", "C", "D", "E", "F"].map((label) => ({ label, href: `#${label}` }));
    pageHeader({ tabs: undefined, breadcrumbs: crumbs, labels, breadcrumbsLabels: { more: (n) => `⟨more ${n}⟩` } });
    expect(screen.getByRole("button", { name: "⟨backToTop Checkout redesign⟩" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "⟨moreActions⟩" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "⟨content Checkout redesign⟩" })).toBeTruthy();
    expect(unheard(["more"])).toEqual([]);
  });
});
