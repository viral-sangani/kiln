// The stats and landing blocks ported from Panelo UI: Social dashboard and Command hero. Each one's behaviour (the
// gauge, the heat grid, the command list), controlled and uncontrolled, with axe on the opened states the demos never
// reach.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SocialDashboard,
  CommandHero,
  type SocialDashboardActivity,
  type SocialDashboardAgeGroup,
  type SocialDashboardChannel,
  type SocialDashboardCountry,
  type SocialDashboardGoal,
  type SocialDashboardLabels,
  type SocialDashboardPeriod,
  type SocialDashboardTrend,
  type CommandHeroGroup,
  TopCustomers,
  RecordsTable,
  BuildHealth,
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

// Wednesday 9 December 2026, 1 PM.
const NOW = new Date(2026, 11, 9, 13);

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

const SOCIAL_X: SocialDashboardLabels = {
  period: "Ⓧ Period",
  periodIs: "Ⓧ Period: {period}",
  periodWithDates: "Ⓧ Period: {period}, {dates}",
  postSchedule: "Ⓧ Post schedule",
  upNext: "Ⓧ Up next",
  nothingScheduled: "Ⓧ Nothing scheduled.",
  close: "Ⓧ Close",
  overview: "Ⓧ Overview",
  overviewMeasure: "Ⓧ Overview measure",
  gaugeSummary: "Ⓧ {total} of {goal} {noun} today: {channels}.",
  channelValue: "Ⓧ {name} {value}",
  noGoal: "Ⓧ No goal",
  fromChannel: "Ⓧ from {name}",
  ofGoal: "Ⓧ of {goal} {noun}",
  yourPlatforms: "Ⓧ Your social platforms",
  channelSummary: "Ⓧ {name}: {followers} followers, {value} {noun} today",
  followers: "Ⓧ Followers",
  comments: "Ⓧ Comments",
  likes: "Ⓧ Likes",
  shares: "Ⓧ Shares",
  mostActive: "Ⓧ Most active time",
  peak: "Ⓧ Peak: {day}, {slot}",
  activityMeasure: "Ⓧ Activity measure",
  channels: "Ⓧ Channels",
  byDayAndTime: "Ⓧ {measure} by day and time",
  activity: "Ⓧ Activity",
  gridHint: "Ⓧ {label}. Use the arrow keys to read each slot.",
  slotValue: "Ⓧ {day}, {slot}: {value} {noun}",
  noActivity: "Ⓧ No activity yet",
  growth: "Ⓧ Audience growth and engagement",
  granularity: "Ⓧ Granularity",
  totalFollowers: "Ⓧ Total followers",
  ofFollowers: "Ⓧ {share} of followers",
  engagementChart: (granularity) => `Ⓧ Engagement per channel, ${granularity.toLowerCase()}`,
  chartCategory: (trend) => `Ⓧ ${trend.label}`,
  chartPeriod: "Ⓧ Period",
  audienceByAge: "Ⓧ Audience by age",
  ageBreakdown: "Ⓧ Age breakdown",
  noAgeData: "Ⓧ No age data yet",
  growthByCountry: "Ⓧ Growth by country",
  countryMeasure: "Ⓧ Country measure",
  topCountries: "Ⓧ Top countries",
  countrySummary: "Ⓧ {measure} by country: {countries}.",
  countryValue: "Ⓧ {name} {share}",
  share: "Ⓧ Share",
  countryShare: "Ⓧ {name}: {share}",
};

function dashboard(props: Partial<Parameters<typeof SocialDashboard>[0]> = {}) {
  return mount(<SocialDashboard headingLevel={2} channels={D_CHANNELS} goals={GOALS} trends={TRENDS} activity={ACTIVITY} ages={AGES} countries={COUNTRIES} now={NOW} {...props} />);
}

