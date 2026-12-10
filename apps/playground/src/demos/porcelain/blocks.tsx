import { Button, IconButton } from "@kiln/ui/porcelain";
import {
  AppShell,
  ApprovalWithHistory,
  BuildHealth,
  CustomerSummary,
  DataTests,
  Delta,
  ErrorBudget,
  Panel,
  ProfitAndLoss,
  PromptCache,
  SalesKpiRow,
  SalesToday,
  Sparkline,
  type AppShellNavSection,
  type SalesKpi,
} from "@kiln/ui/porcelain/blocks";
import { ChartColumn, Ellipsis, FolderKanban, House, Inbox, Settings, Share2, Users } from "lucide-react";
import { useState } from "react";
import type { Demo } from "../types";
import { Badge } from "@kiln/ui/porcelain";
import { RecordsTable, type RecordsTableBulkAction, type RecordsTableColumn, type RecordsTableView } from "@kiln/ui/porcelain/blocks";
import { Archive, Plus, Trophy } from "lucide-react";

// Sample data is invented for the playground. Blocks take everything through props.

const usd = (v: number) => v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const days14 = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];

/* App shell ------------------------------------------------------------------------------------- */

const NAV: AppShellNavSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", icon: <House strokeWidth={1.5} />, href: "#home" },
      { id: "inbox", label: "Inbox", icon: <Inbox strokeWidth={1.5} />, href: "#inbox", badge: 3 },
      { id: "reports", label: "Reports", icon: <ChartColumn strokeWidth={1.5} />, href: "#reports" },
      { id: "customers", label: "Customers", icon: <Users strokeWidth={1.5} />, href: "#customers" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      { id: "spring-launch", label: "Spring launch", icon: <FolderKanban strokeWidth={1.5} />, href: "#spring-launch" },
      { id: "pricing-page", label: "Pricing page", icon: <FolderKanban strokeWidth={1.5} />, href: "#pricing-page" },
    ],
  },
];

const LABELS: Record<string, string> = { home: "Home", inbox: "Inbox", reports: "Reports", customers: "Customers", "spring-launch": "Spring launch", "pricing-page": "Pricing page" };

function AppShellDemo() {
  const [active, setActive] = useState("reports");
  return (
    <div className="h-[540px] overflow-hidden rounded-nested ring-1 ring-line-soft">
      <AppShell
        embedded
        brand={
          <>
            <span aria-hidden className="grid size-6 place-items-center rounded-chip bg-contrast text-caption font-semibold text-on-contrast">
              K
            </span>
            Kiln
          </>
        }
        nav={NAV}
        activeId={active}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive(item.id);
        }}
        search={{ placeholder: "Search" }}
        user={{ name: "Ada Okafor", detail: "ada@example.com" }}
        userAction={
          <IconButton aria-label="Settings" size="xs" variant="ghost">
            <Settings strokeWidth={1.5} />
          </IconButton>
        }
        breadcrumbs={[{ label: "Workspace", href: "#workspace" }, { label: LABELS[active] }]}
        actions={
          <>
            <Button size="sm" variant="secondary" leadingIcon={<Share2 strokeWidth={1.5} />}>
              Share
            </Button>
            <IconButton aria-label="More actions" size="sm" variant="ghost">
              <Ellipsis strokeWidth={1.5} />
            </IconButton>
          </>
        }
      >
        <h3 className="text-title font-medium leading-7 text-ink">{LABELS[active]}</h3>
        <p className="mt-1 max-w-prose text-body leading-6 text-ink-muted">
          The content area scrolls on its own while the header and sidebar stay put. Narrow the window below 768 px of shell width and
          the sidebar moves into a drawer behind the menu button.
        </p>
        <div className="mt-5 grid gap-3 @xl/shell:grid-cols-3">
          {["Revenue", "Orders", "Refunds"].map((name) => (
            <div key={name} className="h-28 rounded-nested bg-inset p-4 text-label text-ink-muted">
              {name}
            </div>
          ))}
        </div>
        <div className="mt-3 h-64 rounded-nested bg-inset" />
      </AppShell>
    </div>
  );
}

