/*
 * Arc previews: data display, charts, text effects, media and chat. Each renders Arc's own vendored component with
 * Kiln's sample data.
 */
import { useEffect, useState } from "react";
import { Archive, Bookmark, FileText, Folder, Search, Trash2, Users } from "lucide-react";
import { ActivityHeatmap } from "../vendor/registry/components/activity-heatmap/activity-heatmap";
import { AnimatedCounter } from "../vendor/registry/components/animated-counter/animated-counter";
import { Avatar } from "../vendor/registry/components/avatar/avatar";
import { AvatarGroup } from "../vendor/registry/components/avatar-group/avatar-group";
import { BarChart } from "../vendor/registry/components/bar-chart/bar-chart";
import { BrushChart } from "../vendor/registry/components/brush-chart/brush-chart";
import { Button } from "../vendor/registry/components/button/button";
import { Card } from "../vendor/registry/components/card/card";
import { CardStack } from "../vendor/registry/components/card-stack/card-stack";
import { Carousel } from "../vendor/registry/components/carousel/carousel";
import { ChatComposer, ChatThread } from "../vendor/registry/components/chat-thread/chat-thread";
import { CodeBlock } from "../vendor/registry/components/code-block/code-block";
import { CommentThread } from "../vendor/registry/components/comment-thread/comment-thread";
import { Countdown } from "../vendor/registry/components/countdown/countdown";
import { DonutChart } from "../vendor/registry/components/donut-chart/donut-chart";
import { ExpandableCard } from "../vendor/registry/components/expandable-card/expandable-card";
import { ExpandableText } from "../vendor/registry/components/expandable-text/expandable-text";
import { ExpandingSearch } from "../vendor/registry/components/expanding-search/expanding-search";
import { FilterToolbar, type FilterChip } from "../vendor/registry/components/filter-toolbar/filter-toolbar";
import { Gauge } from "../vendor/registry/components/gauge/gauge";
import { IconMorph, type IconMorphName } from "../vendor/registry/components/icon-morph/icon-morph";
import { ImageCompare } from "../vendor/registry/components/image-compare/image-compare";
import { InViewTitle } from "../vendor/registry/components/in-view-title/in-view-title";
import { JsonViewer } from "../vendor/registry/components/json-viewer/json-viewer";
import { LineChart } from "../vendor/registry/components/line-chart/line-chart";
import { MetricCard } from "../vendor/registry/components/metric-card/metric-card";
import { ReorderableList, type ReorderableItem } from "../vendor/registry/components/reorderable-list/reorderable-list";
import { ResizablePanel, ResizablePanels } from "../vendor/registry/components/resizable-panels/resizable-panels";
import { Ridgeline } from "../vendor/registry/components/ridgeline/ridgeline";
import { ScrollArea } from "../vendor/registry/components/scroll-area/scroll-area";
import { SlopeChart } from "../vendor/registry/components/slope-chart/slope-chart";
import { SlotText } from "../vendor/registry/components/slot-text/slot-text";
import { SortableDataTable } from "../vendor/registry/components/sortable-data-table/sortable-data-table";
import { Sparkline } from "../vendor/registry/components/sparkline/sparkline";
import { Streamgraph } from "../vendor/registry/components/streamgraph/streamgraph";
import { SwipeActions, SwipeActionsRow } from "../vendor/registry/components/swipe-actions/swipe-actions";
import { TextMorph } from "../vendor/registry/components/text-morph/text-morph";
import { TextReveal } from "../vendor/registry/components/text-reveal/text-reveal";
import { TextShimmer } from "../vendor/registry/components/text-shimmer/text-shimmer";
import { Timeline } from "../vendor/registry/components/timeline/timeline";
import { Treemap } from "../vendor/registry/components/treemap/treemap";
import { TreeTable } from "../vendor/registry/components/tree-table/tree-table";
import { WaffleChart } from "../vendor/registry/components/waffle-chart/waffle-chart";
import { avatar, photo } from "../media";

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** A fixed day so the previews render the same every time. */
const NOW = Date.UTC(2026, 11, 10, 15, 30);
const wave = (i: number, base: number, amp: number, seed = 1) => Math.round(base + amp * Math.sin(i * 0.7 * seed) + amp * 0.5 * Math.cos(i * 1.3 + seed));

