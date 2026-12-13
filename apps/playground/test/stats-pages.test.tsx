// The stats and workforce blocks ported from Panelo UI: Social overview, Social dashboard, Workforce showcase and
// Workforce command. Each one's behaviour (ranges, channel focus, the week strip, post menus, search, the gauge, the
// heat grid, the command list), controlled and uncontrolled, with axe on the opened states the demos never reach.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SocialDashboard,
  SocialOverview,
  WorkforceCommand,
  WorkforceShowcase,
  type SocialDashboardActivity,
  type SocialDashboardAgeGroup,
  type SocialDashboardChannel,
  type SocialDashboardCountry,
  type SocialDashboardGoal,
  type SocialDashboardPeriod,
  type SocialDashboardTrend,
  type SocialOverviewChannel,
  type SocialOverviewPost,
  type SocialOverviewProps,
  type WorkforceCommandGroup,
  type WorkforceShowcaseAgent,
} from "@kiln/ui/porcelain/blocks";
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

async function click(element: Element) {
  await act(async () => {
    fireEvent.click(element);
  });
}

async function press(element: Element, key: string, init: Partial<KeyboardEventInit> = {}) {
  await act(async () => {
    fireEvent.keyDown(element, { key, ...init });
  });
}

/** Opens a Select by its name and picks an option. */
async function choose(name: string, option: string | RegExp) {
  await click(screen.getByRole("combobox", { name }));
  await click(within(screen.getByRole("listbox", { name })).getByRole("option", { name: option }));
  await settle();
}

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

/* Social overview -------------------------------------------------------------------------------- */

// Wednesday 9 December 2026, 1 PM.
const NOW = new Date(2026, 11, 9, 13);
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m);
const series = (values: number[], change = 4.2) => ({ categories: values.map((_, i) => `Day ${i + 1}`), values, change });

const CHANNELS: SocialOverviewChannel[] = [
  {
    id: "yt",
    name: "YouTube",
    audienceLabel: "Subscribers",
    audience: 120_000,
    growth: { "7": 2_000, "30": 8_000, "90": 20_000 },
    revenue: { "7": series([100, 200, 300]), "30": series([1_000, 2_000]) },
    breakdowns: {
      location: [
        { label: "Peru", value: 30_000 },
        { label: "Chile", value: 60_000 },
      ],
      age: [{ label: "18–24", value: 70_000 }],
    },
  },
  {
    id: "ig",
    name: "Instagram",
    audience: 50_000,
    growth: { "7": -500, "30": 1_000, "90": 4_000 },
    revenue: { "7": series([50, 50]) },
    breakdowns: { location: [{ label: "Brazil", value: 25_000 }] },
  },
];

const INSIGHTS: SocialOverviewPost["insights"] = {
  metrics: [
    { label: "Accounts reached", value: 12_400, average: 30, change: 12 },
    { label: "Followers", value: 210, signed: true, average: 40, change: -3 },
  ],
  devices: [
    { label: "Desktop", share: 30, change: 1 },
    { label: "Mobile", share: 70, change: -1 },
  ],
};

const POSTS: SocialOverviewPost[] = [
  { id: "p1", channel: "ig", at: at(9, 10), text: "Harbour at dawn", insights: INSIGHTS },
  { id: "p2", channel: "yt", at: at(9, 10), text: "Road trip film" },
  { id: "p3", channel: "yt", at: at(9, 18), text: "Live questions tonight" },
  { id: "p4", channel: "ig", at: at(14, 9), text: "Mountain hut weekend" },
];

/** Owns the posts, as an app would: publishing moves a post to now, deleting drops it. */
function Overview({ onPublish, onDelete, ...props }: Partial<SocialOverviewProps> & { onPublish?: (post: SocialOverviewPost) => void; onDelete?: (post: SocialOverviewPost) => void }) {
  const [posts, setPosts] = useState(POSTS);
  return (
    <SocialOverview
      headingLevel={2}
      channels={CHANNELS}
      now={NOW}
      posts={posts}
      onPostPublish={(post) => {
        onPublish?.(post);
        setPosts((list) => list.map((p) => (p.id === post.id ? { ...p, at: NOW } : p)));
      }}
      onPostDelete={(post) => {
        onDelete?.(post);
        setPosts((list) => list.filter((p) => p.id !== post.id));
      }}
      {...props}
    />
  );
}