/* Approval with run history ---------------------------------------------------------------------- */

function ApprovalDemo() {
  return (
    <ApprovalWithHistory
      headingLevel={3}
      runLabel="Run #4182"
      runDetail="Started 10:41 AM by the billing agent"
      visibleSteps={3}
      steps={[
        { id: "s1", title: "Read support ticket 8841", detail: "Customer reports two charges for one order", time: "10:41 AM" },
        { id: "s2", title: "Looked up order #10482", detail: "payments.lookup returned two settled charges", time: "10:42 AM" },
        { id: "s3", title: "Tried to void the second charge", detail: "It had already settled, so it can't be voided", time: "10:42 AM", status: "failed" },
        { id: "s4", title: "Checked the refund policy", detail: "Duplicate charges are refunded in full", time: "10:43 AM" },
        { id: "s5", title: "Notify the account manager", detail: "Not needed for refunds under $5,000", time: "10:43 AM", status: "skipped" },
      ]}
      request={{
        overline: "Billing agent · Ledger",
        title: "Refund $1,240.00 to Harbor & Pine",
        description: "Order #10482 was charged twice on Dec 8. The agent wants to refund the second charge.",
        risk: "high",
        warning: "Refunds can't be reversed once sent.",
        expiry: "Expires in 9 min",
        details: [
          { label: "Tool", value: "payments.refund", mono: true },
          { label: "Amount", value: "$1,240.00" },
          { label: "Charge", value: "ch_3PqL…9xT", mono: true },
        ],
        allowAlways: true,
      }}
    />
  );
}

/* Sales KPI row -------------------------------------------------------------------------------- */

const KPIS: SalesKpi[] = [
  {
    id: "revenue",
    label: "Revenue",
    value: 184_320,
    format: usd,
    delta: 12.4,
    comparison: "vs last 14 days",
    data: [11.2, 12.1, 11.8, 12.9, 13.4, 12.6, 13.1, 13.8, 14.2, 13.6, 14.9, 15.3, 14.7, 15.8].map((v) => v * 1000),
    previous: [10.8, 11.1, 10.9, 11.4, 11.9, 11.2, 11.8, 12.1, 12.4, 11.9, 12.7, 12.6, 12.3, 12.9].map((v) => v * 1000),
    labels: days14,
  },
  {
    id: "orders",
    label: "Orders",
    value: 2_418,
    delta: 6.1,
    comparison: "vs last 14 days",
    data: [158, 166, 161, 172, 175, 168, 171, 177, 181, 174, 186, 190, 183, 196],
    previous: [151, 156, 152, 160, 164, 158, 163, 166, 169, 162, 171, 170, 168, 174],
    labels: days14,
  },
  {
    id: "conversion",
    label: "Conversion rate",
    value: 3.2,
    format: (v) => `${v.toFixed(1)}%`,
    delta: -0.4,
    deltaLabel: "0.4 pts",
    comparison: "vs last 14 days",
    data: [3.5, 3.4, 3.4, 3.3, 3.3, 3.2, 3.3, 3.2, 3.1, 3.2, 3.1, 3.2, 3.1, 3.2],
    previous: [3.6, 3.6, 3.5, 3.6, 3.7, 3.6, 3.6, 3.5, 3.6, 3.6, 3.7, 3.6, 3.6, 3.6],
    labels: days14,
  },
  {
    id: "aov",
    label: "Average order",
    value: 76.23,
    format: (v) => v.toLocaleString("en-US", { style: "currency", currency: "USD" }),
    delta: 5.9,
    comparison: "vs last 14 days",
    data: [70.9, 72.9, 73.3, 75, 76.6, 75, 76.6, 78, 78.5, 78.2, 80.1, 80.5, 80.3, 80.6],
    previous: [71.5, 71.2, 71.7, 71.3, 72.6, 70.9, 72.4, 72.9, 73.4, 73.5, 74.3, 74.1, 73.2, 74.1],
    labels: days14,
  },
];