/* ---------- data display ---------- */

function AvatarPreview() {
  return (
    <div className="arc-row">
      <Avatar name="Ines Marlow" src={avatar("ines-marlow")} size="lg" status="online" />
      <Avatar name="Tobias Renn" src={avatar("tobias-renn")} size="md" />
      <Avatar name="Priya Okafor" size="md" status="offline" />
      <Avatar name="Theo Banks" size="sm" />
    </div>
  );
}

function AvatarStackPreview() {
  return <AvatarGroup label="Project members" max={4} members={["ines-marlow", "tobias-renn", "priya-okafor", "theo-banks", "june-takeda", "mira-castell"].map((id) => ({ name: id.split("-").map((w) => w[0]!.toUpperCase() + w.slice(1)).join(" "), src: avatar(id as "ines-marlow") }))} />;
}

function CardPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <Card
        title="Homepage refresh"
        description="New hero, pricing table and a lighter footer."
        status="In review"
        meta="Due Friday"
        avatar={<Avatar name="Priya Okafor" src={avatar("priya-okafor")} size="sm" />}
        details={<p style={{ margin: 0 }}>Three rounds of feedback so far. The pricing table still needs the annual toggle and a comparison link.</p>}
      />
    </div>
  );
}

function ExpandableCardPreview() {
  return (
    <ExpandableCard title="Weekly report" description="Signups rose 12% after the pricing change.">
      <p style={{ margin: 0 }}>Most of the lift came from the annual plan, which now shows the monthly price beside the yearly total. Churn held flat.</p>
    </ExpandableCard>
  );
}

function ExpandableTextPreview() {
  return (
    <div style={{ maxWidth: 440 }}>
      <ExpandableText lines={3}>
        Shared views give every filter its own link. Pick the columns, the sort and the grouping once, then send the link to anyone on the team; they land on exactly what you saw. Views stay in sync as data changes, and you can pin the ones you use every day to the sidebar so they are always one click away.
      </ExpandableText>
    </div>
  );
}

function CodeBlockPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 560 }}>
      <CodeBlock filename="send-invite.ts" language="ts" code={`export async function sendInvite(email: string) {\n  const res = await fetch("/api/invites", {\n    method: "POST",\n    body: JSON.stringify({ email }),\n  });\n  if (!res.ok) throw new Error("Invite failed");\n  return res.json();\n}`} />
    </div>
  );
}

function JsonViewerPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 520 }}>
      <JsonViewer rootName="invoice" defaultExpandDepth={1} data={{ id: "inv_0042", status: "open", amount: 1250, currency: "USD", customer: { name: "Tidewell Studio", email: "billing@tidewell.studio" }, lines: [{ item: "Team plan", qty: 12 }, { item: "Extra storage", qty: 1 }], paid: false }} />
    </div>
  );
}

type Invoice = { id: string; customer: string; amount: number; status: string; due: string };
const INVOICES: Invoice[] = [
  { id: "INV-0042", customer: "Tidewell Studio", amount: 1250, status: "Open", due: "2026-12-18" },
  { id: "INV-0041", customer: "Orbitry", amount: 860, status: "Paid", due: "2026-12-02" },
  { id: "INV-0040", customer: "Copperleaf", amount: 3420, status: "Overdue", due: "2026-11-28" },
  { id: "INV-0039", customer: "Juniper Labs", amount: 540, status: "Paid", due: "2026-11-20" },
  { id: "INV-0038", customer: "Basalt", amount: 2100, status: "Open", due: "2026-12-22" },
];

function DataTablePreview() {
  return (
    <div style={{ width: "100%" }}>
      <SortableDataTable<Invoice>
        caption="Invoices"
        rows={INVOICES}
        rowKey="id"
        selectable
        defaultSort={{ key: "due", direction: "asc" }}
        itemName={{ one: "invoice", other: "invoices" }}
        columns={[
          { key: "id", label: "Invoice", sortable: true },
          { key: "customer", label: "Customer", sortable: true },
          { key: "amount", label: "Amount", sortable: true, numeric: true, render: (v) => `$${Number(v).toLocaleString("en-US")}` },
          { key: "status", label: "Status", sortable: true },
          { key: "due", label: "Due", sortable: true },
        ]}
      />
    </div>
  );
}