describe("Social dashboard", () => {
  it("writes every word from its labels, in its popover and readouts too", async () => {
    const { container } = dashboard({ labels: SOCIAL_X, periods: PERIODS, upcoming: [] });
    expect(screen.getByRole("img", { name: /Ⓧ .*new followers today/ }).getAttribute("aria-label")).toBe("Ⓧ 300 of 500 new followers today: Ⓧ Instagram 200, Ⓧ TikTok 100.");
    expect(screen.getByRole("button", { name: "Ⓧ Instagram: 9,000 followers, 200 new followers today" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Ⓧ Overview" })).toBeTruthy();
    expect(container.textContent).toContain("Ⓧ Your social platforms");
    expect(screen.getByRole("heading", { name: "Ⓧ Most active time" }).closest("section")!.textContent).toContain("Ⓧ Peak: Wed, 6 PM to 9 PM");
    const grid = screen.getByRole("group", { name: "Ⓧ Ⓧ Engagement by day and time. Use the arrow keys to read each slot." });
    await act(async () => grid.focus());
    expect(document.getElementById(grid.getAttribute("aria-describedby")!)!.textContent).toMatch(/^Ⓧ /);
    expect(screen.getByRole("group", { name: "Ⓧ Channels" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Ⓧ Audience growth and engagement" })).toBeTruthy();
    expect(container.textContent).toContain("Ⓧ Total followers");
    expect(screen.getAllByText(/^Ⓧ \d+% of followers$/).length).toBe(D_CHANNELS.length);
    expect(screen.getByRole("list", { name: "Ⓧ Top countries" })).toBeTruthy();
    expect(screen.getByRole("img", { name: /^Ⓧ Followers by country/ }).getAttribute("aria-label")).toBe("Ⓧ Followers by country: Ⓧ United States 40%, Ⓧ United Kingdom 25%, Ⓧ Japan 10%.");
    expect(screen.getByRole("button", { name: /^Ⓧ United States: 40%/ })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Ⓧ Granularity" })).toBeTruthy();

    expect(screen.getByRole("button", { name: /^Ⓧ Period: Last 7 days, / })).toBeTruthy();
    await click(screen.getByRole("button", { name: "Ⓧ Post schedule" }));
    expect(within(screen.getByRole("dialog", { name: "Ⓧ Up next" })).getByText("Ⓧ Nothing scheduled.")).toBeTruthy();
  });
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

/* Command hero ----------------------------------------------------------------------------------- */

const GROUPS: CommandHeroGroup[] = [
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

describe("Command hero", () => {
  it("moves through the rows with the arrows, wrapping, and runs one with Enter", async () => {
    const run = deferred();
    const onRun = vi.fn(() => run.promise);
    const { container } = mount(<CommandHero headingLevel={2} groups={GROUPS} onRun={onRun} onlineCount={2} />);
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
    const { container } = mount(<CommandHero headingLevel={2} groups={GROUPS} />);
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
    mount(<CommandHero headingLevel={2} groups={GROUPS} onRun={onRun} />);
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
    mount(<CommandHero headingLevel={2} groups={GROUPS} onRun={onRun} />);
    await click(screen.getByRole("option", { name: /Triage new tickets/ }));
    expect(onRun).toHaveBeenCalledWith(GROUPS[1]!.items[0]);
    expect(status().textContent).toBe("Handed to Iris: Triage new tickets");
    expect(document.activeElement).toBe(combobox());
  });

  it("jumps into the search with ⌘K or Ctrl+K and with its button, unless the shortcut is off", async () => {
    const { unmount } = mount(<CommandHero headingLevel={2} groups={GROUPS} action={<button type="button">Docs</button>} />);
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

    mount(<CommandHero headingLevel={2} groups={GROUPS} shortcut={false} openLabel="Search agents" />);
    const button = screen.getByRole("button", { name: "Search agents" });
    button.focus();
    await press(window as unknown as Element, "k", { metaKey: true });
    expect(document.activeElement).toBe(button);
  });
});

describe("Data cards", () => {
  const props = { customers: 1284, repeatRate: 0.38, averageOrder: 64, top: [{ id: "a", name: "Sorrel & Rye Café", orders: 42, spend: 2310 }] };

  it("shows placeholders while loading, then the figures", async () => {
    const { container, rerender } = mount(<TopCustomers {...props} loading />);
    expect(screen.getAllByRole("status").some((s) => s.textContent?.includes("Loading"))).toBe(true);
    expect(screen.queryByText("Sorrel & Rye Café")).toBeNull();
    expect(await violations(container)).toEqual([]);
    rerender(
      <MotionConfig reducedMotion="always">
        <main>
          <TopCustomers {...props} />
        </main>
      </MotionConfig>,
    );
    expect(screen.getByText("Sorrel & Rye Café")).toBeTruthy();
  });

  it("says when the data could not load, and retries in the reader's words", async () => {
    const onRetry = vi.fn();
    const { container } = mount(<TopCustomers {...props} error="Couldn't load customers" onRetry={onRetry} stateLabels={{ retry: "Erneut versuchen" }} />);
    expect(screen.getByRole("heading", { name: "Couldn't load customers" })).toBeTruthy();
    expect(screen.queryByText("Sorrel & Rye Café")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(await violations(container)).toEqual([]);
  });

  it("gives the records table the same states, keeping its toolbar while rows load", () => {
    const rows = [{ id: "r1", name: "Harbour lease renewal" }];
    const columns = [{ key: "name", header: "Deal" }];
    const { unmount } = mount(<RecordsTable title="Deals" rows={rows} columns={columns} rowKey="id" loading />);
    expect(screen.queryByText("Harbour lease renewal")).toBeNull();
    expect(screen.getByRole("heading", { name: "Deals" })).toBeTruthy();
    unmount();
    const onRetry = vi.fn();
    mount(<RecordsTable title="Deals" rows={rows} columns={columns} rowKey="id" error="Couldn't load deals" onRetry={onRetry} />);
    expect(screen.queryByRole("table")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("states how far under target from the rounded figure it shows", () => {
    const days = [0.871, 0.891, 0.881].map((rate, i) => ({ label: `Day ${i + 1}`, rate }));
    mount(<BuildHealth days={days} target={0.9} reruns={12} medianSeconds={402} />);
    expect(screen.getByText("88%")).toBeTruthy();
    expect(screen.getByText("2 pts under 90%")).toBeTruthy();
  });
});
