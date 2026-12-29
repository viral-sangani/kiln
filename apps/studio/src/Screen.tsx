"use client";

import { useState } from "react";
import {
  BarChart,
  LineChart,
  Card,
  Dialog,
  Checkbox,
  Switch,
  Progress,
  EmptyState,
  Input as Field,
} from "@kilnui/react/porcelain";
import { KpiRow, FaqSection, HeroSection } from "@kilnui/react/porcelain/blocks";
import { Element, type Design, type Piece } from "./Pieces";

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
    | "EmptyState";
  title: string;
  description?: string;
  rows?: { label: string; value: string }[];
  points?: { label: string; value: number; delta?: number }[];
  controls?: Piece[];
  actionMessage?: string;
};
export type Placement = {
  id: string;
  width?: "full" | "half" | "third" | "wide";
  surface?: "plain" | "panel" | "tint";
  align?: "start" | "center";
};
const spans = { full: "@xl:col-span-6", half: "@xl:col-span-3", third: "@xl:col-span-2", wide: "@xl:col-span-4" };
const skins = {
  plain: "",
  panel: "kiln-glass-panel rounded-panel bg-panel p-5 shadow-resting",
  tint: "rounded-panel bg-signal-wash p-5",
};

// Only the values below come from the board. No script, HTML, style, URL or arbitrary props enter the preview.
function Region({ section: s, design }: { section: Section & Placement; design: Design }) {
  const [query, filter] = useState("");
  const [open, show] = useState(false);
  const rows = (s.rows ?? []).filter((r) => (r.label + " " + r.value).toLowerCase().includes(query.toLowerCase()));
  const points = s.points ?? [];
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
      <h2 className={s.type === "Heading" ? "text-heading font-semibold tracking-tight" : "text-lead font-semibold"}>
        {s.title}
      </h2>
      {s.description && <p className="mt-1 text-body text-ink-muted">{s.description}</p>}
    </div>
  );
  function body() {
    switch (s.type) {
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
              height={175}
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
              <Field key={i} label={r.label} placeholder={r.value} />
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
                    <th className="py-3 text-start font-medium" scope="row">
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
                className="flex items-center justify-between gap-4 border-t border-line-soft pt-3 text-body"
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
  return (
    <div
      data-region={s.id}
      className={[
        "flex min-w-0 flex-col gap-3 wrap-anywhere",
        spans[s.width ?? "full"],
        skins[
          s.surface ??
            (["Controls", "Heading", "HeroSection", "KpiRow", "LineChart", "BarChart"].includes(s.type)
              ? "plain"
              : "panel")
        ],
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
    <div className="@container min-h-full text-ink">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-4 p-5 @xl:grid-cols-6 @xl:p-7">
        {sections.map((s) => (
          <Region key={s.id} design={design} section={s} />
        ))}
      </div>
    </div>
  );
}