type FileRow = { name: string; size: number; kind: string };
function TreeTablePreview() {
  return (
    <div style={{ width: "100%" }}>
      <TreeTable<FileRow>
        label="Project files"
        defaultExpanded={["src"]}
        rows={[
          { id: "src", data: { name: "src", size: 182, kind: "Folder" }, children: [
            { id: "app", data: { name: "app.tsx", size: 12, kind: "TypeScript" } },
            { id: "components", data: { name: "components", size: 160, kind: "Folder" }, children: [{ id: "button", data: { name: "button.tsx", size: 8, kind: "TypeScript" } }] },
          ] },
          { id: "public", data: { name: "public", size: 640, kind: "Folder" }, children: [{ id: "hero", data: { name: "hero.png", size: 640, kind: "Image" } }] },
          { id: "readme", data: { name: "README.md", size: 4, kind: "Markdown" } },
        ]}
        rowLabel={(d) => d.name}
        columns={[
          { id: "name", header: "Name", cell: (d) => d.name, sortValue: (d) => d.name },
          { id: "kind", header: "Kind", cell: (d) => d.kind, hideBelow: 420 },
          { id: "size", header: "Size", cell: (d) => `${d.size} KB`, sortValue: (d) => d.size, align: "end" },
        ]}
      />
    </div>
  );
}

function FilterToolbarPreview() {
  const [filters, setFilters] = useState<FilterChip[]>([{ id: "status", label: "Status", value: "Open" }, { id: "owner", label: "Owner", value: "Priya Okafor" }]);
  return (
    <div style={{ width: "100%" }}>
      <FilterToolbar
        filters={filters}
        onRemove={(id) => setFilters((list) => list.filter((f) => f.id !== id))}
        onClearAll={() => setFilters([])}
        addFilter={{
          fields: [
            { id: "status", label: "Status", options: ["Open", "Paid", "Overdue"] },
            { id: "owner", label: "Owner", options: ["Ines Marlow", "Priya Okafor", "Theo Banks"] },
            { id: "amount", label: "Amount", options: ["Under $500", "$500 to $2,000", "Over $2,000"] },
          ],
          onAdd: (chip) => setFilters((list) => [...list.filter((f) => f.id !== chip.id), chip]),
        }}
      />
    </div>
  );
}

function ExpandingSearchPreview() {
  return (
    <div className="arc-center" style={{ justifyContent: "flex-end", minHeight: 120 }}>
      <ExpandingSearch
        label="Search"
        placeholder="Search docs"
        anchor="end"
        items={[
          { id: "1", title: "Getting started", group: "Guides", icon: <FileText size={16} /> },
          { id: "2", title: "Theming", group: "Guides", icon: <FileText size={16} /> },
          { id: "3", title: "Projects", group: "Pages", icon: <Folder size={16} /> },
          { id: "4", title: "Team members", group: "Pages", icon: <Users size={16} /> },
        ]}
        suggestions={[{ id: "2", title: "Theming", icon: <Search size={16} /> }]}
      />
    </div>
  );
}

function ScrollAreaPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <ScrollArea maxHeight={200} label="Release history">
        <ol style={{ margin: 0, padding: "var(--space-2) var(--space-4)", display: "grid", gap: "var(--space-3)" }}>
          {Array.from({ length: 14 }, (_, i) => <li key={i} style={{ fontSize: "var(--text-sm)" }}>Version 4.{14 - i}.0: {["Faster search", "Shared views", "Offline drafts", "New exports", "Bug fixes"][i % 5]}</li>)}
        </ol>
      </ScrollArea>
    </div>
  );
}

