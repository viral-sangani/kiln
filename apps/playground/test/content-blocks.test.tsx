// The content blocks ported from Arc (FAQ section, Comparison table, Plan comparison, Blog grid, Changelog feed) and
// the two folds (Newsletter signup's stack of past issues, Stats band's visuals). Each one's behaviour, controlled and
// uncontrolled, keyboard and aria, with axe on the opened states the demos never reach.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewsletterSignup, StatsBand, type BandStat, type NewsletterSignupPublication } from "@kilnui/react/porcelain";
import {
  BlogGrid,
  ChangelogFeed,
  ComparisonTable,
  FaqSection,
  PlanComparison,
  type BlogGridPost,
  type ChangelogFeedEntry,
  type ComparisonTableColumn,
  type ComparisonTableSection,
  type FaqSectionItem,
  type PlanComparisonFeature,
  type PlanComparisonPlan,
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

async function click(element: Element) {
  await act(async () => {
    fireEvent.click(element);
  });
  await settle();
}

async function press(element: Element, key: string) {
  await act(async () => {
    fireEvent.keyDown(element, { key });
  });
  await settle();
}

async function type(element: Element, value: string) {
  await act(async () => {
    fireEvent.change(element, { target: { value } });
  });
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

/** The text of the elements that describe a control. */
const describedBy = (element: Element) =>
  (element.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ")
    .trim();

/* FAQ section ------------------------------------------------------------------------------------- */

const FAQ: FaqSectionItem[] = [
  { id: "trial", question: "How long is the trial?", answer: "Fourteen days with every feature, and no card needed.", category: "Billing" },
  { id: "seats", question: "Can I add people later?", answer: "Yes. A new seat is billed from the day it is added.", category: "Billing" },
  { id: "offline", question: "Does it work offline?", answer: "The desktop app keeps recording and syncs when you reconnect.", category: "Apps" },
  { id: "export", question: "Can I export my timesheets?", answer: "Export any range as a spreadsheet or a résumé of hours.", category: "Data" },
];

const question = (name: string | RegExp) => screen.getByRole("button", { name });
/** The open answers (the section itself is a labelled region too). */
const answers = () => screen.queryAllByRole("region").filter((region) => region.tagName === "DIV");

describe("FaqSection", () => {
  it("opens the first answer, and opening another closes it", async () => {
    mount(<FaqSection items={FAQ} />);
    const first = question("How long is the trial?");
    expect(first.getAttribute("aria-expanded")).toBe("true");
    const answer = screen.getByRole("region", { name: "How long is the trial?" });
    expect(first.getAttribute("aria-controls")).toBe(answer.id);
    expect(answer.textContent).toContain("Fourteen days");

    await click(question("Can I add people later?"));
    expect(question("Can I add people later?").getAttribute("aria-expanded")).toBe("true");
    expect(first.getAttribute("aria-expanded")).toBe("false");
    expect(first.hasAttribute("aria-controls")).toBe(false);
    expect(screen.queryByText(/Fourteen days/)).toBeNull();

    // Pressing an open question closes it.
    await click(question("Can I add people later?"));
    expect(answers()).toHaveLength(0);
  });

  it("keeps several answers open with multiple, and puts the questions one level under the heading", async () => {
    mount(<FaqSection items={FAQ} multiple headingLevel={3} defaultValue={[]} />);
    expect(screen.getByRole("heading", { level: 3, name: "Frequently asked questions" })).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 4 })).toHaveLength(FAQ.length);
    await click(question("Does it work offline?"));
    await click(question("Can I export my timesheets?"));
    expect(answers()).toHaveLength(2);
    expect(await violations()).toEqual([]);
  });

  it("moves between questions with the arrow keys, Home and End", async () => {
    mount(<FaqSection items={FAQ} />);
    const buttons = FAQ.map((item) => question(item.question));
    buttons[0]!.focus();
    await press(buttons[0]!, "ArrowDown");
    expect(document.activeElement).toBe(buttons[1]);
    await press(buttons[1]!, "End");
    expect(document.activeElement).toBe(buttons[3]);
    await press(buttons[3]!, "ArrowDown");
    expect(document.activeElement).toBe(buttons[0]);
    await press(buttons[0]!, "ArrowUp");
    expect(document.activeElement).toBe(buttons[3]);
    await press(buttons[3]!, "Home");
    expect(document.activeElement).toBe(buttons[0]);
  });

  it("leaves the open answers to the caller when controlled", async () => {
    const onValueChange = vi.fn();
    mount(<FaqSection items={FAQ} value={["offline"]} onValueChange={onValueChange} />);
    expect(question("Does it work offline?").getAttribute("aria-expanded")).toBe("true");
    expect(question("How long is the trial?").getAttribute("aria-expanded")).toBe("false");
    await click(question("How long is the trial?"));
    expect(onValueChange).toHaveBeenLastCalledWith(["trial"]);
    expect(question("How long is the trial?").getAttribute("aria-expanded")).toBe("false");
  });

  it("files questions under topic tabs, following focus with the arrow keys", async () => {
    const onCategoryChange = vi.fn();
    mount(<FaqSection items={FAQ} variant="columns" onCategoryChange={onCategoryChange} />);
    const tablist = screen.getByRole("tablist", { name: "Question topics" });
    const tabs = within(tablist).getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Billing2", "Apps1", "Data1"]);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(tabs[0].getAttribute("tabindex")).toBe("0");
    expect(tabs[1].getAttribute("tabindex")).toBe("-1");
    const panel = screen.getByRole("tabpanel");
    expect(panel.getAttribute("aria-labelledby")).toBe(tabs[0]!.id);
    expect(within(panel).getAllByRole("button").map((b) => b.textContent)).toEqual(["How long is the trial?", "Can I add people later?"]);

    tabs[0]!.focus();
    await press(tabs[0]!, "ArrowRight");
    expect(onCategoryChange).toHaveBeenLastCalledWith("Apps");
    expect(document.activeElement).toBe(within(tablist).getByRole("tab", { name: /^Apps/ }));
    expect(within(tablist).getByRole("tab", { name: /^Apps/ }).getAttribute("aria-selected")).toBe("true");
    expect(within(screen.getByRole("tabpanel")).getAllByRole("button").map((b) => b.textContent)).toEqual(["Does it work offline?"]);

    await press(within(tablist).getByRole("tab", { name: /^Apps/ }), "End");
    expect(document.activeElement).toBe(within(tablist).getByRole("tab", { name: /^Data/ }));
    await press(within(tablist).getByRole("tab", { name: /^Data/ }), "ArrowDown");
    expect(document.activeElement).toBe(within(tablist).getByRole("tab", { name: /^Billing/ }));
    await click(within(tablist).getByRole("tab", { name: /^Data/ }));
    expect(screen.getByRole("tabpanel").hasAttribute("aria-labelledby")).toBe(true);
    expect(await violations()).toEqual([]);
  });

  it("keeps the topic the caller chose", async () => {
    const onCategoryChange = vi.fn();
    mount(<FaqSection items={FAQ} variant="columns" category="Data" onCategoryChange={onCategoryChange} />);
    expect(screen.getByRole("tab", { name: /^Data/ }).getAttribute("aria-selected")).toBe("true");
    await click(screen.getByRole("tab", { name: /^Billing/ }));
    expect(onCategoryChange).toHaveBeenLastCalledWith("Billing");
    expect(screen.getByRole("tab", { name: /^Data/ }).getAttribute("aria-selected")).toBe("true");
  });

  it("filters and highlights as you type, ignoring accents, and offers to clear an empty search", async () => {
    mount(<FaqSection items={FAQ} variant="search" defaultValue={[]} />);
    const search = screen.getByRole("searchbox", { name: "Search questions" });
    expect(screen.getByText("4 questions")).toBeTruthy();

    await type(search, "resume");
    expect(screen.getByText("1 answer")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /\?$/ })).toHaveLength(1);
    // The match is in a closed answer, so its words show under the question.
    expect(screen.getByText("résumé", { selector: "mark" })).toBeTruthy();

    await type(search, "seat");
    await click(question("Can I add people later?"));
    expect(within(answers()[0]!).getByText("seat", { selector: "mark" })).toBeTruthy();
    expect(await violations()).toEqual([]);

    await type(search, "invoice");
    expect(screen.getByText("0 answers")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "No answers mention “invoice”" })).toBeTruthy();
    expect(await violations()).toEqual([]);
    await click(screen.getByRole("button", { name: "Clear search" }));
    expect((search as HTMLInputElement).value).toBe("");
    expect(screen.getByText("4 questions")).toBeTruthy();
  });

  it("reports the search to the caller when controlled", async () => {
    function Controlled() {
      const [query, setQuery] = useState("offline");
      return <FaqSection items={FAQ} variant="search" query={query} onQueryChange={setQuery} />;
    }
    mount(<Controlled />);
    expect(screen.getByText("1 answer")).toBeTruthy();
    await type(screen.getByRole("searchbox"), "");
    expect(screen.getByText("4 questions")).toBeTruthy();
  });

  it("ends with a contact card, as a link or a button", async () => {
    const onClick = vi.fn();
    const { unmount } = mount(<FaqSection items={FAQ} contact={{ label: "Still stuck?", description: "Write to us.", href: "/support" }} />);
    expect(screen.getByRole("link", { name: /Still stuck\?/ }).getAttribute("href")).toBe("/support");
    unmount();
    mount(<FaqSection items={FAQ} contact={{ label: "Open a chat", onClick }} />);
    await click(screen.getByRole("button", { name: "Open a chat" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

/* Comparison table -------------------------------------------------------------------------------- */

const CT_COLUMNS: ComparisonTableColumn[] = [
  { id: "folio", name: "Folio", caption: "Free for five people", highlight: true },
  { id: "wiki", name: "Wiki tools" },
  { id: "docs", name: "Shared docs" },
];
const CT_SECTIONS: ComparisonTableSection[] = [
  {
    id: "writing",
    title: "Writing",
    rows: [
      { id: "editor", feature: "Live editing", values: { folio: true, wiki: true, docs: true } },
      { id: "comments", feature: "Inline comments", hint: "Pinned to a paragraph", values: { folio: true, wiki: "partial", docs: true } },
    ],
  },
  {
    id: "security",
    title: "Security",
    rows: [
      { id: "sso", feature: "Single sign-on", values: { folio: true, wiki: { value: true, note: "Business plan" }, docs: false } },
      { id: "history", feature: "Version history", values: { folio: "90 days", wiki: "90 days", docs: "90 days" } },
    ],
  },
];

const rowNames = () => screen.getAllByRole("row").map((row) => within(row).queryByRole("rowheader")?.textContent ?? "");

describe("ComparisonTable", () => {
  it("lays out a table with your column first and spoken values", () => {
    mount(<ComparisonTable columns={CT_COLUMNS} sections={CT_SECTIONS} />);
    const table = screen.getByRole("table", { name: "How we compare" });
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Feature", "FolioFree for five people", "Wiki tools", "Shared docs"]);
    const sso = within(table).getByRole("rowheader", { name: "Single sign-on" }).closest('[role="row"]')!;
    expect(within(sso as HTMLElement).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Included", "IncludedBusiness plan", "Not included"]);
    const comments = within(table).getByRole("rowheader", { name: /Inline comments/ }).closest('[role="row"]')!;
    expect(within(comments as HTMLElement).getAllByRole("cell")[1].textContent).toContain("Partial");
  });

  it("folds away the rows where everyone agrees, and says so", async () => {
    mount(<ComparisonTable columns={CT_COLUMNS} sections={CT_SECTIONS} />);
    const status = screen.getByText("", { selector: "p[aria-live]" });
    expect(status.textContent).toBe("");
    await click(screen.getByRole("switch", { name: "Only differences" }));
    expect(screen.getByRole("switch", { name: "Only differences" }).getAttribute("aria-checked")).toBe("true");
    expect(rowNames()).not.toContain("Live editing");
    expect(rowNames()).not.toContain("Version history");
    expect(rowNames()).toContain("Single sign-on");
    expect(status.textContent).toContain("Showing only the rows that differ");
    expect(await violations()).toEqual([]);
    await click(screen.getByRole("switch", { name: "Only differences" }));
    expect(rowNames()).toContain("Live editing");
    expect(status.textContent).toContain("Showing every row");
  });

  it("hides a section's title when none of its rows differ", async () => {
    const sections = [CT_SECTIONS[0]!, { ...CT_SECTIONS[1]!, rows: [CT_SECTIONS[1]!.rows[1]!] }];
    mount(<ComparisonTable columns={CT_COLUMNS} sections={sections} defaultDifferencesOnly />);
    expect(screen.queryByRole("rowheader", { name: "Security" })).toBeNull();
    expect(screen.getByRole("rowheader", { name: "Writing" })).toBeTruthy();
  });

  it("leaves the switch to the caller when controlled", async () => {
    const onDifferencesOnlyChange = vi.fn();
    mount(<ComparisonTable columns={CT_COLUMNS} sections={CT_SECTIONS} differencesOnly={false} onDifferencesOnlyChange={onDifferencesOnlyChange} />);
    await click(screen.getByRole("switch", { name: "Only differences" }));
    expect(onDifferencesOnlyChange).toHaveBeenLastCalledWith(true);
    expect(rowNames()).toContain("Live editing");
  });

  it("shows your column and one competitor on a narrow block, with a picker", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 390, height: 800, top: 0, left: 0, right: 390, bottom: 800, x: 0, y: 0, toJSON: () => ({}) });
    const onCompareWithChange = vi.fn();
    mount(<ComparisonTable columns={CT_COLUMNS} sections={CT_SECTIONS} onCompareWithChange={onCompareWithChange} />);
    const picker = screen.getByRole("radiogroup", { name: "Compare Folio with" });
    expect(within(picker).getByRole("radio", { name: "Wiki tools" }).getAttribute("aria-checked")).toBe("true");
    const headers = () => screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers()).toEqual(["Feature", "FolioFree for five people", "Wiki tools"]);

    await click(within(picker).getByRole("radio", { name: "Shared docs" }));
    expect(onCompareWithChange).toHaveBeenLastCalledWith("docs");
    expect(headers()).toEqual(["Feature", "FolioFree for five people", "Shared docs"]);
    // Differences now compare the two columns on screen: Inline comments matches between Folio and Shared docs.
    await click(screen.getByRole("switch", { name: "Only differences" }));
    expect(rowNames()).not.toContain("Inline comments");
    expect(rowNames()).toContain("Single sign-on");
    expect(await violations()).toEqual([]);
  });

  it("scrolls inside the block when given a height, as a focusable region", () => {
    mount(<ComparisonTable columns={CT_COLUMNS} sections={CT_SECTIONS} maxHeight={400} />);
    expect(screen.getByRole("region", { name: "How we compare, scrollable" }).getAttribute("tabindex")).toBe("0");
  });
});

/* Plan comparison --------------------------------------------------------------------------------- */

const PC_PLANS: PlanComparisonPlan[] = [
  { id: "solo", name: "Solo", description: "For one person", prices: { monthly: 9, yearly: 7 } },
  { id: "team", name: "Team", description: "For a small studio", prices: { monthly: 16, yearly: 13 } },
];
const PC_FEATURES: PlanComparisonFeature[] = [
  { label: "Projects", values: { solo: "Unlimited", team: "Unlimited" } },
  { label: "Guests", values: { solo: false, team: true } },
  { label: "History", values: { solo: "30 days", team: "1 year" } },
];

/** The block's one status line (Rolling number has its own, silenced). */
const planStatus = () => document.querySelector<HTMLElement>('section > p[role="status"]')!;

describe("PlanComparison", () => {
  it("switches billing and announces the new prices once", async () => {
    const onBillingChange = vi.fn();
    mount(<PlanComparison plans={PC_PLANS} features={PC_FEATURES} onBillingChange={onBillingChange} />);
    const status = planStatus();
    expect(status.textContent).toBe("");
    expect(screen.getByText("Billed month to month")).toBeTruthy();
    await click(screen.getByRole("radio", { name: "Yearly" }));
    expect(onBillingChange).toHaveBeenLastCalledWith("yearly");
    expect(screen.getByRole("radio", { name: "Yearly" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText("Billed yearly")).toBeTruthy();
    expect(status.textContent).toContain("Yearly billing: Solo $7, Team $13 per seat / month");
  });

  it("selects a plan and clears it when chosen again", async () => {
    const onSelectedChange = vi.fn();
    mount(<PlanComparison plans={PC_PLANS} features={PC_FEATURES} onSelectedChange={onSelectedChange} />);
    const team = screen.getByRole("button", { name: "Select Team" });
    expect(team.getAttribute("aria-pressed")).toBe("false");
    await click(team);
    expect(screen.getByRole("button", { name: "Selected" }).getAttribute("aria-pressed")).toBe("true");
    expect(planStatus().textContent).toContain("Team selected");
    expect(onSelectedChange).toHaveBeenLastCalledWith("team");
    expect(await violations()).toEqual([]);
    await click(screen.getByRole("button", { name: "Selected" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(null);
    expect(planStatus().textContent).toContain("Team no longer selected");
  });

  it("keeps the selection and billing the caller passes", async () => {
    const onSelectedChange = vi.fn();
    mount(<PlanComparison plans={PC_PLANS} features={PC_FEATURES} billing="yearly" selected="solo" onSelectedChange={onSelectedChange} />);
    expect(screen.getByRole("radio", { name: "Yearly" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("button", { name: "Selected" })).toBeTruthy();
    await click(screen.getByRole("button", { name: "Select Team" }));
    expect(onSelectedChange).toHaveBeenLastCalledWith("team");
    expect(screen.getByRole("button", { name: "Select Team" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("shows only the rows that differ", async () => {
    mount(<PlanComparison plans={PC_PLANS} features={PC_FEATURES} />);
    expect(screen.getByText("3 of 3 features")).toBeTruthy();
    await click(screen.getByRole("switch", { name: "Show differences only" }));
    expect(screen.getByText("2 of 3 features")).toBeTruthy();
    expect(screen.queryByRole("rowheader", { name: "Projects" })).toBeNull();
    const guests = screen.getByRole("rowheader", { name: "Guests" }).closest('[role="row"]') as HTMLElement;
    expect(within(guests).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Not included", "Included"]);
  });

  it("hides the billing switch with one period, and formats prices", () => {
    mount(<PlanComparison plans={PC_PLANS} features={PC_FEATURES} billingOptions={[{ value: "monthly", label: "Monthly" }]} formatPrice={(n) => `€${n}`} />);
    expect(screen.queryByRole("radiogroup", { name: "Billing period" })).toBeNull();
    expect(screen.getByRole("table", { name: "Solo, Team: plan comparison" })).toBeTruthy();
  });
});

/* Blog grid --------------------------------------------------------------------------------------- */

const author = { name: "Mara Lind" };
const post = (id: string, title: string, category: string, date: string, featured = false): BlogGridPost => ({
  id,
  title,
  category,
  date,
  featured,
  excerpt: `${title}, in a few lines.`,
  readTime: 4,
  author,
  body: <p>{`The whole of ${title}.`}</p>,
});
const POSTS: BlogGridPost[] = [
  post("grids", "Grids that bend", "Design", "2026-11-20", true),
  post("tokens", "Naming tokens", "Design", "2026-11-12"),
  post("queues", "Queues without tears", "Engineering", "2026-11-02"),
  post("pricing", "Pricing in public", "Company", "2026-10-21"),
  post("search", "Search that forgives typos", "Engineering", "2026-10-09"),
  post("hiring", "How we hire", "Company", "2026-09-30"),
];

const titles = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);

describe("BlogGrid", () => {
  it("features one post and pages the rest", async () => {
    const onPageChange = vi.fn();
    mount(<BlogGrid posts={POSTS} pageSize={2} onPageChange={onPageChange} />);
    expect(titles()).toEqual(["Grids that bend", "Naming tokens", "Queues without tears"]);
    const pages = screen.getByRole("navigation", { name: "Blog pages" });
    await click(within(pages).getByRole("button", { name: "Page 2" }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    expect(titles()).toEqual(["Pricing in public", "Search that forgives typos"]);
    expect(within(pages).getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe("page");
  });

  it("filters by category and goes back to the first page", async () => {
    const onCategoryChange = vi.fn();
    mount(<BlogGrid posts={POSTS} pageSize={2} onCategoryChange={onCategoryChange} />);
    await click(screen.getByRole("button", { name: "Page 3" }));
    const chips = screen.getByRole("radiogroup", { name: "Filter by category" });
    expect(within(chips).getByRole("radio", { name: "All 6" }).getAttribute("aria-checked")).toBe("true");
    await click(within(chips).getByRole("radio", { name: "Engineering 2" }));
    expect(onCategoryChange).toHaveBeenLastCalledWith("Engineering");
    expect(titles()).toEqual(["Queues without tears", "Search that forgives typos"]);
    expect(screen.queryByRole("navigation", { name: "Blog pages" })).toBeNull();
    await click(within(chips).getByRole("radio", { name: "All 6" }));
    expect(onCategoryChange).toHaveBeenLastCalledWith(null);
    expect(titles()[0]).toBe("Grids that bend");
  });

  it("opens a post in place and returns focus to it on the way back", async () => {
    const onPostOpen = vi.fn();
    mount(<BlogGrid posts={POSTS} onPostOpen={onPostOpen} />);
    await click(screen.getByRole("button", { name: "Queues without tears" }));
    expect(onPostOpen).toHaveBeenLastCalledWith(expect.objectContaining({ id: "queues" }));
    const back = screen.getByRole("button", { name: "All posts" });
    expect(document.activeElement).toBe(back);
    expect(screen.getByRole("heading", { level: 2, name: "Queues without tears" })).toBeTruthy();
    expect(screen.getByText("The whole of Queues without tears.")).toBeTruthy();
    expect(screen.queryByRole("radiogroup", { name: "Filter by category" })).toBeNull();
    expect(await violations()).toEqual([]);

    await click(back);
    await settle();
    expect(screen.getByRole("heading", { level: 2, name: "From the blog" })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Queues without tears" }));
  });

  it("links out instead with getHref, and keeps the caller's category", async () => {
    const onCategoryChange = vi.fn();
    mount(<BlogGrid posts={POSTS} getHref={(p) => `/blog/${p.id}`} category="Company" onCategoryChange={onCategoryChange} />);
    expect(screen.getByRole("link", { name: "Pricing in public" }).getAttribute("href")).toBe("/blog/pricing");
    expect(screen.queryByRole("button", { name: "Pricing in public" })).toBeNull();
    await click(screen.getByRole("radio", { name: "Design 2" }));
    expect(onCategoryChange).toHaveBeenLastCalledWith("Design");
    expect(titles()).toEqual(["Pricing in public", "How we hire"]);
    expect(await violations()).toEqual([]);
  });
});

/* Changelog feed ---------------------------------------------------------------------------------- */

const CF: ChangelogFeedEntry[] = [
  { id: "views", date: "2026-12-02", version: "4.2.0", kind: "new", title: "Saved views", summary: "Pin a filtered list.", details: ["Drag to reorder.", "Share with a link."] },
  { id: "speed", date: "2026-11-18", version: "4.1.2", kind: "improved", title: "Faster search", summary: "Results in half the time.", details: ["Typo tolerance."] },
  { id: "dates", date: "2026-11-04", version: "4.1.1", kind: "fixed", title: "Dates in Safari", summary: "No more blank pickers." },
  {
    id: "export",
    date: "2026-10-20",
    version: "4.1.0",
    kind: "new",
    title: "Export from the terminal",
    summary: "One command for a month of hours.",
    media: { type: "code", title: "export.sh", code: "hours export --month 2026-10", language: "bash" },
  },
];

describe("ChangelogFeed", () => {
  it("opens the newest entry and toggles others with aria-expanded", async () => {
    mount(<ChangelogFeed entries={CF} />);
    const region = screen.getByRole("region", { name: "Release notes" });
    expect(region.getAttribute("tabindex")).toBe("0");
    const views = within(region).getByRole("button", { name: /Saved views/ });
    expect(views.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(views.getAttribute("aria-controls")!)?.textContent).toContain("Drag to reorder.");

    const exportRow = within(region).getByRole("button", { name: /Export from the terminal/ });
    await click(exportRow);
    expect(exportRow.getAttribute("aria-expanded")).toBe("true");
    expect(views.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(exportRow.getAttribute("aria-controls")!)?.textContent).toContain("hours export --month 2026-10");
    expect(await violations()).toEqual([]);
    await click(views);
    expect(views.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Drag to reorder.")).toBeNull();
  });

  it("leaves open entries to the caller when controlled", async () => {
    const onValueChange = vi.fn();
    mount(<ChangelogFeed entries={CF} value={[]} onValueChange={onValueChange} />);
    const speed = screen.getByRole("button", { name: /Faster search/ });
    expect(speed.getAttribute("aria-expanded")).toBe("false");
    await click(speed);
    expect(onValueChange).toHaveBeenLastCalledWith(["speed"]);
    expect(speed.getAttribute("aria-expanded")).toBe("false");
  });

  it("filters by kind with counts, and says how many show", async () => {
    const onFilterChange = vi.fn();
    mount(<ChangelogFeed entries={CF} onFilterChange={onFilterChange} />);
    const chips = screen.getByRole("group", { name: "Filter by kind" });
    expect(screen.getByText("Showing all 4 updates")).toBeTruthy();
    await click(within(chips).getByRole("button", { name: "New 2" }));
    expect(onFilterChange).toHaveBeenLastCalledWith(["new"]);
    expect(within(chips).getByRole("button", { name: "New 2" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Showing 2 of 4 updates")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Faster search/ })).toBeNull();
    await click(within(chips).getByRole("button", { name: "Fixed 1" }));
    expect(screen.getByText("Showing 3 of 4 updates")).toBeTruthy();
    await click(within(chips).getByRole("button", { name: /^Show all/ }));
    expect(onFilterChange).toHaveBeenLastCalledWith([]);
    expect(screen.getByText("Showing all 4 updates")).toBeTruthy();
  });

  it("jumps to a month from the month bar", async () => {
    const scrollTo = vi.spyOn(Element.prototype, "scrollTo");
    mount(<ChangelogFeed entries={CF} />);
    const months = screen.getByRole("navigation", { name: "Jump to month" });
    expect(within(months).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["Jump to December 2026", "Jump to November 2026", "Jump to October 2026"]);
    expect(within(months).getByRole("button", { name: "Jump to December 2026" }).getAttribute("aria-current")).toBe("true");
    await click(within(months).getByRole("button", { name: "Jump to October 2026" }));
    expect(scrollTo).toHaveBeenCalled();
    expect(within(months).getByRole("button", { name: "Jump to October 2026" }).getAttribute("aria-current")).toBe("true");
    expect(within(months).getByRole("button", { name: "Jump to December 2026" }).hasAttribute("aria-current")).toBe(false);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["December 2026", "November 2026", "October 2026"]);
  });

  it("subscribes: checks the address, waits for the promise, then offers Undo", async () => {
    const pending = deferred();
    const onSubscribe = vi.fn(() => pending.promise);
    mount(<ChangelogFeed entries={CF} onSubscribe={onSubscribe} />);
    await click(screen.getByRole("button", { name: "Subscribe" }));
    const field = screen.getByRole("textbox", { name: "Email address for release notes" });
    expect(document.activeElement).toBe(field);

    await type(field, "ana@studio");
    await click(screen.getByRole("button", { name: "Subscribe to release notes" }));
    expect(onSubscribe).not.toHaveBeenCalled();
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(describedBy(field)).toBe("Enter a valid email address");
    expect(await violations()).toEqual([]);

    await type(field, " ana@studio.dev ");
    expect(field.hasAttribute("aria-invalid")).toBe(false);
    await click(screen.getByRole("button", { name: "Subscribe to release notes" }));
    expect(onSubscribe).toHaveBeenCalledWith("ana@studio.dev");
    expect(screen.getByRole("button", { name: "Subscribe to release notes" }).getAttribute("aria-disabled")).toBe("true");
    expect(field.hasAttribute("readonly")).toBe(true);

    await act(async () => pending.resolve());
    await settle();
    const undo = screen.getByRole("button", { name: "Undo subscription for ana@studio.dev" });
    expect(document.activeElement).toBe(undo);
    expect(screen.getByText("Subscribed. Updates will go to ana@studio.dev.")).toBeTruthy();
    expect(await violations()).toEqual([]);

    await click(undo);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Subscribe" }));
  });

  it("shows the error a rejected subscription gives", async () => {
    const onSubscribe = vi.fn(() => Promise.reject(new Error("That address is already on the list")));
    mount(<ChangelogFeed entries={CF} onSubscribe={onSubscribe} />);
    await click(screen.getByRole("button", { name: "Subscribe" }));
    const field = screen.getByRole("textbox", { name: "Email address for release notes" });
    await type(field, "ana@studio.dev");
    await click(screen.getByRole("button", { name: "Subscribe to release notes" }));
    await settle();
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(describedBy(field)).toBe("That address is already on the list");
    expect(document.activeElement).toBe(field);
  });

  it("backs out of the field with Escape without letting the key reach a dialog, and on blur when empty", async () => {
    const outer = vi.fn();
    mount(
      <div onKeyDown={outer}>
        <ChangelogFeed entries={CF} onSubscribe={() => undefined} />
      </div>,
    );
    await click(screen.getByRole("button", { name: "Subscribe" }));
    await press(screen.getByRole("textbox", { name: "Email address for release notes" }), "Escape");
    expect(outer).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Subscribe" }));

    await click(screen.getByRole("button", { name: "Subscribe" }));
    await act(async () => {
      fireEvent.blur(screen.getByRole("textbox", { name: "Email address for release notes" }), { relatedTarget: document.body });
    });
    await settle();
    expect(screen.queryByRole("textbox", { name: "Email address for release notes" })).toBeNull();
    expect(screen.getByRole("button", { name: "Subscribe" })).toBeTruthy();
  });
});

/* Newsletter signup, with the stack of past issues ----------------------------------------------- */

const issue = (number: number, subject: string) => ({ number, date: `Dec ${number - 20}, 2026`, subject, stories: [{ title: `${subject}: the long read`, minutes: 6 }] });
const PUBLICATION: NewsletterSignupPublication = {
  name: "Kiln Dispatch",
  upcoming: issue(25, "Tokens, not hex"),
  recent: [issue(24, "Quiet focus rings"), issue(23, "Type at small sizes"), issue(22, "Contrast in the dark")],
};

describe("NewsletterSignup with issues", () => {
  it("puts the upcoming issue, addressed to the reader, on top of the stack on success", async () => {
    mount(<NewsletterSignup issues={PUBLICATION} onSubscribe={() => Promise.resolve()} />);
    expect(screen.getByRole("article", { name: "Kiln Dispatch, issue 24" }).textContent).toContain("Quiet focus rings");
    // The issues behind the front one are decoration.
    expect(screen.getAllByRole("article")).toHaveLength(1);

    await type(screen.getByRole("textbox", { name: "Email address" }), "ana@studio.dev");
    await click(screen.getByRole("button", { name: "Subscribe" }));
    await settle();
    const front = screen.getByRole("article", { name: "Kiln Dispatch, issue 25" });
    expect(front.textContent).toContain("Tokens, not hex");
    expect(front.textContent).toContain("To ana@studio.dev");
    expect(screen.queryByText("Contrast in the dark")).toBeNull();
    expect(await violations()).toEqual([]);
  });

  it("shows no stack without issues", () => {
    mount(<NewsletterSignup onSubscribe={() => undefined} />);
    expect(screen.queryByRole("article")).toBeNull();
  });
});

/* Stats band, with visuals ------------------------------------------------------------------------ */

const BAND: BandStat[] = [
  { value: 184, label: "Teams", detail: "Up from 141 in June", visual: { kind: "trend", values: [141, 148, 162, 171, 184] } },
  { value: 99.98, decimals: 2, suffix: "%", label: "Uptime", visual: { kind: "uptime", days: [100, 100, 99.4, 100, 100, 100, 100] } },
  { value: 42, suffix: "ms", label: "Median response", visual: { kind: "distribution", bins: [2, 6, 9, 5, 2], max: 100, marker: 42 } },
  { value: 31, label: "Countries", visual: { kind: "map", points: [[13.4, 52.5], [-9.1, 38.7], [174.8, -41.3]] } },
];

describe("StatsBand with visuals", () => {
  it("draws one decorative visual per stat, hidden from assistive technology", async () => {
    const { container } = mount(<StatsBand stats={BAND} title="In numbers" />);
    const visuals = container.querySelectorAll("dd[aria-hidden]");
    expect(visuals).toHaveLength(BAND.length);
    visuals.forEach((dd) => expect(dd.firstElementChild).not.toBeNull());
    expect(screen.getByText("Up from 141 in June").tagName).toBe("DD");
    expect(await violations()).toEqual([]);
  });

  it("leaves the stats as they were without visuals", () => {
    const { container } = mount(<StatsBand stats={BAND.map(({ visual: _, ...rest }) => rest)} />);
    expect(container.querySelectorAll("dd[aria-hidden]")).toHaveLength(0);
  });
});

/** Each label as ⟨key⟩, with the slots of the ones that hold a value, so a test sees which of its words show. */
const mark = (keys: string[], slots: Record<string, string> = {}) => Object.fromEntries(keys.map((k) => [k, slots[k] ? `⟨${k} ${slots[k]}⟩` : `⟨${k}⟩`]));
/** What a person reads or hears on the page: its text, and the names, tooltips and placeholders. */
const heard = () =>
  [document.body.textContent, ...Array.from(document.body.querySelectorAll("*"), (el) => ["aria-label", "title", "placeholder", "aria-valuetext"].map((a) => el.getAttribute(a) ?? "").join(" "))].join(" ");
/** The keys whose word is nowhere on the page. */
const unheard = (keys: string[]) => keys.filter((k) => !heard().includes(`⟨${k}`));

describe("Content blocks in another language", () => {
  it("FaqSection, its topics, its search and its empty search", async () => {
    const keys = ["general", "topics", "search", "noAnswers", "noAnswersHint", "clearSearch"];
    const labels = { ...mark(keys, { noAnswers: "{query}" }), answers: (n: number) => `⟨answers ${n}⟩`, questions: (n: number) => `⟨questions ${n}⟩` };
    const items = [...FAQ, { id: "misc", question: "Who are you?", answer: "A small team." }];
    const { unmount } = mount(<FaqSection items={items} variant="columns" labels={labels} />);
    expect(screen.getByRole("tablist", { name: "⟨topics⟩" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /⟨general⟩/ })).toBeTruthy();
    unmount();
    mount(<FaqSection items={FAQ} variant="search" labels={labels} />);
    const field = screen.getByRole("searchbox", { name: "⟨search⟩" });
    expect(screen.getByText("⟨questions 4⟩")).toBeTruthy();
    await type(field, "trial");
    expect(screen.getByText("⟨answers 1⟩")).toBeTruthy();
    await type(field, "zzz");
    expect(screen.getByRole("heading", { name: "⟨noAnswers zzz⟩" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "⟨clearSearch⟩" })).toBeTruthy();
    expect(unheard(["noAnswersHint"])).toEqual([]);
  });

  it("ComparisonTable, wide and on a phone, and what it announces", async () => {
    const keys = ["included", "partial", "notIncluded", "onlyDifferences", "compareWith", "scrollable", "comparison", "feature", "showingDifferences", "showingAll"];
    const labels = mark(keys, { compareWith: "{name}", scrollable: "{title}" });
    const { unmount } = mount(<ComparisonTable columns={CT_COLUMNS} sections={CT_SECTIONS} title={<b>Compare</b>} maxHeight={400} labels={labels} />);
    expect(screen.getByRole("region", { name: "⟨scrollable ⟨comparison⟩⟩" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "⟨feature⟩" })).toBeTruthy();
    expect(unheard(["included", "partial", "notIncluded"])).toEqual([]);
    const toggle = screen.getByRole("switch", { name: "⟨onlyDifferences⟩" });
    await click(toggle);
    expect(unheard(["showingDifferences"])).toEqual([]);
    await click(toggle);
    expect(unheard(["showingAll"])).toEqual([]);
    unmount();
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 390, height: 800, top: 0, left: 0, right: 390, bottom: 800, x: 0, y: 0, toJSON: () => ({}) });
    mount(<ComparisonTable columns={CT_COLUMNS} sections={CT_SECTIONS} labels={labels} />);
    expect(screen.getByRole("radiogroup", { name: "⟨compareWith Folio⟩" })).toBeTruthy();
  });

  it("PlanComparison, its prices in the locale, and what it announces", async () => {
    const keys = ["included", "notIncluded", "billingPeriod", "featureCount", "differencesOnly", "selected", "select", "planSelected", "planDeselected"];
    const labels = {
      ...mark(keys, { featureCount: "{shown} {total}", select: "{plan}", planSelected: "{plan}", planDeselected: "{plan}" }),
      table: (plans: string[]) => `⟨table ${plans.join("+")}⟩`,
      billingChanged: (period: string, prices: { plan: string; price: string }[], unit: string) => `⟨billingChanged ${period} ${prices.map((p) => `${p.plan}=${p.price}`).join(" ")} ${unit}⟩`,
    };
    mount(<PlanComparison plans={PC_PLANS} features={PC_FEATURES} locale="de-DE" labels={labels} />);
    expect(screen.getByRole("table", { name: "⟨table Solo+Team⟩" })).toBeTruthy();
    expect(screen.getByRole("switch", { name: "⟨differencesOnly⟩" })).toBeTruthy();
    expect(unheard(["included", "notIncluded", "featureCount"])).toEqual([]);
    await click(within(screen.getByRole("radiogroup", { name: "⟨billingPeriod⟩" })).getByRole("radio", { name: "Yearly" }));
    expect(planStatus().textContent).toBe("⟨billingChanged Yearly Solo=7\u00a0$ Team=13\u00a0$ per seat / month⟩");
    await click(screen.getByRole("button", { name: "⟨select Team⟩" }));
    expect(planStatus().textContent).toBe("⟨planSelected Team⟩");
    await click(screen.getByRole("button", { name: "⟨selected⟩" }));
    expect(planStatus().textContent).toBe("⟨planDeselected Team⟩");
  });

  it("BlogGrid, its pager's words, the reader and an empty category", async () => {
    const keys = ["readTime", "allPosts", "filterByCategory", "all", "posts", "pages"];
    const labels = { ...mark(keys, { readTime: "{minutes}" }), noPosts: (category: string | null) => `⟨noPosts ${category}⟩` };
    const { unmount } = mount(<BlogGrid posts={POSTS} pageSize={2} labels={labels} paginationLabels={{ next: "⟨next⟩" }} />);
    const chips = screen.getByRole("radiogroup", { name: "⟨filterByCategory⟩" });
    expect(within(chips).getByRole("radio", { name: /⟨all⟩/ })).toBeTruthy();
    const pages = screen.getByRole("navigation", { name: "⟨pages⟩" });
    expect(within(pages).getByRole("button", { name: "⟨next⟩" })).toBeTruthy();
    expect(unheard(["readTime", "posts"])).toEqual([]);
    await click(screen.getByRole("button", { name: "Grids that bend" }));
    expect(screen.getByRole("button", { name: "⟨allPosts⟩" })).toBeTruthy();
    unmount();
    mount(<BlogGrid posts={POSTS} categories={["Design", "Travel"]} defaultCategory="Travel" labels={labels} />);
    expect(screen.getByText("⟨noPosts Travel⟩")).toBeTruthy();
  });

  it("ChangelogFeed, its filter, months and subscription", async () => {
    const keys = [
      "subscribe", "email", "emailPlaceholder", "send", "invalidEmail", "failed", "subscribed", "subscribedTo", "undo", "undoFor",
      "filterByKind", "showAll", "updates", "ofUpdates", "showingAll", "showing", "noUpdates", "jumpToMonth", "jumpTo", "undated",
      "releaseNotes", "noUpdatesOfKind", "version",
    ];
    const labels = {
      ...mark(keys, { subscribedTo: "{email}", undoFor: "{email}", ofUpdates: "{total}", showingAll: "{total}", showing: "{shown} {total}", jumpTo: "{month}", version: "{version}" }),
      monthCount: (n: number) => `⟨monthCount ${n}⟩`,
    };
    const entries = [...CF, { id: "old", date: "", version: "1.0.0", kind: "fixed" as const, title: "Old fix", summary: "From long ago." }];
    const pending = deferred();
    mount(<ChangelogFeed entries={entries} onSubscribe={() => pending.promise} labels={labels} />);
    const kinds = screen.getByRole("group", { name: "⟨filterByKind⟩" });
    expect(screen.getByRole("navigation", { name: "⟨jumpToMonth⟩" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "⟨jumpTo December 2026⟩" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "⟨releaseNotes⟩" })).toBeTruthy();
    expect(unheard(["updates", "showingAll", "monthCount", "undated", "version"])).toEqual([]);
    await click(within(kinds).getByRole("button", { name: /New/ }));
    expect(unheard(["ofUpdates", "showing", "showAll"])).toEqual([]);

    await click(screen.getByRole("button", { name: "⟨subscribe⟩" }));
    const field = screen.getByRole("textbox", { name: "⟨email⟩" });
    expect(field.getAttribute("placeholder")).toBe("⟨emailPlaceholder⟩");
    await type(field, "ana@studio");
    await click(screen.getByRole("button", { name: "⟨send⟩" }));
    expect(unheard(["invalidEmail"])).toEqual([]);
    await type(field, "ana@studio.dev");
    await click(screen.getByRole("button", { name: "⟨send⟩" }));
    await act(async () => pending.resolve());
    await settle();
    expect(screen.getByRole("button", { name: "⟨undoFor ana@studio.dev⟩" }).textContent).toBe("⟨undo⟩");
    expect(unheard(["subscribed", "subscribedTo"])).toEqual([]);
  });

  it("ChangelogFeed says a rejected subscription failed, and when a filter leaves nothing", async () => {
    const labels = { failed: "⟨failed⟩", noUpdates: "⟨noUpdates⟩", noUpdatesOfKind: "⟨noUpdatesOfKind⟩" };
    mount(<ChangelogFeed entries={CF.filter((e) => e.kind !== "fixed")} defaultFilter={["fixed"]} onSubscribe={() => Promise.reject(new Error(""))} labels={labels} />);
    expect(unheard(["noUpdates", "noUpdatesOfKind"])).toEqual([]);
    await click(screen.getByRole("button", { name: "Subscribe" }));
    await type(screen.getByRole("textbox"), "ana@studio.dev");
    await click(screen.getByRole("button", { name: "Subscribe to release notes" }));
    await settle();
    expect(unheard(["failed"])).toEqual([]);
  });
});
