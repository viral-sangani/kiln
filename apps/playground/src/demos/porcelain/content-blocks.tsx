import { Button, SegmentedControl } from "@kiln/ui/porcelain";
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
  type FaqSectionVariant,
  type PlanComparisonFeature,
  type PlanComparisonPlan,
} from "@kiln/ui/porcelain/blocks";
import { ArrowUpRight, Compass, Layers, PenLine, Rss, Ruler, Sparkles, Timer, Users, type LucideIcon } from "lucide-react";
import { useState } from "react";
import type { Demo } from "../types";

// Sample data is invented for the playground. The blocks take everything through props.

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/* FAQ section ------------------------------------------------------------------------------------ */

const FAQ_ITEMS: FaqSectionItem[] = [
  { category: "Billing", question: "Is there a free plan?", answer: "Yes. Solo is free for one person with up to three active projects, and it never expires." },
  { category: "Billing", question: "Can I change plans later?", answer: "Any time. Upgrades apply at once and are prorated; downgrades take effect at the end of the billing period." },
  { category: "Billing", question: "Do you offer discounts for nonprofits?", answer: "Registered nonprofits and schools get 50% off Team. Write to us from your organisation's address to apply." },
  { category: "Tracking", question: "Can I log time without a timer?", answer: "Yes. Type a duration such as 1h 30m into any day, or drag across the week view to fill a block." },
  { category: "Tracking", question: "What happens if I forget to stop the timer?", answer: "After ten idle minutes Hourglass asks whether to keep, trim or discard the time, so a lunch break never ends up on an invoice." },
  { category: "Tracking", question: "Does it work offline?", answer: "The desktop and phone apps record offline and sync when you reconnect. Edits made on two devices are merged entry by entry." },
  { category: "Teams", question: "How do approvals work?", answer: "A lead reviews each person's week, adds notes and approves it. Approved weeks are locked, so invoices always match." },
  { category: "Teams", question: "Can clients see our time?", answer: "Only if you share a project report. Each report is a read-only link you can revoke whenever you like." },
  { category: "Security", question: "Where is our data stored?", answer: "In the EU (Frankfurt) or the US (Oregon), chosen when you create the workspace. Backups stay in the same region." },
  { category: "Security", question: "Do you support single sign-on?", answer: "Team and Studio support SAML and OpenID Connect, with automatic provisioning through SCIM." },
];

const FAQ_LAYOUTS = [
  { value: "accordion", label: "Accordion" },
  { value: "columns", label: "Topics" },
  { value: "search", label: "Search" },
];

function FaqSectionDemo() {
  const [variant, setVariant] = useState<FaqSectionVariant>("accordion");
  return (
    <div className="grid w-full gap-4">
      <SegmentedControl aria-label="FAQ layout" size="sm" options={FAQ_LAYOUTS} value={variant} onValueChange={(next) => setVariant(next as FaqSectionVariant)} className="justify-self-center" />
      <FaqSection
        variant={variant}
        items={FAQ_ITEMS}
        description="Everything about plans, tracking and keeping your team's hours safe."
        contact={{ label: "Can't find your answer?", description: "Write to support and a person replies by the next working day.", href: "#support" }}
      />
    </div>
  );
}

/* Comparison table ------------------------------------------------------------------------------- */

const CT_COLUMNS: ComparisonTableColumn[] = [
  { id: "folio", name: "Folio", caption: "Free for five people", highlight: true },
  { id: "wiki", name: "Wiki tools", caption: "Per seat" },
  { id: "docs", name: "Shared docs", caption: "Bundled with mail" },
];

const CT_SECTIONS: ComparisonTableSection[] = [
  {
    id: "writing",
    title: "Writing",
    rows: [
      { id: "editor", feature: "Live editing together", values: { folio: true, wiki: "partial", docs: true } },
      { id: "comments", feature: "Inline comments", hint: "Comments stay with the paragraph they are on", values: { folio: true, wiki: true, docs: true } },
      { id: "templates", feature: "Page templates", values: { folio: "40+", wiki: "12", docs: { value: "partial", note: "Only for new files" } } },
      { id: "markdown", feature: "Markdown shortcuts", values: { folio: true, wiki: true, docs: false } },
    ],
  },
  {
    id: "publishing",
    title: "Publishing",
    rows: [
      { id: "domain", feature: "Custom domain", values: { folio: true, wiki: { value: true, note: "Business plan" }, docs: false } },
      { id: "search", feature: "Full-text search for readers", values: { folio: true, wiki: true, docs: false } },
      { id: "versions", feature: "Versioned docs", hint: "Keep 2.x and 3.x side by side", values: { folio: true, wiki: false, docs: false } },
    ],
  },
  {
    id: "teams",
    title: "Teams",
    rows: [
      { id: "sso", feature: "Single sign-on", values: { folio: true, wiki: true, docs: true } },
      { id: "groups", feature: "Permission groups", values: { folio: true, wiki: true, docs: "partial" } },
      { id: "audit", feature: "Audit log", values: { folio: "1 year", wiki: "90 days", docs: false } },
    ],
  },
];