function ResizablePanelsPreview() {
  const box = { height: "100%", padding: "var(--space-4)", fontSize: "var(--text-sm)", color: "var(--text-secondary)" } as const;
  return (
    <div style={{ width: "100%", height: 240 }}>
      <ResizablePanels label="Editor layout">
        <ResizablePanel id="files" label="Files" defaultSize={28} minSize={15} collapsible><div style={box}>Files</div></ResizablePanel>
        <ResizablePanel id="editor" label="Editor" defaultSize={72} minSize={30}><div style={box}>Editor</div></ResizablePanel>
      </ResizablePanels>
    </div>
  );
}

function TimelinePreview() {
  return (
    <div style={{ width: "100%", maxWidth: 520 }}>
      <Timeline
        label="Activity"
        now={NOW}
        events={[
          { id: "1", at: NOW - 4 * 60_000, actor: "Priya Okafor", title: "approved the pull request", avatar: avatar("priya-okafor"), tone: "success" },
          { id: "2", at: NOW - 52 * 60_000, actor: "Theo Banks", title: "pushed 3 commits", meta: "main", detail: "Fix invoice rounding, add retry to webhooks, update copy" },
          { id: "3", at: NOW - 26 * 3_600_000, actor: "Ines Marlow", title: "opened the pull request", avatar: avatar("ines-marlow") },
        ]}
      />
    </div>
  );
}

function SortableListPreview() {
  const [items, setItems] = useState<ReorderableItem[]>([
    { id: "1", title: "Write launch post", detail: "Due Monday" },
    { id: "2", title: "Record demo video", detail: "Due Tuesday" },
    { id: "3", title: "Update pricing page", detail: "Due Wednesday" },
    { id: "4", title: "Email beta users", detail: "Due Thursday" },
  ]);
  return <div style={{ width: "100%", maxWidth: 420 }}><ReorderableList label="Launch tasks" items={items} onReorder={setItems} /></div>;
}

function SwipeActionsPreview() {
  const rows = [
    { id: "1", from: "June Takeda", subject: "Q3 numbers are in" },
    { id: "2", from: "Theo Banks", subject: "Webhook retries shipped" },
    { id: "3", from: "Mira Castell", subject: "Office move next week" },
  ];
  return (
    <div style={{ width: "100%", maxWidth: 420 }}>
      <SwipeActions label="Inbox">
        {rows.map((row) => (
          <SwipeActionsRow key={row.id} label={row.subject} leading={[{ label: "Archive", icon: <Archive size={16} />, tone: "accent", onSelect: () => undefined }]} trailing={[{ label: "Save", icon: <Bookmark size={16} />, onSelect: () => undefined, keepRow: true }, { label: "Delete", icon: <Trash2 size={16} />, tone: "danger", onSelect: () => undefined }]}>
            <div style={{ display: "grid", gap: 2, padding: "var(--space-3) var(--space-4)" }}>
              <strong style={{ fontSize: "var(--text-sm)" }}>{row.from}</strong>
              <span style={{ fontSize: "var(--text-sm)", color: "var(--text-secondary)" }}>{row.subject}</span>
            </div>
          </SwipeActionsRow>
        ))}
      </SwipeActions>
    </div>
  );
}

function SwipeDeckPreview() {
  const items = [
    { id: "a", title: "Linen armchair", price: "$420", img: photo("reading-chair").src },
    { id: "b", title: "Ceramic lamp", price: "$180", img: photo("ceramic-lamp").src },
    { id: "c", title: "Oak side table", price: "$260", img: photo("sunroom").src },
  ];
  return (
    <div style={{ width: "100%", maxWidth: 340 }}>
      <CardStack
        label="Saved items"
        items={items}
        getKey={(i) => i.id}
        getLabel={(i) => i.title}
        renderCard={(i) => (
          <div style={{ display: "grid", height: "100%", gridTemplateRows: "1fr auto" }}>
            <img src={i.img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ padding: "var(--space-3) var(--space-4)", display: "flex", justifyContent: "space-between" }}><strong>{i.title}</strong><span>{i.price}</span></div>
          </div>
        )}
      />
    </div>
  );
}

function CarouselPreview() {
  const slides = ["living-room", "sunroom", "home-office", "bedroom"] as const;
  return (
    <div style={{ width: "100%" }}>
      <Carousel label="Featured rooms">
        {slides.map((id) => <img key={id} src={photo(id).src} alt={photo(id).alt} style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: "var(--radius-panel)", display: "block" }} />)}
      </Carousel>
    </div>
  );
}