const checkedDay = () => within(screen.getByRole("radiogroup", { name: "Day" })).getByRole("radio", { checked: true });
const insights = () => screen.getByRole("heading", { name: "Post insights" }).closest("section") ?? document.body;

describe("Social overview", () => {
  it("follows the range in every card and points the charts at a channel", async () => {
    const onRangeChange = vi.fn();
    const { container } = mount(<Overview onRangeChange={onRangeChange} />);
    const youtube = screen.getByRole("article", { name: "YouTube" });
    expect(youtube.textContent).toContain("+2,000 vs previous 7 days");
    expect(screen.getByRole("article", { name: "Instagram" }).textContent).toContain("−500 vs previous 7 days");
    expect(screen.getByText(/^\$600(\.00)?$/)).toBeTruthy();

    await choose("Date range", "Last 30 days");
    expect(onRangeChange).toHaveBeenCalledWith("30");
    expect(youtube.textContent).toContain("+8,000 vs previous 30 days");
    expect(screen.getByText(/^\$3,000(\.00)?$/)).toBeTruthy();

    // The card's arrow points both charts at its channel.
    expect(screen.getByRole("heading", { name: "Subscribers" })).toBeTruthy();
    expect(screen.getByText("Chile")).toBeTruthy();
    await click(screen.getByRole("button", { name: "Show Instagram in the charts" }));
    expect(screen.getByRole("combobox", { name: "Revenue channel" }).textContent).toContain("Instagram");
    expect(screen.getByRole("combobox", { name: "Audience channel" }).textContent).toContain("Instagram");
    expect(screen.getByRole("heading", { name: "Followers" })).toBeTruthy();
    expect(screen.getByText("Brazil")).toBeTruthy();
    expect(screen.queryByText("Chile")).toBeNull();

    // A breakdown the channel has no rows for says so.
    await click(screen.getByRole("tab", { name: "Age ranges" }));
    expect(screen.getByText("No breakdown for this channel yet.")).toBeTruthy();
    // Bars are ordered by size, largest first, and give their share to screen readers.
    await choose("Audience channel", /YouTube/);
    expect(screen.getByText(/58% of the audience/)).toBeTruthy();
    await click(screen.getByRole("tab", { name: "Top locations" }));
    const rows = screen.getAllByText(/^(Chile|Peru)$/).map((n) => n.textContent);
    expect(rows).toEqual(["Chile", "Peru"]);
    expect(await violations(container)).toEqual([]);
  });

  it("only asks for a new range when it is controlled, and exports the range as CSV", async () => {
    const onRangeChange = vi.fn();
    const onExport = vi.fn();
    mount(<Overview range="30" onRangeChange={onRangeChange} exportable onExport={onExport} />);
    await choose("Date range", "Last 7 days");
    expect(onRangeChange).toHaveBeenCalledWith("7");
    // The parent did not change it, so it stays on 30 days.
    expect(screen.getByRole("combobox", { name: "Date range" }).textContent).toContain("Last 30 days");
    await click(screen.getByRole("button", { name: "Download" }));
    const [csv, range] = onExport.mock.calls[0]!;
    expect(range).toBe("30");
    expect(csv.split(/\r?\n/).slice(0, 3)).toEqual(["Channel,Audience,Audience change (Last 30 days),Revenue (Last 30 days)", "YouTube,120000,8000,3000", "Instagram,50000,1000,0"]);
  });

  it("walks the week with the arrow keys, and the week buttons move by seven days", async () => {
    const { container } = mount(<Overview />);
    expect(checkedDay().getAttribute("aria-label")).toBe("Wednesday, December 9, today, 3 posts");
    expect(screen.getByRole("radio", { name: "Thursday, December 10, 0 posts" }).getAttribute("tabindex")).toBe("-1");
    checkedDay().focus();

    await press(checkedDay(), "ArrowRight");
    await settle();
    expect(checkedDay().getAttribute("aria-label")).toBe("Thursday, December 10, 0 posts");
    expect(document.activeElement).toBe(checkedDay());
    expect(screen.getByRole("heading", { name: "Nothing planned for Thursday" })).toBeTruthy();

    await press(checkedDay(), "ArrowDown");
    await settle();
    expect(checkedDay().getAttribute("aria-label")).toBe("Thursday, December 17, 0 posts");
    await press(checkedDay(), "Home");
    await settle();
    expect(checkedDay().getAttribute("aria-label")).toBe("Monday, December 14, 1 post");
    expect(screen.getByRole("button", { name: "Instagram post, 9:00 AM, scheduled: Mountain hut weekend" })).toBeTruthy();
    await press(checkedDay(), "End");
    await settle();
    expect(checkedDay().getAttribute("aria-label")).toBe("Sunday, December 20, 0 posts");
    await press(checkedDay(), "ArrowUp");
    await settle();
    expect(checkedDay().getAttribute("aria-label")).toBe("Sunday, December 13, 0 posts");

    await click(screen.getByRole("button", { name: "Previous week" }));
    expect(checkedDay().getAttribute("aria-label")).toBe("Sunday, December 6, 0 posts");
    await click(screen.getByRole("button", { name: "Next week" }));
    await click(screen.getByRole("radio", { name: "Wednesday, December 9, today, 3 posts" }));
    expect(screen.getAllByRole("button", { pressed: false }).length).toBeGreaterThan(0);
    expect(await violations(container)).toEqual([]);
  });

  it("starts the week on Sunday when asked", () => {
    mount(<Overview weekStartsOn={0} />);
    const days = within(screen.getByRole("radiogroup", { name: "Day" })).getAllByRole("radio");
    expect(days[0]!.getAttribute("aria-label")).toBe("Sunday, December 6, 0 posts");
  });

  it("shows the chosen post's insights, and publishes or deletes from its menu", async () => {
    const onPublish = vi.fn();
    const onDelete = vi.fn();
    const { baseElement } = mount(<Overview onPublish={onPublish} onDelete={onDelete} />);
    // The first post that is live is chosen at first.
    const harbour = screen.getByRole("button", { name: "Instagram post, 10:00 AM, published: Harbour at dawn" });
    expect(harbour.getAttribute("aria-pressed")).toBe("true");
    expect(insights().textContent).toContain("Published Dec 9, 2026, 10:00 AM");
    expect(within(insights()).getByText("12,400")).toBeTruthy();
    expect(within(insights()).getByText("+210")).toBeTruthy();
    expect(within(within(insights()).getByRole("list", { name: "Devices" })).getAllByRole("listitem")).toHaveLength(2);

    await click(screen.getByRole("button", { name: "YouTube post, 10:00 AM, published: Road trip film" }));
    expect(harbour.getAttribute("aria-pressed")).toBe("false");
    expect(within(insights()).getByRole("heading", { name: "No insights yet" })).toBeTruthy();

    await click(screen.getByRole("button", { name: "YouTube post, 6:00 PM, scheduled: Live questions tonight" }));
    expect(insights().textContent).toContain("Scheduled for Dec 9, 2026, 6:00 PM");
    expect(within(insights()).getByRole("heading", { name: "Not live yet" })).toBeTruthy();

    // The scheduled post's menu can publish it.
    await click(screen.getByRole("button", { name: "More for the YouTube post at 6:00 PM" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem").map((m) => m.textContent)).toEqual(["View insights", "Publish now", "Delete post"]);
    expect(await violations(baseElement as HTMLElement)).toEqual([]);
    await click(within(menu).getByRole("menuitem", { name: "Publish now" }));
    await settle();
    expect(onPublish).toHaveBeenCalledWith(expect.objectContaining({ id: "p3" }));
    // It went out now and stays chosen.
    expect(screen.getByRole("button", { name: "YouTube post, 1:00 PM, published: Live questions tonight" }).getAttribute("aria-pressed")).toBe("true");
    expect(insights().textContent).toContain("Published Dec 9, 2026, 1:00 PM");

    // A published post's menu has no Publish now; Delete removes it.
    await click(screen.getByRole("button", { name: "More for the YouTube post at 10:00 AM" }));
    expect(screen.queryByRole("menuitem", { name: "Publish now" })).toBeNull();
    await click(screen.getByRole("menuitem", { name: "Delete post" }));
    await settle();
    expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: "p2" }));
    expect(screen.queryByText("Road trip film")).toBeNull();
    expect(checkedDay().getAttribute("aria-label")).toBe("Wednesday, December 9, today, 2 posts");

    // View insights picks the post.
    await click(screen.getByRole("button", { name: "More for the Instagram post at 10:00 AM" }));
    await click(screen.getByRole("menuitem", { name: "View insights" }));
    await settle();
    expect(harbour.getAttribute("aria-pressed")).toBe("true");
  });

  it("publishes a scheduled post from its insights, and hides the menu actions it was not given", async () => {
    mount(<SocialOverview headingLevel={3} channels={CHANNELS} now={NOW} posts={POSTS} />);
    // No onPostPublish or onPostDelete: the menu only views insights, and insights offer no Publish now.
    await click(screen.getByRole("button", { name: "YouTube post, 6:00 PM, scheduled: Live questions tonight" }));
    expect(within(insights()).queryByRole("button", { name: "Publish now" })).toBeNull();
    await click(screen.getByRole("button", { name: "More for the YouTube post at 6:00 PM" }));
    expect(screen.getAllByRole("menuitem").map((m) => m.textContent)).toEqual(["View insights"]);
  });

  it("publishes from the insights card's empty state", async () => {
    const onPublish = vi.fn();
    mount(<Overview onPublish={onPublish} />);
    await click(screen.getByRole("button", { name: "YouTube post, 6:00 PM, scheduled: Live questions tonight" }));
    await click(within(insights()).getByRole("button", { name: "Publish now" }));
    expect(onPublish).toHaveBeenCalledWith(expect.objectContaining({ id: "p3" }));
  });

  it("finds a post in another week with search, and Enter opens the first match", async () => {
    const { baseElement } = mount(<Overview />);
    await click(screen.getByRole("button", { name: "Search posts" }));
    const dialog = screen.getByRole("dialog", { name: "Search posts" });
    const field = within(dialog).getByRole("searchbox", { name: "Search posts" });
    expect(dialog.textContent).toContain("Enter opens the first match");

    fireEvent.change(field, { target: { value: "zzz" } });
    expect(within(dialog).getAllByRole("status").map((s) => s.textContent)).toContain("No posts match “zzz”.");

    // The channel's name matches too.
    fireEvent.change(field, { target: { value: "youtube" } });
    expect(within(within(dialog).getByRole("list", { name: "Matching posts" })).getAllByRole("button")).toHaveLength(2);
    fireEvent.change(field, { target: { value: "hut" } });
    expect(within(dialog).getByRole("button", { name: /Mountain hut weekend/ })).toBeTruthy();
    expect(await violations(baseElement as HTMLElement)).toEqual([]);

    await press(field, "Enter");
    await settle();
    expect(screen.queryByRole("dialog", { name: "Search posts" })).toBeNull();
    expect(checkedDay().getAttribute("aria-label")).toBe("Monday, December 14, 1 post");
    expect(screen.getByRole("button", { name: "Instagram post, 9:00 AM, scheduled: Mountain hut weekend" }).getAttribute("aria-pressed")).toBe("true");

    // Opening again starts with an empty search; a click on a result opens it too.
    await click(screen.getByRole("button", { name: "Search posts" }));
    const again = within(screen.getByRole("dialog", { name: "Search posts" })).getByRole("searchbox", { name: "Search posts" }) as HTMLInputElement;
    expect(again.value).toBe("");
    fireEvent.change(again, { target: { value: "harbour" } });
    await click(screen.getByRole("button", { name: /Harbour at dawn/ }));
    await settle();
    expect(checkedDay().getAttribute("aria-label")).toBe("Wednesday, December 9, today, 3 posts");
  });
});