/* Sales today ------------------------------------------------------------------------------------ */

const YESTERDAY = [210, 140, 90, 70, 60, 110, 260, 520, 840, 1120, 1310, 1420, 1580, 1490, 1360, 1290, 1340, 1450, 1620, 1710, 1530, 1120, 760, 420];
const TODAY = [240, 150, 110, 60, 80, 130, 300, 610, 910, 1260, 1390, 1510, 1690, 1580, 920];

/* The demos ---------------------------------------------------------------------------------------- */

/* Block parts ---------------------------------------------------------------------------------- */

const SIGNUPS = [72, 75, 71, 80, 84, 79, 88, 86, 91, 95, 90, 98, 101, 104];

/* Records table --------------------------------------------------------------------------------- */

interface Deal {
  id: string;
  name: string;
  company: string;
  stage: "lead" | "qualified" | "proposal" | "won" | "lost";
  owner: string;
  value: number;
  /** ISO date */
  closes: string;
}

const DEALS: Deal[] = [
  { id: "d-101", name: "Annual renewal", company: "Brightwell Studio", stage: "proposal", owner: "Mara Okafor", value: 24000, closes: "2026-12-18" },
  { id: "d-102", name: "Team plan, 40 seats", company: "Quillbase", stage: "qualified", owner: "Tomas Lindqvist", value: 18400, closes: "2027-01-09" },
  { id: "d-103", name: "Pilot for support team", company: "Tidewater Clinic", stage: "lead", owner: "Priya Raman", value: 6000, closes: "2027-02-01" },
  { id: "d-104", name: "Data export add-on", company: "Marlow Analytics", stage: "won", owner: "Mara Okafor", value: 9600, closes: "2026-11-28" },
  { id: "d-105", name: "Enterprise upgrade", company: "Ferncrest Supply", stage: "proposal", owner: "Jonah Weiss", value: 52000, closes: "2026-12-22" },
  { id: "d-106", name: "Second workspace", company: "Northfield Cycles", stage: "won", owner: "Priya Raman", value: 7200, closes: "2026-12-02" },
  { id: "d-107", name: "Agency partnership", company: "Alder & Finch", stage: "lost", owner: "Tomas Lindqvist", value: 15000, closes: "2026-11-20" },
  { id: "d-108", name: "SSO and audit log", company: "Harbour Row Bakery", stage: "qualified", owner: "Jonah Weiss", value: 4800, closes: "2027-01-15" },
  { id: "d-109", name: "Three-year commit", company: "Okafor & Lindqvist", stage: "proposal", owner: "Mara Okafor", value: 61000, closes: "2026-12-30" },
  { id: "d-110", name: "Onboarding package", company: "Quillbase", stage: "won", owner: "Tomas Lindqvist", value: 3500, closes: "2026-12-05" },
  { id: "d-111", name: "Usage overage plan", company: "Marlow Analytics", stage: "lead", owner: "Jonah Weiss", value: 11200, closes: "2027-02-12" },
  { id: "d-112", name: "Regional rollout", company: "Tidewater Clinic", stage: "qualified", owner: "Priya Raman", value: 27500, closes: "2027-01-22" },
  { id: "d-113", name: "API access tier", company: "Northfield Cycles", stage: "lost", owner: "Mara Okafor", value: 8400, closes: "2026-11-14" },
  { id: "d-114", name: "Holiday campaign seats", company: "Brightwell Studio", stage: "won", owner: "Jonah Weiss", value: 5200, closes: "2026-12-08" },
];

const DEAL_STAGES = {
  lead: { label: "Lead", tone: "neutral" },
  qualified: { label: "Qualified", tone: "accent" },
  proposal: { label: "Proposal", tone: "warning" },
  won: { label: "Won", tone: "success" },
  lost: { label: "Lost", tone: "danger" },
} as const;

const closeDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const DEAL_COLUMNS: RecordsTableColumn<Deal>[] = [
  { key: "name", header: "Deal", sortable: true },
  { key: "company", header: "Company", sortable: true, hideBelow: 560 },
  {
    key: "stage",
    header: "Stage",
    width: 128,
    hideBelow: 480,
    text: (deal) => DEAL_STAGES[deal.stage].label,
    cell: (deal) => (
      <Badge tone={DEAL_STAGES[deal.stage].tone} size="sm">
        {DEAL_STAGES[deal.stage].label}
      </Badge>
    ),
    filter: {
      options: (Object.keys(DEAL_STAGES) as Deal["stage"][]).map((stage) => ({ value: stage, label: DEAL_STAGES[stage].label })),
      value: (deal) => deal.stage,
    },
  },
  {
    key: "owner",
    header: "Owner",
    hideBelow: 760,
    filter: {
      options: ["Jonah Weiss", "Mara Okafor", "Priya Raman", "Tomas Lindqvist"].map((name) => ({ value: name, label: name })),
      value: (deal) => deal.owner,
    },
  },
  { key: "closes", header: "Close date", sortable: true, width: 136, hideBelow: 640, cell: (deal) => closeDate.format(new Date(`${deal.closes}T12:00`)) },
  { key: "value", header: "Value", sortable: true, numeric: true, width: 112, cell: (deal) => usd(deal.value) },
];

const DEAL_VIEWS: RecordsTableView[] = [
  { id: "all", label: "All deals" },
  { id: "open", label: "Open", filters: { stage: ["lead", "qualified", "proposal"] }, sort: { key: "closes", direction: "asc" } },
  { id: "won", label: "Won", filters: { stage: ["won"] }, sort: { key: "value", direction: "desc" } },
];

function RecordsTableDemo() {
  const [deals, setDeals] = useState(DEALS);
  const actions: RecordsTableBulkAction[] = [
    {
      id: "won",
      label: "Mark won",
      icon: <Trophy aria-hidden strokeWidth={1.75} />,
      onSelect: (ids) => setDeals((all) => all.map((d) => (ids.includes(d.id) ? { ...d, stage: "won" } : d))),
    },
    {
      id: "archive",
      label: "Archive",
      icon: <Archive aria-hidden strokeWidth={1.75} />,
      tone: "critical",
      onSelect: (ids) => setDeals((all) => all.filter((d) => !ids.includes(d.id))),
    },
  ];

  return (
    <RecordsTable
      title="Deals"
      description="Q4 pipeline"
      action={
        <Button size="sm" variant="secondary" leadingIcon={<Plus aria-hidden strokeWidth={1.75} />}>
          New deal
        </Button>
      }
      rows={deals}
      columns={DEAL_COLUMNS}
      views={DEAL_VIEWS}
      quickFilter="stage"
      searchPlaceholder="Search deals"
      bulkActions={actions}
      itemLabel={{ one: "deal", other: "deals" }}
      exportName="deals"
      pageSize={6}
      minWidth={320}
    />
  );
}

