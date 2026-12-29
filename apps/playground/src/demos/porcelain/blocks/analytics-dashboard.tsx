"use client";

import { LayerContainer } from "@kilnui/react";
import { Badge, Button, toast, type DataTableColumn } from "@kilnui/react/porcelain";
import {
  AnalyticsDashboard,
  type AnalyticsDashboardFilter,
  type AnalyticsDashboardMetric,
  type AnalyticsDashboardNavItem,
  type AnalyticsDashboardNavSection,
} from "@kilnui/react/porcelain/blocks";
import { CircleHelp, Globe, LayoutDashboard, Mail, PenLine, Settings, Share2, TrendingUp, Users, Wallet } from "lucide-react";
import { useState } from "react";

// Northbound is a weekly newsletter about travelling Europe by train. It goes out on Thursdays, so sign-ups,
// unsubscribes and opens all rise that day. Everything below is made up, and the block takes all of it through props.

const NAV: AnalyticsDashboardNavSection[] = [
  {
    id: "main",
    items: [
      { id: "overview", label: "Overview", icon: <LayoutDashboard /> },
      { id: "issues", label: "Issues", icon: <Mail />, badge: 2 },
      { id: "subscribers", label: "Subscribers", icon: <Users /> },
      { id: "growth", label: "Growth", icon: <TrendingUp /> },
      { id: "earnings", label: "Earnings", icon: <Wallet /> },
    ],
  },
  { id: "publication", label: "Publication", items: [{ id: "website", label: "Website", icon: <Globe /> }] },
];

const FOOTER: AnalyticsDashboardNavItem[] = [
  { id: "settings", label: "Settings", icon: <Settings /> },
  { id: "help", label: "Help", icon: <CircleHelp /> },
];

// 168 days, twice the longest range, so every range has the same number of days before it to compare with.
const DAYS = 168;
const LAST = new Date(2026, 10, 30);
const dates = Array.from({ length: DAYS }, (_, i) => new Date(2026, 10, 30 - (DAYS - 1 - i)));
const isIssueDay = (d: Date) => d.getDay() === 4;

const signups = dates.map((d, i) => {
  const day = isIssueDay(d) ? 2.4 : d.getDay() === 5 ? 1.5 : d.getDay() === 0 || d.getDay() === 6 ? 0.7 : 1;
  return Math.round((30 + i * 0.1) * day * (1 + 0.15 * Math.sin(i / 9)));
});
const unsubscribes = dates.map((d, i) => Math.round((isIssueDay(d) ? 15 : 3) + i / 40 + 2 * Math.cos(i / 5)));
const openRate = dates.map((d, i) => Math.round((isIssueDay(d) ? 56 : 47) * 10 + 24 * Math.sin(i / 11)) / 10);
// Subscribers on each day: where the list stood before the first day, plus every sign-up, minus every unsubscribe.
const subscribers = signups.reduce<number[]>((list, s, i) => [...list, (list[i - 1] ?? 16_420) + s - unsubscribes[i]], []);

