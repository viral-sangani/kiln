"use client";

import { useRef, useState } from "react";
import {
  BarChart,
  LineChart,
  PieChart,
  FunnelChart,
  Gauge,
  Card,
  Dialog,
  Checkbox,
  Switch,
  Progress,
  EmptyState,
  Input as Field,
  Tabs,
  Timeline,
} from "@kilnui/react/porcelain";
import {
  KpiRow,
  FaqSection,
  HeroSection,
  PageHeader,
  RecordsTable,
  WorkspaceSidebar,
} from "@kilnui/react/porcelain/blocks";
import { Element, type Design, type Piece } from "./Pieces";
import { CatalogExample } from "./CatalogExample";

export type Section = {
  id: string;
  type:
    | "Controls"
    | "Heading"
    | "HeroSection"
    | "Card"
    | "KpiRow"
    | "LineChart"
    | "BarChart"
    | "List"
    | "Checklist"
    | "Settings"
    | "Progress"
    | "FaqSection"
    | "Form"
    | "Table"
    | "EmptyState"
    | "Group"
    | "Navigation"
    | "Sidebar"
    | "PageHeader"
    | "RecordsTable"
    | "Activity"
    | "PieChart"
    | "Gauge"
    | "FunnelChart"
    | "Text"
    | "CatalogExample";
  title: string;
  description?: string;
  /** Name of a bundled SDK example, validated against the catalog. */
  slug?: string;
  /** Names of the two fields in a RecordsTable. */
  columns?: [string, string];
  rows?: { label: string; value: string }[];
  points?: { label: string; value: number; delta?: number }[];
  controls?: Piece[];
  actionMessage?: string;
};
export type Placement = {
  id: string;
  /** The containing Group, placed earlier in the same layout. */
  parent?: string;
  /** A sidebar group uses its first child as a rail on wider screens. */
  layout?: "grid" | "stack" | "split" | "sidebar";
  /** Keep a Group's accessible name without printing a heading. */
  hideTitle?: boolean;
  /** The padding, row heights and scale of this section. */
  density?: "compact" | "regular" | "relaxed";
  /** Gaps between adjacent elements. */
  spacing?: "tight" | "normal" | "wide";
  /** Type treatment for this section and its descendants. */
  typography?: "compact" | "body" | "display" | "editorial" | "mono";
  width?: "full" | "half" | "third" | "wide";
  surface?: "plain" | "panel" | "tint";
  align?: "start" | "center";
};
const spans = { full: "@xl:col-span-6", half: "@xl:col-span-3", third: "@xl:col-span-2", wide: "@xl:col-span-4" };
const sizes = {
  compact: { padding: "p-3", row: "py-2", inset: "pt-2", chart: 140, control: "sm" },
  regular: { padding: "p-5", row: "py-3", inset: "pt-3", chart: 175, control: "md" },
  relaxed: { padding: "p-6", row: "py-4", inset: "pt-4", chart: 230, control: "lg" },
} as const;
const gaps = {
  tight: { group: "gap-2", items: "gap-2" },
  normal: { group: "gap-4", items: "gap-3" },
  wide: { group: "gap-7", items: "gap-5" },
};
const titles = {
  compact: "text-label font-semibold",
  body: "text-lead font-semibold",
  display: "text-display font-semibold tracking-tight leading-tight",
  editorial: "font-serif text-display-sm font-medium leading-tight",
  mono: "font-mono text-body-lg font-medium",
};

type RegionNode = { section: Section & Placement; children: RegionNode[] };

// The wire format stays flat so feedback, combinations and exports can address
// individual sections. A child exported without its group stands on its own.
function arrange(sections: (Section & Placement)[]) {
  const roots: RegionNode[] = [];
  const groups = new Map<string, RegionNode>();
  for (const s of sections) {
    const parent = s.parent ? groups.get(s.parent) : undefined;
    const node: RegionNode = {
      section: {
        ...s,
        density: s.density ?? parent?.section.density,
        spacing: s.spacing ?? parent?.section.spacing,
        typography: s.typography ?? parent?.section.typography,
      },
      children: [],
    };
    (parent?.children ?? roots).push(node);
    if (s.type === "Group") groups.set(s.id, node);
  }
  return roots;
}