function ImageComparePreview() {
  return (
    <div style={{ width: "100%", maxWidth: 520 }}>
      <ImageCompare before={<img src={photo("mountain-ridges").src} alt="Before: original grade" style={{ width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(1)" }} />} after={<img src={photo("mountain-ridges").src} alt="After: colour grade" style={{ width: "100%", height: "100%", objectFit: "cover" }} />} />
    </div>
  );
}

function IconMorphPreview() {
  const names: IconMorphName[] = ["menu", "play", "plus", "copy", "theme", "bell", "heart"];
  const [on, setOn] = useState(false);
  return (
    <div className="arc-row">
      {names.map((name) => <button key={name} type="button" aria-label={`Toggle ${name}`} aria-pressed={on} onClick={() => setOn((v) => !v)} style={{ display: "grid", placeItems: "center", width: 40, height: 40, border: "1px solid var(--border)", borderRadius: "var(--radius-control)", background: "var(--surface)", color: "var(--foreground)" }}><IconMorph name={name} state={on} size={20} /></button>)}
    </div>
  );
}

function CountdownPreview() {
  const [target] = useState(() => Date.now() + ((2 * 24 + 5) * 3600 + 14 * 60) * 1000);
  return <div style={{ width: "100%", maxWidth: 520 }}><Countdown target={target} label="Launch in" /></div>;
}

function CommentThreadPreview() {
  const ines = { id: "ines", name: "Ines Marlow", avatar: avatar("ines-marlow") };
  const priya = { id: "priya", name: "Priya Okafor", avatar: avatar("priya-okafor") };
  return (
    <div style={{ width: "100%", maxWidth: 520 }}>
      <CommentThread
        title="Hero headline"
        currentUser={ines}
        people={[ines, priya]}
        defaultComments={[
          { id: "c1", author: priya, body: "Can we make the headline shorter? It wraps to three lines on phones.", createdAt: new Date(NOW - 3_600_000).toISOString(), reactions: [{ emoji: "👍", users: ["ines"] }], replies: [{ id: "c2", author: ines, body: "Trying “Ship the whole story” now.", createdAt: new Date(NOW - 1_800_000).toISOString() }] },
        ]}
      />
    </div>
  );
}

/* ---------- AI chat ---------- */

const PEOPLE = [{ id: "me", name: "Ines Marlow", avatar: avatar("ines-marlow") }, { id: "theo", name: "Theo Banks", avatar: avatar("theo-banks") }];

function MessageListPreview() {
  return (
    <div style={{ width: "100%", maxWidth: 480, height: 360 }}>
      <ChatThread
        label="Chat with Theo"
        participants={PEOPLE}
        currentUserId="me"
        locale="en-US"
        defaultMessages={[
          { id: "1", authorId: "theo", text: "Webhook retries are live on staging.", createdAt: NOW - 40 * 60_000 },
          { id: "2", authorId: "theo", text: "Can you check the failure email copy?", createdAt: NOW - 39 * 60_000 },
          { id: "3", authorId: "me", text: "On it. Sending notes in ten.", createdAt: NOW - 20 * 60_000, status: "read" },
        ]}
      />
    </div>
  );
}

function PromptInputPreview() {
  return <div style={{ width: "100%", maxWidth: 520 }}><ChatComposer placeholder="Ask anything" onSend={() => undefined} /></div>;
}

/* ---------- text effects ---------- */

function TextMorphPreview() {
  const words = ["Design", "Build", "Ship"];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % words.length), 1800);
    return () => clearInterval(t);
  }, []);
  return <h3 style={{ margin: 0, fontSize: "var(--text-2xl)", fontFamily: "var(--font-display)" }}><TextMorph>{words[i]!}</TextMorph> faster</h3>;
}

function TextRevealPreview() {
  return <TextReveal text="Interfaces that explain themselves" as="h3" />;
}

function TextShimmerPreview() {
  return <TextShimmer>Thinking about your question</TextShimmer>;
}