/* Plan comparison -------------------------------------------------------------------------------- */

const PC_PLANS: PlanComparisonPlan[] = [
  { id: "team", name: "Team", description: "For a team sharing one workspace", prices: { monthly: 12, yearly: 10 } },
  { id: "studio", name: "Studio", description: "For a studio with clients", prices: { monthly: 24, yearly: 20 } },
];

const PC_FEATURES: PlanComparisonFeature[] = [
  { label: "Projects", values: { team: "Unlimited", studio: "Unlimited" } },
  { label: "Workspaces", values: { team: "1", studio: "3 workspaces" } },
  { label: "Client portals", values: { team: false, studio: true } },
  { label: "Invoices from tracked time", values: { team: true, studio: true } },
  { label: "Approvals", values: { team: "One reviewer", studio: "Multi-step" } },
  { label: "Audit log", values: { team: "30 days", studio: "1 year" } },
  { label: "Single sign-on", values: { team: false, studio: true } },
  { label: "Support", values: { team: "Email", studio: "Priority, with a named contact" } },
];

const PC_BILLING = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", note: "Two months free when you pay for a year" },
];

/* Blog grid -------------------------------------------------------------------------------------- */

/** Cover art made from theme surfaces, standing in for a photo. */
function BlogCover({ icon: Icon, pattern }: { icon: LucideIcon; pattern: "rings" | "tiles" | "bars" }) {
  return (
    <div aria-hidden className="relative grid size-full place-items-center overflow-hidden bg-tint">
      {pattern === "rings" &&
        [88, 64, 40].map((size) => <span key={size} className="absolute rounded-full border border-rail-strong" style={{ width: `${size}%`, aspectRatio: "1" }} />)}
      {pattern === "tiles" && (
        <span className="absolute inset-[12%] grid grid-cols-6 gap-2 opacity-70">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className={`rounded-mini ${i % 5 === 1 ? "bg-rail-strong" : "bg-rail"}`} />
          ))}
        </span>
      )}
      {pattern === "bars" && (
        <span className="absolute inset-x-[14%] bottom-0 flex h-3/4 items-end gap-2">
          {[38, 62, 48, 80, 56, 92, 70].map((h, i) => (
            <span key={i} className="flex-1 rounded-t-mini bg-rail" style={{ height: `${h}%` }} />
          ))}
        </span>
      )}
      <span className="relative grid size-14 place-items-center rounded-full bg-panel text-ink-muted shadow-resting">
        <Icon size={22} strokeWidth={1.5} />
      </span>
    </div>
  );
}