function Flow({ nodes, design, group }: { nodes: RegionNode[]; design: Design; group?: Placement }) {
  const layout = group?.layout ?? "grid";
  const gap = gaps[group?.spacing ?? "normal"].group;
  const columns = {
    grid: "@xl:grid-cols-6",
    stack: "",
    split: "@lg:grid-cols-2",
    sidebar: nodes.length > 1 ? "@xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]" : "",
  };
  const render = (node: RegionNode) => (
    <Region key={node.section.id} node={node} design={design} grid={layout === "grid"} />
  );
  return (
    <div className="@container min-w-0">
      <div className={`grid min-w-0 grid-cols-1 items-start ${gap} ${columns[layout]}`}>
        {layout === "sidebar" && nodes.length > 1 ? (
          <>
            {render(nodes[0])}
            <div className={`grid min-w-0 grid-cols-1 ${gap}`}>{nodes.slice(1).map(render)}</div>
          </>
        ) : (
          nodes.map(render)
        )}
      </div>
    </div>
  );
}

// Only the values below come from the board. No script, HTML, style, URL or arbitrary props enter the preview.
function Region({ node, design, grid }: { node: RegionNode; design: Design; grid: boolean }) {
  const s = node.section;
  const size = sizes[s.density ?? "regular"];
  const gap = gaps[s.spacing ?? "normal"].items;
  const [query, filter] = useState("");
  const [open, show] = useState(false);
  const [active, select] = useState("0");
  const host = useRef<HTMLDivElement>(null);
  const rows = (s.rows ?? [])
    .map((r, i) => ({ ...r, id: String(i) }))
    .filter((r) => (r.label + " " + r.value).toLowerCase().includes(query.toLowerCase()));
  const points = s.points ?? [];
  function navigate(id: string) {
    select(id);
    const target = s.rows?.[Number(id)]?.value;
    // Scope links to this artboard, even when two previews use the same IDs.
    const regions = host.current?.closest("[data-kiln-screen]")?.querySelectorAll<HTMLElement>("[data-region]");
    Array.from(regions ?? [])
      .find((region) => region.dataset.region === target)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  const controls = s.controls?.length ? (
    <div className={"flex min-w-0 flex-wrap items-center gap-2 " + (s.align === "center" ? "justify-center" : "")}>
      {s.controls.map((kind) => (
        <div key={kind} className="min-w-0 max-w-full">
          <Element
            kind={kind}
            elements={design.elements}
            filter={query}
            setFilter={filter}
            onPress={() => show(true)}
          />
        </div>
      ))}
    </div>
  ) : null;
  const title = (
    <div className="min-w-0">
      <h2
        className={
          s.typography
            ? titles[s.typography]
            : s.type === "Heading"
              ? "text-heading font-semibold tracking-tight"
              : titles.body
        }
      >
        {s.title}
      </h2>
      {s.description && <p className="mt-1 text-body text-ink-muted">{s.description}</p>}
    </div>
  );
  function body() {
    switch (s.type) {
      case "Group":
        return (
          <>
            {!s.hideTitle && title}
            {controls}
            <Flow nodes={node.children} design={design} group={s} />
          </>
        );
      case "CatalogExample":
        return (
          <>
            <div className="min-w-0 max-w-full" role="group" aria-label={s.title}>
              {s.slug && <CatalogExample slug={s.slug} />}
            </div>
            {controls}
          </>
        );
      case "Text":
        return (
          <>
            <h2 className={titles[s.typography ?? "body"]}>{s.title}</h2>
            {s.description && (
              <p className="max-w-prose whitespace-pre-line text-body-lg leading-relaxed text-ink-muted">
                {s.description}
              </p>
            )}
            {controls}
          </>
        );
      case "Navigation":
        return (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              {title}
              {controls}
            </div>
            <Tabs
              label={s.title}
              size={s.density === "compact" ? "sm" : "md"}
              items={rows.map((row) => ({ label: row.label, value: row.id }))}
              value={active}
              onValueChange={navigate}
            />
          </>
        );
      case "Sidebar":
        return (
          <>
            <WorkspaceSidebar
              className="max-w-full"
              title={s.title}
              searchShortcut={false}
              workspaces={[{ id: s.id, name: s.title, detail: s.description }]}
              sections={[{ id: s.id, items: rows.map(({ id, label }) => ({ id, label })) }]}
              activeId={active}
              onNavigate={(item) => navigate(item.id)}
            />
            {controls}
          </>
        );
      case "PageHeader":
        return (
          <PageHeader
            title={s.title}
            headingLevel={2}
            description={s.description}
            meta={controls}
            className={
              rows.length
                ? "rounded-panel shadow-resting [&>[role=tabpanel]]:pb-6"
                : "rounded-panel shadow-resting [&>[role=region]]:hidden"
            }
            tabs={rows.map((row) => ({ label: row.label, value: row.id }))}
            tabsLabel={s.title}
          >
            {(value) => <p className="text-body">{s.rows?.[Number(value)]?.value}</p>}
          </PageHeader>
        );
      case "RecordsTable":
        return (
          <RecordsTable
            title={s.title}
            description={s.description}
            headingLevel={2}
            action={controls}
            rows={rows}
            columns={[
              { key: "label", header: s.columns?.[0] ?? "Name", sortable: true },
              { key: "value", header: s.columns?.[1] ?? "Value", align: "end", sortable: true },
            ]}
            density={s.density === "compact" ? "compact" : "comfortable"}
            minWidth={240}
            exportable={false}
          />
        );
      case "Activity":
        return (
          <>
            {title}
            {controls}
            <Timeline aria-label={s.title} events={rows.map((r) => ({ id: r.id, title: r.label, body: r.value }))} />
          </>
        );
      case "PieChart":
        return (
          <>
            {title}
            {controls}
            <PieChart label={s.title} slices={points} size={size.chart} variant="donut" />
          </>
        );
      case "FunnelChart":
        return (
          <>
            {title}
            {controls}
            <FunnelChart label={s.title} stages={points} height={size.chart} />
          </>
        );
      case "Gauge":
        return (
          <>
            {title}
            <div className={`@container grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] ${gap}`}>
              {points.map((pt, i) => (
                <Gauge
                  key={i}
                  label={pt.label}
                  value={pt.value}
                  tone="accent"
                  size={size.chart}
                  format={(v) => v + "%"}
                />
              ))}
            </div>
            {controls}
          </>
        );
      case "Controls":
        return (
          <div className="grid min-h-60 place-items-center" role="group" aria-label={s.title}>
            {controls}
          </div>
        );
      case "Heading":
        return (
          <div
            className={"flex flex-wrap items-center gap-3 " + (s.align === "center" ? "flex-col" : "justify-between")}
          >
            {title}
            {controls}
          </div>
        );
      case "HeroSection":
        return (
          <HeroSection
            headingLevel={2}
            title={s.title}
            variant={s.align === "center" ? "centered" : "minimal"}
            description={s.description}
            note={controls}
            animateIn={false}
          />
        );
      case "KpiRow":
        return (
          <KpiRow
            title={s.title}
            description={s.description}
            action={controls}
            metrics={points.map((pt, i) => ({ ...pt, id: String(i) }))}
          />
        );
      case "FaqSection":
        return (
          <FaqSection
            title={s.title}
            description={s.description}
            action={controls}
            items={rows.map((r, i) => ({ id: String(i), question: r.label, answer: r.value }))}
          />
        );
      case "EmptyState":
        return (
          <EmptyState title={s.title} description={s.description}>
            {controls}
          </EmptyState>
        );
      case "LineChart":
      case "BarChart": {
        const Chart = s.type === "LineChart" ? LineChart : BarChart;
        return (
          <Card>
            {title}
            {controls}
            <Chart
              height={size.chart}
              label={s.title}
              legend={false}
              categories={points.map((p) => p.label)}
              series={[{ name: s.title, values: points.map((p) => p.value) }]}
            />
          </Card>
        );
      }
      case "Progress":
        return (
          <>
            {title}
            {points.map((p, i) => (
              <Progress key={i} label={p.label} value={p.value} showValue tone="accent" />
            ))}
            {controls}
          </>
        );
      case "Form":
        return (
          <>
            {title}
            {rows.map((r, i) => (
              <Field key={i} label={r.label} placeholder={r.value} size={size.control} />
            ))}
            {controls}
          </>
        );
      case "Table":
        return (
          <>
            {title}
            {controls}
            <table className="w-full table-fixed text-start text-body" aria-label={s.title}>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-b border-line-soft">
                    <th className={`${size.row} text-start font-medium`} scope="row">
                      {r.label}
                    </th>
                    <td className="text-end text-ink-muted">{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p>No matches</p>}
          </>
        );
      default:
        return (
          <>
            {title}
            {controls}
            {rows.map((r, i) => (
              <div
                key={r.label + i}
                className={`flex items-center justify-between gap-4 border-t border-line-soft ${size.inset} text-body`}
              >
                {s.type === "Checklist" ? (
                  <Checkbox label={r.label} />
                ) : s.type === "Settings" ? (
                  <Switch label={r.label} />
                ) : (
                  <span className="font-medium">{r.label}</span>
                )}
                <span className="text-end text-label text-ink-muted">{r.value}</span>
              </div>
            ))}
            {query && s.rows && !rows.length && <p>No matches</p>}
          </>
        );
    }
  }
  const plain = [
    "Controls",
    "Heading",
    "HeroSection",
    "KpiRow",
    "LineChart",
    "BarChart",
    "PageHeader",
    "Group",
    "Sidebar",
    "Text",
    "Navigation",
    "CatalogExample",
    "RecordsTable",
  ];
  const surface = s.surface ?? (plain.includes(s.type) ? "plain" : "panel");
  return (
    <div
      ref={host}
      data-region={s.id}
      role={s.type === "Group" ? "group" : undefined}
      aria-label={s.type === "Group" ? s.title : undefined}
      className={[
        "flex min-w-0 flex-col wrap-anywhere",
        gap,
        grid ? spans[s.width ?? "full"] : "",
        surface === "panel" ? "kiln-glass-panel rounded-panel bg-panel shadow-resting" : "",
        surface === "tint" ? "rounded-panel bg-signal-wash" : "",
        surface !== "plain" ? size.padding : "",
        s.typography === "mono"
          ? "font-mono"
          : s.typography === "editorial"
            ? "font-serif"
            : s.typography
              ? "font-sans"
              : "",
        s.align === "center" ? "text-center" : "",
      ].join(" ")}
    >
      {body()}
      <Dialog title={design.elements.Button.label} open={open} onOpenChange={show}>
        <p className="text-body text-ink-muted">{s.actionMessage ?? "This is a preview. No changes were sent."}</p>
      </Dialog>
    </div>
  );
}
export function Screen({ design, sections }: { design: Design; sections: (Section & Placement)[] }) {
  return (
    <div data-kiln-screen="" className="@container min-h-full text-ink">
      <div className="mx-auto max-w-6xl p-5 @xl:p-7">
        <Flow nodes={arrange(sections)} design={design} />
      </div>
    </div>
  );
}