/* Social dashboard ------------------------------------------------------------------------------- */

const D_CHANNELS: SocialDashboardChannel[] = [
  { id: "ig", name: "Instagram", followers: 9_000, followersChange: 2, likes: 4_000, comments: 300, shares: 120 },
  { id: "tt", name: "TikTok", followers: 3_000, followersChange: -1, likes: 900, comments: 80, shares: 400 },
];
const GOALS: SocialDashboardGoal[] = [
  { id: "followers", label: "Followers", noun: "new followers", goal: 500, values: { ig: 200, tt: 100 } },
  { id: "likes", label: "Likes", noun: "likes", goal: 1_000, values: { ig: 900, tt: 400 } },
];
const TRENDS: SocialDashboardTrend[] = [
  { id: "monthly", label: "Monthly", categories: ["Jan", "Feb", "Mar"], values: { ig: [1, 2, 3], tt: [3, 2, 1] } },
  { id: "weekly", label: "Weekly", categories: ["W1", "W2"], values: { ig: [4, 5], tt: [6, 7] } },
];
const ACTIVITY: SocialDashboardActivity = {
  rows: ["9 AM", "6 PM"],
  rowNames: ["9 AM to 12 PM", "6 PM to 9 PM"],
  columns: ["Mon", "Tue", "Wed"],
  metrics: [
    {
      id: "engagement",
      label: "Engagement",
      noun: "engagements",
      values: {
        ig: [
          [1, 2, 3],
          [4, 50, 6],
        ],
        tt: [
          [10, 0, 0],
          [0, 0, 70],
        ],
      },
    },
    { id: "reach", label: "Reach", noun: "people reached", values: { ig: [[5, 0, 0], [0, 0, 0]], tt: [[0, 0, 0], [0, 0, 0]] } },
  ],
};
const AGES: SocialDashboardAgeGroup[] = [
  { id: "all", label: "All channels", bands: [{ label: "18–24", value: 8_000 }, { label: "25–34", value: 4_000 }] },
  { id: "ig", label: "Instagram", bands: [{ label: "18–24", value: 6_000 }, { label: "25–34", value: 3_000 }] },
];
const COUNTRIES: SocialDashboardCountry[] = [
  { code: "US", name: "United States", lat: 39, lon: -98, values: { followers: 40, reach: 20 } },
  { code: "GB", name: "United Kingdom", short: "UK", lat: 53, lon: -2, values: { followers: 25, reach: 45 } },
  { code: "JP", name: "Japan", lat: 36, lon: 138, values: { followers: 10, reach: 15 } },
];
const PERIODS: SocialDashboardPeriod[] = [
  { id: "7", label: "Last 7 days", days: 7 },
  { id: "30", label: "Last 30 days", days: 30 },
];