const BG_POSTS: BlogGridPost[] = [
  {
    id: "tokens-after-rebrand",
    featured: true,
    title: "What our tokens looked like after the rebrand",
    excerpt: "We changed every colour in the product in one afternoon. Here is the naming that made it possible, and the three places it still broke.",
    category: "Design",
    date: "2026-11-04",
    readTime: 7,
    author: { name: "Noor Haddad" },
    cover: <BlogCover icon={Layers} pattern="rings" />,
    body: (
      <>
        <p>The rebrand brief arrived on a Monday: a warmer neutral, a new accent and softer corners everywhere. By Thursday it was live.</p>
        <p>That only worked because nothing in the product named a colour. Buttons asked for the accent, cards for a panel, and text for ink.</p>
      </>
    ),
  },
  {
    id: "offline-sync",
    title: "Merging edits from two phones that were offline",
    excerpt: "Entry-level merges beat last-write-wins for time sheets. How we decide which change survives.",
    category: "Engineering",
    date: "2026-10-28",
    readTime: 9,
    author: { name: "Tomás Rivera" },
    cover: <BlogCover icon={Timer} pattern="bars" />,
  },
  {
    id: "approvals-interviews",
    title: "Twelve interviews about approving time sheets",
    excerpt: "Leads don't want another dashboard. They want Friday afternoon back.",
    category: "Product",
    date: "2026-10-15",
    readTime: 6,
    author: { name: "Grace Okafor" },
    cover: <BlogCover icon={Users} pattern="tiles" />,
  },
  {
    id: "type-scale",
    title: "A type scale that still reads at 12 px",
    excerpt: "Why our smallest size has more letter spacing than the rest, and where we refuse to go smaller.",
    category: "Design",
    date: "2026-10-02",
    readTime: 5,
    author: { name: "Noor Haddad" },
    cover: <BlogCover icon={Ruler} pattern="tiles" />,
  },
  {
    id: "frankfurt-region",
    title: "Opening the Frankfurt region",
    excerpt: "Workspaces can now keep every hour, invoice and backup inside the EU.",
    category: "Company",
    date: "2026-09-21",
    readTime: 3,
    author: { name: "Lena Fischer" },
    cover: <BlogCover icon={Compass} pattern="rings" />,
  },
  {
    id: "idle-detection",
    title: "Idle detection without spying",
    excerpt: "We ask about the gap instead of guessing. Nothing about your screen leaves your device.",
    category: "Engineering",
    date: "2026-09-09",
    readTime: 8,
    author: { name: "Tomás Rivera" },
    cover: <BlogCover icon={Sparkles} pattern="bars" />,
  },
  {
    id: "writing-changelog",
    title: "How we write the changelog",
    excerpt: "One sentence for what changed, one for why you'd care, and never the word \"various\".",
    category: "Product",
    date: "2026-08-26",
    readTime: 4,
    author: { name: "Grace Okafor" },
    cover: <BlogCover icon={PenLine} pattern="tiles" />,
  },
  {
    id: "four-day-week",
    title: "A year of four-day weeks",
    excerpt: "What we stopped doing, what we automated, and the meeting we miss.",
    category: "Company",
    date: "2026-08-12",
    readTime: 6,
    author: { name: "Lena Fischer" },
    cover: <BlogCover icon={Timer} pattern="rings" />,
  },
];

/* Changelog feed --------------------------------------------------------------------------------- */

const CF_ENTRIES: ChangelogFeedEntry[] = [
  {
    id: "saved-views",
    date: "2026-12-09",
    version: "3.9.0",
    kind: "new",
    title: "Saved views",
    summary: "Pin a filtered list to the sidebar and come back to it in one click.",
    details: ["Save any combination of filters, sort and grouping.", "Drag pinned views to reorder them.", "Share a view with your team, or keep it to yourself."],
  },
  {
    id: "csv-export",
    date: "2026-12-02",
    version: "3.8.2",
    kind: "improved",
    title: "Faster CSV exports",
    summary: "Exports of a year of entries now finish in seconds instead of minutes.",
    details: ["Large exports stream as they are built, so the download starts at once."],
  },
  {
    id: "timer-drift",
    date: "2026-12-02",
    version: "3.8.2",
    kind: "fixed",
    title: "Timers no longer drift after sleep",
    summary: "A laptop waking from sleep could add a few seconds to a running timer.",
  },
  {
    id: "invoice-cli",
    date: "2026-11-18",
    version: "3.8.0",
    kind: "new",
    title: "Invoices from the command line",
    summary: "Export approved time as an invoice draft from your terminal or a CI job.",
    details: ["Authenticate with a workspace token.", "Drafts land in Invoices for a final check before sending."],
    media: {
      type: "code",
      title: "export-invoices.sh",
      language: "bash",
      code: "hourglass invoices draft \\\n  --client northwind \\\n  --period 2026-11 \\\n  --approved-only",
    },
  },
  {
    id: "week-view",
    date: "2026-11-04",
    version: "3.7.0",
    kind: "improved",
    title: "A calmer week view",
    summary: "Days with no entries fold away, and totals sit beside each day instead of below.",
  },
  {
    id: "rounding",
    date: "2026-10-27",
    version: "3.6.3",
    kind: "fixed",
    title: "Rounding on invoices matches the report",
    summary: "Invoices rounded each entry while reports rounded the total; both now round the total.",
  },
  {
    id: "approvals-notes",
    date: "2026-10-14",
    version: "3.6.0",
    kind: "new",
    title: "Notes on approvals",
    summary: "Leave a note when you approve or send back a week.",
    details: ["Notes appear beside the week for the person who logged it.", "Sent-back weeks show what to change at the top."],
  },
  {
    id: "keyboard-entry",
    date: "2026-09-30",
    version: "3.5.1",
    kind: "improved",
    title: "Keyboard entry everywhere",
    summary: "Type durations like 1h 30m in any cell, and move between days with the arrow keys.",
  },
  {
    id: "timezone-fix",
    date: "2026-09-16",
    version: "3.5.0",
    kind: "fixed",
    title: "Entries near midnight stay on the right day",
    summary: "Entries logged across midnight in another time zone could move to the next day.",
  },
];