const percent = (v: number) => `${v.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;

const METRICS: AnalyticsDashboardMetric[] = [
  { id: "subscribers", label: "Subscribers", values: subscribers, aggregate: "last" },
  { id: "signups", label: "New subscribers", values: signups },
  { id: "unsubscribes", label: "Unsubscribes", values: unsubscribes, goodDirection: "down" },
  { id: "opens", label: "Open rate", values: openRate, aggregate: "mean", change: "points", format: percent },
];

interface Issue {
  id: string;
  title: string;
  /** null for a draft. */
  sent: Date | null;
  status: "sent" | "scheduled" | "draft";
  recipients: number | null;
  opened: number | null;
  clicked: number | null;
  unsubscribed: number | null;
}

const TITLES = [
  "Interrail or point-to-point? We did the sums",
  "Reader trips: Glasgow to Inverness in October",
  "Ferries that take you on from the last station",
  "Taking a bike on the train, country by country",
  "What a 40-minute connection really means",
  "Winter timetables and the routes that disappear",
  "Booking windows: when tickets actually open",
  "The slow way to Lisbon",
  "Sleeper cabins compared, from couchette to deluxe",
  "How to read a rail map without crying",
  "A week on regional lines with one ticket",
  "Night trains are back on the Vienna–Paris line",
];

// The last twelve Thursdays, newest first. Each issue's figures are that day's figures above, so the table and the
// chart agree.
const SENT: Issue[] = TITLES.map((title, n) => {
  const i = DAYS - 5 - n * 7;
  return {
    id: `issue-${120 - n}`,
    title,
    sent: dates[i],
    status: "sent",
    recipients: subscribers[i - 1],
    opened: openRate[i],
    clicked: Math.round(openRate[i] * (0.21 + (n % 4) * 0.015) * 10) / 10,
    unsubscribed: unsubscribes[i],
  };
});

const ISSUES: Issue[] = [
  { id: "issue-121", title: "Christmas markets you can reach by train", sent: new Date(2026, 11, 3), status: "scheduled", recipients: null, opened: null, clicked: null, unsubscribed: null },
  { id: "draft-1", title: "The new Brussels–Berlin service, ridden on day one", sent: null, status: "draft", recipients: null, opened: null, clicked: null, unsubscribed: null },
  { id: "draft-2", title: "Your questions about seat reservations", sent: null, status: "draft", recipients: null, opened: null, clicked: null, unsubscribed: null },
  ...SENT,
];

const STATUS = { sent: { label: "Sent", tone: "neutral" }, scheduled: { label: "Scheduled", tone: "accent" }, draft: { label: "Draft", tone: "warning" } } as const;
const date = (d: Date | null) => (d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "–");
const count = (v: number | null) => (v === null ? "–" : v.toLocaleString("en-US"));
const rate = (v: number | null) => (v === null ? "–" : percent(v));

const COLUMNS: DataTableColumn<Issue>[] = [
  { key: "title", header: "Issue", sortable: true, cell: (r) => <span className="font-medium text-ink">{r.title}</span> },
  { key: "sent", header: "Date", sortable: true, width: 96, sortValue: (r) => r.sent?.getTime() ?? Infinity, text: (r) => date(r.sent), cell: (r) => date(r.sent) },
  {
    key: "status",
    header: "Status",
    hideBelow: 520,
    text: (r) => STATUS[r.status].label,
    cell: (r) => (
      <Badge tone={STATUS[r.status].tone} dot>
        {STATUS[r.status].label}
      </Badge>
    ),
  },
  { key: "recipients", header: "Recipients", numeric: true, sortable: true, hideBelow: 640, text: (r) => count(r.recipients), cell: (r) => count(r.recipients) },
  { key: "opened", header: "Opened", numeric: true, sortable: true, hideBelow: 420, text: (r) => rate(r.opened), cell: (r) => rate(r.opened) },
  { key: "clicked", header: "Clicked", numeric: true, sortable: true, hideBelow: 720, text: (r) => rate(r.clicked), cell: (r) => rate(r.clicked) },
  { key: "unsubscribed", header: "Unsubscribed", numeric: true, sortable: true, hideBelow: 800, text: (r) => count(r.unsubscribed), cell: (r) => count(r.unsubscribed) },
];

const FILTERS: AnalyticsDashboardFilter<Issue>[] = [
  { value: "sent", label: "Sent", match: (r) => r.status === "sent" },
  { value: "scheduled", label: "Scheduled", match: (r) => r.status === "scheduled" },
  { value: "draft", label: "Drafts", match: (r) => r.status === "draft" },
];

export default function AnalyticsDashboardDemo() {
  const [page, setPage] = useState("overview");
  const label = [...NAV.flatMap((s) => s.items), ...FOOTER].find((i) => i.id === page)?.label ?? "Overview";
  return (
    <LayerContainer className="h-[920px] w-full rounded-control has-[aside[data-variant=inset]]:rounded-panel-lg">
      <AnalyticsDashboard
        className="rounded-[inherit]"
        embedded
        brand={
          <>
            <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-mini bg-contrast text-micro font-semibold text-on-contrast group-data-[state=collapsed]/sidebar:mx-auto">
              N
            </span>
            <span className="group-data-[state=collapsed]/sidebar:sr-only">Northbound</span>
          </>
        }
        brandName="Northbound"
        quickAction={{ label: "New issue", icon: <PenLine />, onSelect: () => toast("Draft started") }}
        nav={NAV}
        footerNav={FOOTER}
        user={{ name: "Ines Duarte" }}
        activeNav={page}
        onNavigate={(item) => setPage(item.id)}
        title={label}
        description={`Through ${LAST.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`}
        action={
          <Button variant="secondary" size="sm" leadingIcon={<Share2 />} onClick={() => toast("Report link copied")}>
            Share
          </Button>
        }
        dates={dates}
        metrics={METRICS}
        rows={ISSUES}
        columns={COLUMNS}
        tableTitle="Issues"
        filters={FILTERS}
        defaultHiddenColumns={["clicked"]}
        onRowOpen={(row) => toast(`Opened “${row.title}”`)}
      />
    </LayerContainer>
  );
}