function dashboard(props: Partial<Parameters<typeof SocialDashboard>[0]> = {}) {
  return mount(<SocialDashboard headingLevel={2} channels={D_CHANNELS} goals={GOALS} trends={TRENDS} activity={ACTIVITY} ages={AGES} countries={COUNTRIES} now={NOW} {...props} />);
}

describe("Social dashboard", () => {
  it("tallies today on the gauge, and a channel button pins its share", async () => {
    const { container } = dashboard();
    const gauge = screen.getByRole("img", { name: /new followers today/ });
    expect(gauge.getAttribute("aria-label")).toBe("300 of 500 new followers today: Instagram 200, TikTok 100.");
    // The hatched rest of the goal is drawn while the goal is not met.
    expect(gauge.querySelectorAll("path")).toHaveLength(3);

    const instagram = screen.getByRole("button", { name: "Instagram: 9,000 followers, 200 new followers today" });
    expect(instagram.getAttribute("aria-pressed")).toBe("false");
    await click(instagram);
    expect(instagram.getAttribute("aria-pressed")).toBe("true");
    expect(container.textContent).toContain("from Instagram");
    await click(instagram);
    expect(instagram.getAttribute("aria-pressed")).toBe("false");
    expect(container.textContent).toContain("of 500 new followers");

    // Past the goal, the scale grows to the total and the rest disappears.
    await choose("Overview measure", "Likes");
    const likes = screen.getByRole("img", { name: /likes today/ });
    expect(likes.getAttribute("aria-label")).toBe("1,300 of 1,000 likes today: Instagram 900, TikTok 400.");
    expect(likes.querySelectorAll("path")).toHaveLength(2);
    expect(await violations(container)).toEqual([]);
  });

  it("reads the heat grid with the keyboard, and always keeps one channel in it", async () => {
    const { container } = dashboard();
    const card = screen.getByRole("heading", { name: "Most active time" }).closest("section")!;
    expect(card.textContent).toContain("Peak: Wed, 6 PM to 9 PM");
    const grid = screen.getByRole("group", { name: "Engagement by day and time. Use the arrow keys to read each slot." });
    const readout = document.getElementById(grid.getAttribute("aria-describedby")!)!;
    expect(readout.getAttribute("aria-live")).toBe("polite");

    await act(async () => grid.focus());
    expect(readout.textContent).toBe("Mon, 9 AM to 12 PM: 11 engagements");
    await press(grid, "ArrowRight");
    expect(readout.textContent).toBe("Tue, 9 AM to 12 PM: 2 engagements");
    await press(grid, "ArrowDown");
    expect(readout.textContent).toBe("Tue, 6 PM to 9 PM: 50 engagements");
    await press(grid, "ArrowDown");
    expect(readout.textContent).toBe("Tue, 6 PM to 9 PM: 50 engagements");
    await press(grid, "End");
    expect(readout.textContent).toBe("Wed, 6 PM to 9 PM: 76 engagements");
    await press(grid, "Home");
    expect(readout.textContent).toBe("Mon, 6 PM to 9 PM: 4 engagements");
    expect(await violations(container)).toEqual([]);
    await act(async () => grid.blur());
    expect(readout.textContent).toBe("");

    // Channel chips filter the grid; the last one on stays on.
    const chips = screen.getByRole("group", { name: "Channels" });
    const tiktok = within(chips).getByRole("button", { name: /TikTok/ });
    const instagram = within(chips).getByRole("button", { name: /Instagram/ });
    await click(tiktok);
    expect(tiktok.getAttribute("aria-pressed")).toBe("false");
    expect(card.textContent).toContain("Peak: Tue, 6 PM to 9 PM");
    await click(instagram);
    expect(instagram.getAttribute("aria-pressed")).toBe("true");
    expect(card.textContent).toContain("Peak: Tue, 6 PM to 9 PM");

    await choose("Activity measure", "Reach");
    expect(screen.getByRole("group", { name: /^Reach by day and time/ })).toBeTruthy();
    expect(card.textContent).toContain("Peak: Mon, 9 AM to 12 PM");
  });

  it("changes the period from the header menu, uncontrolled", async () => {
    const onPeriodChange = vi.fn();
    const { baseElement } = dashboard({ periods: PERIODS, onPeriodChange });
    await settle();
    const trigger = screen.getByRole("button", { name: /^Period: Last 7 days/ });
    expect(trigger.getAttribute("aria-label")).toBe(`Period: Last 7 days, ${trigger.textContent}`);
    await click(trigger);
    const menu = screen.getByRole("menu", { name: "Period" });
    expect(within(menu).getByRole("menuitemradio", { name: "Last 7 days" }).getAttribute("aria-checked")).toBe("true");
    expect(await violations(baseElement as HTMLElement)).toEqual([]);
    await click(within(menu).getByRole("menuitemradio", { name: "Last 30 days" }));
    await settle();
    expect(onPeriodChange).toHaveBeenCalledWith("30");
    expect(screen.getByRole("button", { name: /^Period: Last 30 days/ })).toBeTruthy();
    // The age card names the period.
    expect(screen.getByRole("heading", { name: "Audience by age" }).closest("section")!.textContent).toContain("Last 30 days");
  });

  it("only asks for a new period when it is controlled", async () => {
    const onPeriodChange = vi.fn();
    dashboard({ periods: PERIODS, period: "7", onPeriodChange });
    await click(screen.getByRole("button", { name: /^Period: Last 7 days/ }));
    await click(screen.getByRole("menuitemradio", { name: "Last 30 days" }));
    await settle();
    expect(onPeriodChange).toHaveBeenCalledWith("30");
    expect(screen.getByRole("button", { name: /^Period: Last 7 days/ })).toBeTruthy();
  });

  it("lists what is up next in a popover", async () => {
    const { baseElement } = dashboard({ upcoming: [{ id: "u1", channel: "ig", text: "Winter lookbook", when: "in 2 h" }] });
    await click(screen.getByRole("button", { name: "Post schedule" }));
    const dialog = screen.getByRole("dialog", { name: "Up next" });
    expect(dialog.textContent).toContain("Winter lookbook");
    expect(dialog.textContent).toContain("Instagram · in 2 h");
    expect(await violations(baseElement as HTMLElement)).toEqual([]);
  });

  it("pins a country on the map, and the card selects switch what they show", async () => {
    const { container } = dashboard();
    const top = screen.getByRole("list", { name: "Top countries" });
    expect(within(top).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["United States: 40%", "United Kingdom: 25%", "Japan: 10%"]);
    expect(screen.getByRole("img", { name: /^Followers by country/ }).getAttribute("aria-label")).toBe("Followers by country: United States 40%, United Kingdom 25%, Japan 10%.");
    const us = within(top).getByRole("button", { name: "United States: 40%" });
    await click(us);
    expect(us.getAttribute("aria-pressed")).toBe("true");
    expect(container.textContent).toContain("United States · 40%");
    await click(us);
    expect(us.getAttribute("aria-pressed")).toBe("false");
    expect(container.textContent).not.toContain("United States · 40%");

    await choose("Country measure", "Reach");
    expect(within(top).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["United Kingdom: 45%", "United States: 20%", "Japan: 15%"]);

    await choose("Age breakdown", "Instagram");
    expect(screen.getByRole("heading", { name: "Audience by age" }).closest("section")!.textContent).toContain("9K");

    await choose("Granularity", "Weekly");
    expect(screen.getByRole("img", { name: /Engagement per channel, weekly/ })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });
});

/* Workforce command ------------------------------------------------------------------------------ */

const GROUPS: WorkforceCommandGroup[] = [
  {
    id: "agents",
    label: "Agents",
    items: [
      { id: "iris", label: "Iris · Support", description: "Hand the support queue to Iris", agent: "Iris" },
      { id: "otto", label: "Otto · Finance", description: "Ask for the spending report", agent: "Otto" },
    ],
  },
  {
    id: "actions",
    label: "Actions",
    items: [
      { id: "triage", label: "Triage new tickets", agent: "Iris" },
      { id: "notes", label: "Draft release notes", agent: "Otto" },
    ],
  },
];

const combobox = () => screen.getByRole("combobox", { name: "Ask an agent or run a task" }) as HTMLInputElement;
const status = () => screen.getAllByRole("status").find((s) => /Workforce ready|Sending|Handed|Couldn't/.test(s.textContent ?? ""))!;

describe("Workforce command", () => {
  it("moves through the rows with the arrows, wrapping, and runs one with Enter", async () => {
    const run = deferred();
    const onRun = vi.fn(() => run.promise);
    const { container } = mount(<WorkforceCommand headingLevel={2} groups={GROUPS} onRun={onRun} onlineCount={2} />);
    const input = combobox();
    const list = screen.getByRole("listbox", { name: "Agents and actions" });
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(input.getAttribute("aria-controls")).toBe(list.id);
    expect(within(list).getByRole("group", { name: "Agents" })).toBeTruthy();
    const options = within(list).getAllByRole("option");
    expect(options).toHaveLength(4);
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0]!.id);
    expect(options[0]!.getAttribute("aria-selected")).toBe("true");
    expect(status().textContent).toBe("Workforce ready");
    expect(container.textContent).toContain("2 agents online");

    await press(input, "ArrowUp");
    expect(input.getAttribute("aria-activedescendant")).toBe(options[3]!.id);
    await press(input, "ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0]!.id);
    await press(input, "ArrowDown");
    expect(options[1]!.getAttribute("aria-selected")).toBe("true");

    await press(input, "Enter");
    expect(onRun).toHaveBeenCalledWith(GROUPS[0]!.items[1]);
    expect(status().textContent).toBe("Sending to Otto: Otto · Finance");
    expect(await violations(container)).toEqual([]);
    await act(async () => {
      run.resolve();
      await run.promise;
    });
    expect(status().textContent).toBe("Handed to Otto: Otto · Finance");
  });

  it("filters by every word, says when nothing matches, and Escape clears the search", async () => {
    const { container } = mount(<WorkforceCommand headingLevel={2} groups={GROUPS} />);
    const input = combobox();
    fireEvent.change(input, { target: { value: "report otto" } });
    expect(within(screen.getByRole("listbox")).getAllByRole("option").map((o) => o.textContent)).toEqual([expect.stringContaining("Otto · Finance")]);
    expect(screen.queryByRole("group", { name: "Actions" })).toBeNull();

    fireEvent.change(input, { target: { value: "zzz" } });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.getAttribute("aria-activedescendant")).toBeNull();
    expect(screen.getByText("No agents or actions match “zzz”")).toBeTruthy();
    expect(await violations(container)).toEqual([]);

    // Escape clears a search, and is left alone (not prevented) when there is none.
    expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false);
    expect(input.value).toBe("");
    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(true);

    // The clear button does the same and keeps focus in the field.
    fireEvent.change(input, { target: { value: "tri" } });
    await click(screen.getByRole("button", { name: "Clear search" }));
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
  });

  it("shows a failed hand-off, and ignores a run that settles after a newer one", async () => {
    const first = deferred();
    const second = deferred();
    const onRun = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise).mockImplementationOnce(() => Promise.reject(new Error("offline")));
    mount(<WorkforceCommand headingLevel={2} groups={GROUPS} onRun={onRun} />);
    const options = screen.getAllByRole("option");
    await click(options[0]!);
    await click(options[2]!);
    expect(status().textContent).toBe("Sending to Iris: Triage new tickets");
    await act(async () => {
      second.resolve();
      await second.promise;
    });
    expect(status().textContent).toBe("Handed to Iris: Triage new tickets");
    await act(async () => {
      first.reject(new Error("late"));
      await first.promise.catch(() => {});
    });
    expect(status().textContent).toBe("Handed to Iris: Triage new tickets");

    await click(options[3]!);
    await settle();
    expect(status().textContent).toBe("Couldn't reach Otto: Draft release notes");
  });

  it("runs without a promise, and a click on a row runs it", async () => {
    const onRun = vi.fn();
    mount(<WorkforceCommand headingLevel={2} groups={GROUPS} onRun={onRun} />);
    await click(screen.getByRole("option", { name: /Triage new tickets/ }));
    expect(onRun).toHaveBeenCalledWith(GROUPS[1]!.items[0]);
    expect(status().textContent).toBe("Handed to Iris: Triage new tickets");
    expect(document.activeElement).toBe(combobox());
  });

  it("jumps into the search with ⌘K or Ctrl+K and with its button, unless the shortcut is off", async () => {
    const { unmount } = mount(<WorkforceCommand headingLevel={2} groups={GROUPS} action={<button type="button">Docs</button>} />);
    const docs = screen.getByRole("button", { name: "Docs" });
    docs.focus();
    await press(window as unknown as Element, "k", { metaKey: true });
    expect(document.activeElement).toBe(combobox());
    docs.focus();
    await press(window as unknown as Element, "K", { ctrlKey: true });
    expect(document.activeElement).toBe(combobox());
    docs.focus();
    await click(screen.getByRole("button", { name: /Open command menu/ }));
    expect(document.activeElement).toBe(combobox());
    unmount();

    mount(<WorkforceCommand headingLevel={2} groups={GROUPS} shortcut={false} openLabel="Search agents" />);
    const button = screen.getByRole("button", { name: "Search agents" });
    button.focus();
    await press(window as unknown as Element, "k", { metaKey: true });
    expect(document.activeElement).toBe(button);
  });
});