function ScrollRevealPreview() {
  return <InViewTitle text="Every detail, considered" variant="blur" as="h3" once={false} />;
}

function SlotTextPreview() {
  const [value, setValue] = useState(4280);
  return (
    <div className="arc-row">
      <SlotText value={value} format={(v) => `$${v.toLocaleString("en-US")}`} style={{ fontSize: "var(--text-2xl)", fontWeight: 600 }} />
      <Button size="sm" variant="secondary" onClick={() => setValue((v) => v + Math.round(100 + Math.random() * 900))}>Add sale</Button>
    </div>
  );
}

function RollingNumberPreview() {
  const [value, setValue] = useState(12840);
  return (
    <div className="arc-stack" style={{ alignItems: "flex-start" }}>
      <AnimatedCounter value={value} label="Monthly active users" />
      <Button size="sm" variant="secondary" onClick={() => setValue((v) => v + 1250)}>Add users</Button>
    </div>
  );
}

/* ---------- charts ---------- */

function LineChartPreview() {
  return (
    <div style={{ width: "100%" }}>
      <LineChart
        label="Revenue"
        series={[{ key: "this", label: "This year", area: true }, { key: "last", label: "Last year", dashed: true }]}
        data={MONTHS.map((m, i) => ({ key: m, label: m, values: { this: wave(i, 42, 8) + i * 3, last: wave(i, 36, 6, 2) + i * 2 } }))}
        formatValue={(v) => `$${v}k`}
      />
    </div>
  );
}

function BarChartPreview() {
  return <div style={{ width: "100%" }}><BarChart label="Signups" period="This week" data={WEEK.map((d, i) => ({ key: d, label: d, value: wave(i, 140, 40) }))} /></div>;
}

function SparklinePreview() {
  return <Sparkline label="Weekly revenue" value="$48.2k" change="+12%" data={Array.from({ length: 16 }, (_, i) => wave(i, 30, 6) + i)} tone="success" />;
}

function DonutChartPreview() {
  return <div style={{ width: "100%", maxWidth: 420 }}><DonutChart label="Traffic sources" unit="visits" data={[{ key: "search", label: "Search", value: 4200 }, { key: "direct", label: "Direct", value: 2600 }, { key: "social", label: "Social", value: 1500 }, { key: "email", label: "Email", value: 900 }]} /></div>;
}

function GaugePreview() {
  return <Gauge label="Uptime budget" value={72} detail="28% of this month's error budget left" thresholds={[{ from: 0, tone: "danger", label: "Critical" }, { from: 40, tone: "warning", label: "Low" }, { from: 65, tone: "success", label: "Healthy" }]} />;
}

function StatCardPreview() {
  return <div style={{ width: "100%", maxWidth: 320 }}><MetricCard label="Monthly revenue" value={48200} suffix="USD" context="vs. last month" change="+12.4%" /></div>;
}

function ActivityHeatmapPreview() {
  const start = Date.UTC(2026, 0, 1);
  const days = Array.from({ length: 344 }, (_, i) => ({ date: new Date(start + i * 86_400_000).toISOString().slice(0, 10), count: Math.max(0, Math.round(3 + 4 * Math.sin(i / 9) + ((i * 7) % 5) - 2)) }));
  return <div style={{ width: "100%" }}><ActivityHeatmap label="Contributions" period="2026" days={days} /></div>;
}

function BrushChartPreview() {
  const start = Date.UTC(2026, 0, 1);
  const data = Array.from({ length: 180 }, (_, i) => ({ date: start + i * 86_400_000, value: 800 + wave(i, 200, 120) + i * 4 }));
  return <div style={{ width: "100%" }}><BrushChart label="Daily orders" data={data} annotations={[{ date: start + 60 * 86_400_000, label: "Spring sale" }]} /></div>;
}

function RidgelinePreview() {
  return <div style={{ width: "100%" }}><Ridgeline label="Response time by region" unit="ms" series={["Europe", "US East", "US West", "Asia"].map((label, s) => ({ id: label, label, values: Array.from({ length: 60 }, (_, i) => 80 + s * 25 + ((i * (s + 3) * 7) % 70)) }))} /></div>;
}