export const blocksDemos: Demo[] = [
  {
    slug: "app-shell",
    name: "App shell",
    category: "blocks",
    origin: "original",
    summary: "Sidebar with search, sections of links and the signed-in person; a breadcrumb header with actions; a content area that scrolls.",
    keywords: ["layout", "sidebar", "navigation", "dashboard shell", "app frame", "breadcrumbs", "responsive drawer", "admin layout"],
    span: "full",
    render: () => <AppShellDemo />,
  },
  {
    slug: "approval-with-history",
    name: "Approval with run history",
    category: "blocks",
    origin: "original",
    summary: "An agent's request for permission next to the steps its run took. The decision is written into the history.",
    keywords: ["agent run", "approval", "run log", "timeline", "audit trail", "human in the loop", "steps"],
    span: "full",
    render: () => <ApprovalDemo />,
  },
  {
    slug: "sales-kpi-row",
    name: "Sales KPI row",
    category: "blocks",
    origin: "original",
    summary: "Four headline numbers, each with a trend line and its change against the last period. Four, two or one across by the row's width.",
    keywords: ["KPIs", "metrics", "stat cards", "dashboard header", "sales numbers", "trends", "revenue"],
    span: "full",
    render: () => <SalesKpiRow title="Sales" description="Last 14 days" headingLevel={3} metrics={KPIS} />,
  },
  {
    slug: "customer-summary",
    name: "Customer summary",
    category: "blocks",
    origin: "original",
    summary: "Customers, repeat rate and average order over the top customers ranked by spend.",
    keywords: ["customers", "top customers", "repeat rate", "average order value", "ecommerce analytics", "ranking"],
    span: "normal",
    render: () => (
      <CustomerSummary
        headingLevel={3}
        description="Last 30 days, vs the 30 before"
        customers={1_284}
        customersDelta={8.2}
        repeatRate={0.38}
        repeatRateDelta={2.4}
        averageOrder={86.4}
        averageOrderDelta={-1.8}
        top={[
          { id: "c1", name: "Harbor & Pine", orders: 42, spend: 48_210 },
          { id: "c2", name: "Okafor Studio", orders: 31, spend: 36_940 },
          { id: "c3", name: "Lumen Bakery", orders: 58, spend: 29_115 },
          { id: "c4", name: "Teodora Ilić", orders: 12, spend: 18_402 },
          { id: "c5", name: "Fieldnote Supply", orders: 19, spend: 15_770 },
          { id: "c6", name: "Marlow & Co.", orders: 9, spend: 9_880 },
        ]}
      />
    ),
  },
  {
    slug: "sales-today",
    name: "Sales today",
    category: "blocks",
    origin: "original",
    summary: "Today's running total and change so far, over hourly sales drawn inside yesterday's.",
    keywords: ["today's sales", "hourly chart", "intraday", "compare to yesterday", "live sales", "revenue"],
    span: "normal",
    render: () => <SalesToday headingLevel={3} today={TODAY} yesterday={YESTERDAY} orders={214} />,
  },
  {
    slug: "profit-and-loss",
    name: "Profit and loss",
    category: "blocks",
    origin: "original",
    summary: "Net sales, costs, profit and margin with trends, over month-by-month net sales against costs.",
    keywords: ["P&L", "finance dashboard", "revenue and costs", "margin", "profit", "monthly chart"],
    span: "full",
    render: () => (
      <ProfitAndLoss
        headingLevel={3}
        months={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
        revenue={[142_000, 151_500, 148_200, 163_900, 171_400, 184_300]}
        costs={[104_300, 108_900, 110_200, 114_600, 117_800, 121_500]}
      />
    ),
  },
  {
    slug: "prompt-cache",
    name: "Prompt cache",
    category: "blocks",
    origin: "original",
    summary: "This month's net savings from prompt caching, the requests and input tokens it served, and the reads and writes behind it.",
    keywords: ["LLM costs", "token usage", "prompt caching", "AI spend", "savings", "cache hit rate"],
    span: "normal",
    render: () => (
      <PromptCache
        headingLevel={3}
        period="December, month to date"
        savedOnReads={1_512.2}
        writeCost={227.7}
        previousNet={1_088.4}
        comparison="vs November"
        requests={{ total: 67_900, cached: 48_210 }}
        inputTokens={{ total: 2_210_000_000, cached: 1_904_000_000, written: 214_000_000 }}
        daily={[31, 38, 36, 44, 47, 42, 51, 55, 49, 58]}
      />
    ),
  },
  {
    slug: "error-budget",
    name: "Error budget",
    category: "blocks",
    origin: "original",
    summary: "A 30-day SLO's budget: what's left, what went before today and today, and the burn rate over a few windows.",
    keywords: ["SLO", "SRE", "reliability", "uptime", "burn rate", "error budget", "observability"],
    span: "normal",
    render: () => (
      <ErrorBudget
        headingLevel={3}
        service="Checkout API · availability"
        objective={0.999}
        usedBeforeToday={0.36}
        usedToday={0.06}
        burnRates={[
          { window: "1 hour", rate: 0.8, threshold: 14.4 },
          { window: "6 hours", rate: 2.1, threshold: 6 },
          { window: "3 days", rate: 1.2, threshold: 1 },
        ]}
      />
    ),
  },
  {
    slug: "build-health",
    name: "Build health",
    category: "blocks",
    origin: "original",
    summary: "How often CI goes green on the first try, as a week of daily columns against a target, with re-runs and median run time.",
    keywords: ["CI", "pipeline", "pass rate", "flaky builds", "build times", "devops dashboard"],
    span: "normal",
    render: () => (
      <BuildHealth
        headingLevel={3}
        scope="main · last 7 days"
        target={0.9}
        days={[
          { label: "Thu", rate: 0.93, runs: 48 },
          { label: "Fri", rate: 0.88, runs: 52 },
          { label: "Sat", rate: 0.96, runs: 11 },
          { label: "Sun", rate: 1, runs: 6 },
          { label: "Mon", rate: 0.81, runs: 64 },
          { label: "Tue", rate: 0.86, runs: 58 },
          { label: "Wed", rate: 0.91, runs: 61 },
        ]}
        reruns={38}
        rerunsDelta={-12}
        medianSeconds={402}
        medianDelta={4.3}
      />
    ),
  },
  {
    slug: "data-tests",
    name: "Data tests",
    category: "blocks",
    origin: "original",
    summary: "Last night's data tests: how many failed of how many ran, and each failing test with its model and failed rows.",
    keywords: ["data quality", "dbt tests", "failing tests", "data pipeline", "warehouse checks", "data observability"],
    span: "normal",
    render: () => (
      <DataTests
        headingLevel={3}
        ranAt="Last night, 2:00 AM"
        durationSeconds={1_284}
        total={312}
        visible={4}
        failing={[
          { id: "t1", name: "not_null_orders_customer_id", model: "orders", rows: 17, href: "#t1" },
          { id: "t2", name: "unique_payments_payment_id", model: "payments", rows: 4, href: "#t2" },
          { id: "t3", name: "accepted_values_orders_status", model: "orders", rows: 212, href: "#t3" },
          { id: "t4", name: "freshness_events_loaded_at", model: "raw_events", rows: 1, severity: "warn", href: "#t4" },
          { id: "t5", name: "relationships_refunds_order_id", model: "refunds", rows: 3, href: "#t5" },
          { id: "t6", name: "row_count_sessions_daily", model: "sessions_daily", rows: 1, severity: "warn", href: "#t6" },
        ]}
      />
    ),
  },
  {
    slug: "parts",
    name: "Block parts",
    category: "blocks",
    origin: "original",
    summary: "The pieces every block is built from, for making your own: Panel (a titled card), Delta (a signed change) and Sparkline (a small trend line).",
    keywords: ["card", "panel", "section card", "delta", "trend", "sparkline", "KPI tile", "dashboard card"],
    span: "normal",
    render: () => (
      <Panel level={3} title="Signups" description="Last 14 days" action={<Delta value={8.2} comparison="vs prior 14 days" />}>
        <div className="mt-4 flex items-end justify-between gap-4">
          <p className="text-display-sm font-semibold leading-9 tracking-[-0.02em] text-ink tabular-nums">1,284</p>
          <Sparkline values={SIGNUPS} width={140} height={40} label="Daily signups rose from 72 to 104 over 14 days" />
        </div>
      </Panel>
    ),
  },
  {
    slug: "records-table",
    name: "Records table",
    category: "blocks",
    origin: "ported",
    summary: "A database-style table section with saved views as tabs, search, column filters, header sort, bulk actions on selected rows and CSV export.",
    keywords: ["records", "CRM table", "admin table", "saved views", "bulk actions", "export CSV", "data table page", "list view"],
    span: "full",
    render: () => <RecordsTableDemo />,
  },
];