/* Workforce showcase ----------------------------------------------------------------------------- */

const AGENTS: WorkforceShowcaseAgent[] = [
  { id: "iris", name: "Iris", role: "Support agent", description: "Answers questions.", lastActive: "5 minutes ago" },
  { id: "otto", name: "Otto", role: "Finance analyst", description: "Reconciles invoices every night and flags what does not add up.", lastActive: "1 hour ago" },
];

describe("Workforce showcase", () => {
  it("features the last agent with its actions, and hides the faded neighbour from everyone", async () => {
    const onAgentCall = vi.fn();
    const onAgentConfigure = vi.fn();
    const { container } = mount(<WorkforceShowcase headingLevel={2} agents={AGENTS} onAgentCall={onAgentCall} onAgentConfigure={onAgentConfigure} action={<button type="button">Add agent</button>} />);
    expect(screen.getByRole("heading", { level: 2, name: "Build your AI workforce" })).toBeTruthy();
    const featured = screen.getByRole("article", { name: "Otto, Finance analyst" });
    expect(featured.textContent).toContain("Last active 1 hour ago");
    // The neighbour and the empty slot are decoration.
    expect(screen.queryByRole("article", { name: "Iris, Support agent" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Call Iris" })).toBeNull();
    await click(within(featured).getByRole("button", { name: "Call Otto" }));
    await click(within(featured).getByRole("button", { name: "Configure Otto" }));
    expect(onAgentCall).toHaveBeenCalledWith(AGENTS[1]);
    expect(onAgentConfigure).toHaveBeenCalledWith(AGENTS[1]);
    expect(screen.getByRole("button", { name: "Add agent" })).toBeTruthy();
    expect(await violations(container)).toEqual([]);
  });

  it("features the agent it is told to, and shows only the actions it is given", () => {
    mount(<WorkforceShowcase headingLevel={3} agents={AGENTS} featured="iris" onAgentCall={() => {}} title="Meet the team" />);
    expect(screen.getByRole("heading", { level: 3, name: "Meet the team" })).toBeTruthy();
    const featured = screen.getByRole("article", { name: "Iris, Support agent" });
    expect(within(featured).getByRole("button", { name: "Call Iris" })).toBeTruthy();
    expect(within(featured).queryByRole("button", { name: "Configure Iris" })).toBeNull();
  });
});