function SlopeChartPreview() {
  return <div style={{ width: "100%" }}><SlopeChart label="Conversion by channel" startLabel="Q2" endLabel="Q3" formatValue={(v) => `${v}%`} data={[{ key: "search", label: "Search", start: 3.2, end: 4.1 }, { key: "email", label: "Email", start: 5.6, end: 5.1 }, { key: "social", label: "Social", start: 1.4, end: 2.3 }, { key: "direct", label: "Direct", start: 4.4, end: 4.6 }]} /></div>;
}

function StreamgraphPreview() {
  const series = [{ key: "web", label: "Web" }, { key: "ios", label: "iOS" }, { key: "android", label: "Android" }];
  return <div style={{ width: "100%" }}><Streamgraph label="Sessions by platform" series={series} data={MONTHS.map((m, i) => ({ key: m, label: m, values: { web: wave(i, 50, 12), ios: wave(i, 30, 10, 2), android: wave(i, 24, 8, 3) } }))} /></div>;
}

function TreemapPreview() {
  return (
    <div style={{ width: "100%" }}>
      <Treemap
        label="Storage by folder"
        height={300}
        formatValue={(v) => `${v} GB`}
        data={{ id: "root", label: "All files", children: [
          { id: "media", label: "Media", children: [{ id: "video", label: "Video", value: 42 }, { id: "photos", label: "Photos", value: 18 }] },
          { id: "docs", label: "Documents", children: [{ id: "contracts", label: "Contracts", value: 6 }, { id: "decks", label: "Decks", value: 9 }] },
          { id: "backups", label: "Backups", value: 24 },
        ] }}
      />
    </div>
  );
}

function WaffleChartPreview() {
  return <div style={{ width: "100%", maxWidth: 480 }}><WaffleChart label="Plan mix" data={[{ key: "free", label: "Free", value: 54 }, { key: "team", label: "Team", value: 31 }, { key: "org", label: "Organization", value: 15 }]} unit="%" /></div>;
}

export const dataPreviews = {
  avatar: AvatarPreview,
  "avatar-stack": AvatarStackPreview,
  card: CardPreview,
  "expandable-card": ExpandableCardPreview,
  "expandable-text": ExpandableTextPreview,
  "code-block": CodeBlockPreview,
  "json-viewer": JsonViewerPreview,
  "data-table": DataTablePreview,
  "tree-table": TreeTablePreview,
  "filter-toolbar": FilterToolbarPreview,
  "expanding-search": ExpandingSearchPreview,
  "scroll-area": ScrollAreaPreview,
  "resizable-panels": ResizablePanelsPreview,
  timeline: TimelinePreview,
  "sortable-list": SortableListPreview,
  "swipe-actions": SwipeActionsPreview,
  "swipe-deck": SwipeDeckPreview,
  carousel: CarouselPreview,
  "image-compare": ImageComparePreview,
  "icon-morph": IconMorphPreview,
  countdown: CountdownPreview,
  "comment-thread": CommentThreadPreview,
  "message-list": MessageListPreview,
  "prompt-input": PromptInputPreview,
  "text-morph": TextMorphPreview,
  "text-reveal": TextRevealPreview,
  "text-shimmer": TextShimmerPreview,
  "scroll-reveal": ScrollRevealPreview,
  "slot-text": SlotTextPreview,
  "rolling-number": RollingNumberPreview,
  "line-chart": LineChartPreview,
  "bar-chart": BarChartPreview,
  sparkline: SparklinePreview,
  "donut-chart": DonutChartPreview,
  gauge: GaugePreview,
  "stat-card": StatCardPreview,
  "activity-heatmap": ActivityHeatmapPreview,
  "brush-chart": BrushChartPreview,
  ridgeline: RidgelinePreview,
  "slope-chart": SlopeChartPreview,
  streamgraph: StreamgraphPreview,
  treemap: TreemapPreview,
  "waffle-chart": WaffleChartPreview,
};


import { scoped } from "../wrap";

/** The previews above, each in an ArcScope. arc.tsx loads this module the first time one of them is shown. */
export const previews = scoped(dataPreviews);