/* The demos -------------------------------------------------------------------------------------- */

export const contentBlocksDemos: Demo[] = [
  {
    slug: "faq-section",
    name: "FAQ section",
    category: "blocks",
    origin: "ported",
    summary: "A frequently asked questions section as an accordion, a list split into topics, or a searchable list that highlights matches.",
    keywords: ["FAQ", "frequently asked questions", "help center", "questions and answers", "accordion", "support page", "knowledge base"],
    span: "full",
    render: () => <FaqSectionDemo />,
  },
  {
    slug: "comparison-table",
    name: "Comparison table",
    category: "blocks",
    origin: "ported",
    summary: "A table that compares your product with alternatives feature by feature, with a sticky header, grouped rows and a switch to show only the differences.",
    keywords: ["feature comparison", "us vs them", "competitor table", "versus page", "feature matrix", "checkmark table", "alternatives"],
    span: "full",
    render: () => (
      <ComparisonTable
        columns={CT_COLUMNS}
        sections={CT_SECTIONS}
        description="How Folio stacks up for teams that write and publish documentation."
        columnAction={
          <Button size="sm" variant="primary">
            Start free
          </Button>
        }
      />
    ),
  },
  {
    slug: "plan-comparison",
    name: "Plan comparison",
    category: "blocks",
    origin: "ported",
    summary: "Two or three plans side by side with a billing switch whose prices roll, a feature list that can hide shared rows, and a button to choose a plan.",
    keywords: ["pricing table", "plan picker", "compare plans", "pricing comparison", "monthly yearly toggle", "upgrade", "subscription tiers"],
    span: "wide",
    render: () => (
      <PlanComparison
        plans={PC_PLANS}
        features={PC_FEATURES}
        billingOptions={PC_BILLING}
        description="Every plan includes unlimited projects and tracked hours."
        footnote="Prices are per person and exclude VAT."
      />
    ),
  },
  {
    slug: "blog-grid",
    name: "Blog grid",
    category: "blocks",
    origin: "ported",
    summary: "A blog index with a featured post, category filters with counts and a paged grid of cards, where a card opens into a reader in place.",
    keywords: ["blog index", "articles", "posts grid", "news page", "journal", "magazine layout", "category filter"],
    span: "full",
    render: () => (
      <BlogGrid
        posts={BG_POSTS}
        description="Notes from the team behind Hourglass on design, engineering and running a small company."
        action={
          <Button size="sm" variant="secondary" leadingIcon={<Rss size={16} strokeWidth={1.75} />}>
            Subscribe
          </Button>
        }
      />
    ),
  },
  {
    slug: "changelog-feed",
    name: "Changelog feed",
    category: "blocks",
    origin: "ported",
    summary: "A scrolling list of product updates grouped by month, with kind filters, a month bar that follows the scroll, expandable entries and a subscribe field.",
    keywords: ["changelog", "release notes", "what's new", "product updates", "updates feed", "version history", "announcements"],
    span: "wide",
    render: () => (
      <ChangelogFeed
        entries={CF_ENTRIES}
        description="Version 3.9 shipped on December 9, 2026."
        onSubscribe={() => wait(900)}
        endNote={
          <>
            That's everything since 3.5 in September.{" "}
            <a href="#archive" className="inline-flex items-center gap-0.5 font-medium text-ink underline underline-offset-2">
              Older releases
              <ArrowUpRight aria-hidden size={14} strokeWidth={1.75} />
            </a>
          </>
        }
      />
    ),
  },
];
