/*!
 * Kiln · Porcelain · Records table
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/tables/two/records-table.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Data table, Filter toolbar, Tabs, Pagination and Button; every record, column,
 * view and action comes in as props; column filters, search and header sort share one state with the saved views;
 * CSV export goes to a callback or downloads, and guards against spreadsheet formulas. Left out: renaming and saving
 * views, dragging rows to reorder, and presence avatars, which need an app's own storage and users.
 */
"use client";

import { useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, X } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { springs } from "../../../core/motion.js";
import { toCsv, type TableRowWithId } from "../../../core/tables.js";
import { useControllableState } from "../../../core/state.js";
import { Button } from "../components/actions/button.js";
import {
  DataTable,
  dataTableCellText,
  sortDataTableRows,
  type DataTableColumn,
  type DataTableDensity,
  type DataTableLabels,
  type DataTableSort,
} from "../components/data-display/data-table.js";
import {
  FilterToolbar,
  type FilterToolbarField,
  type FilterToolbarFilters,
  type FilterToolbarOption,
  type filterToolbarLabels,
} from "../components/data-display/filter-toolbar.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import { Pagination, type PaginationLabels } from "../components/navigation/pagination.js";
import { fillLabel } from "../../../core/controls.js";
import { Tabs } from "../components/navigation/tabs.js";
import { Panel, type HeadingLevel, type PanelStateProps } from "./parts.js";

/** A Data table column that can also be filtered from the toolbar. */
export interface RecordsTableColumn<T> extends DataTableColumn<T> {
  /** Makes the column a filter: its choices, and the value (or values) each row has, e.g. `(row) => row.stage`. */
  filter?: {
    options: FilterToolbarOption[];
    value: (row: T) => string | readonly string[];
    /** One choice at a time. */
    single?: boolean;
  };
}

/** A saved view: a tab that applies its own filters, sort and search. */
export interface RecordsTableView {
  id: string;
  label: string;
  /** Values by column key, e.g. `{ stage: ["won"] }`. */
  filters?: FilterToolbarFilters;
  sort?: DataTableSort | null;
  search?: string;
}

/** An action for the selected rows, shown in the bar that appears once rows are selected. */
export interface RecordsTableBulkAction {
  id: string;
  label: string;
  icon?: ReactNode;
  /** "critical" draws the action as a destructive button, e.g. for Archive or Delete. */
  tone?: "neutral" | "critical";
  /** Gets the ids of the selected rows that the current view shows; the selection clears afterwards. */
  onSelect: (ids: string[]) => void;
}

/** Every word the table writes itself, for translation. */
export interface RecordsTableLabels {
  /** Names the table when there is no `label` and the title is not plain text: "Records". */
  records: string;
  /** Names the view tabs: "Views". */
  views: string;
  /** Names the toolbar: "{table} filters". */
  filters: string;
  /** Saves the matching rows as CSV: "Export". */
  export: string;
  /** Names the bar for the selected rows: "Selected rows". */
  selectedRows: string;
  /** The count in that bar: "{count} selected". */
  selected: string;
  /** Saves the selected rows: "Export selected". */
  exportSelected: string;
  /** Clears the selection: "Clear selection". */
  clearSelection: string;
  /** The empty heading: "No {items} match", where `items` is `itemLabel.other`. */
  noMatch: string;
  /** Under it while filtered: "Try other filters or a different search.". */
  noMatchHint: string;
  /** Under it otherwise: "This view has no {items} yet.". */
  emptyView: string;
  /** Clears the filters and search: "Clear filters". */
  clearFilters: string;
}

const DEFAULT_LABELS: RecordsTableLabels = {
  records: "Records",
  views: "Views",
  filters: "{table} filters",
  export: "Export",
  selectedRows: "Selected rows",
  selected: "{count} selected",
  exportSelected: "Export selected",
  clearSelection: "Clear selection",
  noMatch: "No {items} match",
  noMatchHint: "Try other filters or a different search.",
  emptyView: "This view has no {items} yet.",
  clearFilters: "Clear filters",
};

export interface RecordsTableProps<T> extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Every record; the block filters, sorts and pages them. */
  rows: T[];
  columns: RecordsTableColumn<T>[];
  /** Each row's stable id: a field name, or a function such as `(row) => row.ref`. Default "id"; rows without an `id` need it. */
  rowKey?: keyof T | ((row: T) => string);
  /** Saved views as tabs, each with a count, e.g. `[{ id: "all", label: "All" }, { id: "won", label: "Won", filters: { stage: ["won"] } }]`. */
  views?: RecordsTableView[];
  view?: string;
  defaultView?: string;
  onViewChange?: (view: string) => void;
  /** The key of a filter column to show as chips in the toolbar, e.g. "stage". */
  quickFilter?: string;
  /** Placeholder and name of the search field, e.g. "Search deals". */
  searchPlaceholder?: string;
  /** Actions for the selected rows, e.g. Assign or Archive. */
  bulkActions?: RecordsTableBulkAction[];
  /** Ids of the selected rows. */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Called when a row is opened by click, Enter or Space. */
  onRowActivate?: (row: T) => void;
  /** Shows Export, which saves the rows that match the current view, filters and search as CSV. */
  exportable?: boolean;
  /** Gets the CSV text and its rows instead of a download, e.g. to send it to your server. */
  onExport?: (csv: string, rows: T[]) => void;
  /** The download's file name without ".csv". */
  exportName?: string;
  /** Rows per page. */
  pageSize?: number;
  /** The record noun, e.g. `{ one: "deal", other: "deals" }`. */
  itemLabel?: { one: string; other: string };
  density?: DataTableDensity;
  /** The narrowest the table gets before it scrolls sideways, in px. Lower it when `hideBelow` leaves few columns on phones. */
  minWidth?: number;
  /** The block's heading, e.g. "Deals". */
  title?: ReactNode;
  /** A muted line under the title. */
  description?: ReactNode;
  /** One action at the top right, e.g. a New deal button. */
  action?: ReactNode;
  /** Level of the title's heading. */
  headingLevel?: HeadingLevel;
  /** Names the table for screen readers when the title is not plain text. */
  label?: string;
  /** Formats counts and numbers. */
  locale?: string;
  /** Shows placeholder rows while the records load. */
  loading?: boolean;
  /** Shown instead of the table when the records could not load, e.g. "Couldn't load deals". */
  error?: ReactNode;
  /** Called by the error's retry button; without it there is no button. */
  onRetry?: () => void;
  /** Words for the error state. */
  stateLabels?: PanelStateProps["stateLabels"];
  /** Replaces the words the table writes itself, e.g. `{ export: "Exportieren" }`. */
  labels?: Partial<RecordsTableLabels>;
  /** Replaces the data table's own words, e.g. `{ selectAll: "Alle auswählen" }`. */
  tableLabels?: Partial<DataTableLabels>;
  /** Replaces the filter toolbar's own words, e.g. `{ sort: "Sortieren" }`. */
  toolbarLabels?: Partial<typeof filterToolbarLabels>;
  /** Replaces the pager's own words, e.g. `{ next: "Nächste Seite" }`. */
  paginationLabels?: Partial<PaginationLabels>;
  className?: string;
}

/** True when the row passes every filter (values by column key) and the search text. */
export function recordsTableMatches<T>(row: T, columns: readonly RecordsTableColumn<T>[], filters: FilterToolbarFilters, search: string): boolean {
  for (const [key, wanted] of Object.entries(filters)) {
    if (!wanted.length) continue;
    const column = columns.find((c) => c.key === key);
    if (!column?.filter) continue;
    const has = column.filter.value(row);
    const values = typeof has === "string" ? [has] : has;
    if (!values.some((v) => wanted.includes(v))) return false;
  }
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return columns.some((c) => dataTableCellText(c, row).toLowerCase().includes(needle));
}

/** CSV of the rows under the columns' headers, leaving out columns whose header is hidden (such as row actions). */
export function recordsTableCsv<T>(rows: readonly T[], columns: readonly RecordsTableColumn<T>[]): string {
  const shown = columns.filter((c) => !c.hideHeader);
  return toCsv([shown.map((c) => c.header), ...rows.map((row) => shown.map((c) => dataTableCellText(c, row)))]);
}

function download(csv: string, name: string) {
  if (typeof URL.createObjectURL !== "function") return;
  // The byte order mark lets spreadsheet apps read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function RecordsTable<T extends TableRowWithId>(props: RecordsTableProps<T>): ReactNode;
export function RecordsTable<T>(props: RecordsTableProps<T> & { rowKey: keyof T | ((row: T) => string) }): ReactNode;
export function RecordsTable<T>({
  rows,
  columns,
  rowKey = "id" as keyof T,
  views = [],
  view: viewProp,
  defaultView,
  onViewChange,
  quickFilter,
  searchPlaceholder = "Search",
  bulkActions,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  onRowActivate,
  exportable = true,
  onExport,
  exportName = "records",
  pageSize = 10,
  itemLabel = { one: "record", other: "records" },
  density = "comfortable",
  minWidth = 560,
  title,
  description,
  action,
  headingLevel = 2,
  label,
  locale = "en-US",
  loading = false,
  error,
  onRetry,
  stateLabels,
  labels,
  tableLabels,
  toolbarLabels,
  paginationLabels,
  className = "",
  ...rest
}: RecordsTableProps<T>) {
  const reduce = useReduceMotion();
  const t = { ...DEFAULT_LABELS, ...labels };
  const keyOf = (row: T) => (typeof rowKey === "function" ? rowKey(row) : String(row[rowKey]));
  const tableLabel = label ?? (typeof title === "string" ? title : t.records);

  /* The view sets filters, sort and search; changing any of them afterwards stays until another view is picked. */
  const [view, setViewState] = useControllableState(viewProp, defaultView ?? views[0]?.id ?? "", onViewChange);
  const current = views.find((v) => v.id === view);
  const [state, setState] = useState(() => ({ view, filters: current?.filters ?? {}, sort: current?.sort ?? null, search: current?.search ?? "" }));
  // A controlled view that changed from outside resets the rest to that view.
  const live = state.view === view ? state : { view, filters: current?.filters ?? {}, sort: current?.sort ?? null, search: current?.search ?? "" };
  if (live !== state) setState(live);
  const { filters, sort, search } = live;

  const [page, setPage] = useState(1);
  const [selected, setSelected] = useControllableState(selectedProp, defaultSelected, onSelectedChange);

  const update = (patch: Partial<Omit<typeof state, "view">>) => {
    setState({ ...live, ...patch });
    setPage(1);
  };
  const pickView = (id: string) => {
    const next = views.find((v) => v.id === id);
    setViewState(id);
    setState({ view: id, filters: next?.filters ?? {}, sort: next?.sort ?? null, search: next?.search ?? "" });
    setPage(1);
    if (selected.length) setSelected([]);
  };

  // Each choice shows how many records have it, unless the column gives its own counts.
  const fields: FilterToolbarField[] = useMemo(
    () =>
      columns.flatMap((c) => {
        const filter = c.filter;
        if (!filter) return [];
        const has = (row: T, value: string) => {
          const v = filter.value(row);
          return typeof v === "string" ? v === value : v.includes(value);
        };
        const options = filter.options.map((o) => ({ ...o, count: o.count ?? rows.filter((row) => has(row, o.value)).length }));
        return [{ id: c.key, label: c.header, options, single: filter.single }];
      }),
    [columns, rows],
  );
  const sortOptions = useMemo(() => columns.filter((c) => c.sortable).map((c) => ({ key: c.key, label: c.header })), [columns]);

  const matching = useMemo(() => rows.filter((row) => recordsTableMatches(row, columns, filters, search)), [columns, filters, rows, search]);
  const sorted = useMemo(() => sortDataTableRows(matching, columns, sort), [columns, matching, sort]);
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const shownPage = Math.min(page, pages);
  const pageRows = sorted.slice((shownPage - 1) * pageSize, shownPage * pageSize);

  const counts = useMemo(
    () => new Map(views.map((v) => [v.id, rows.filter((row) => recordsTableMatches(row, columns, v.filters ?? {}, v.search ?? "")).length])),
    [columns, rows, views],
  );

  /* Bulk actions act only on selected rows that the current view shows. */
  const matchingIds = new Set(matching.map(keyOf));
  const chosen = selected.filter((id) => matchingIds.has(id));
  const chosenRows = () => sorted.filter((row) => chosen.includes(keyOf(row)));

  const exportRows = (list: T[]) => {
    const csv = recordsTableCsv(list, columns);
    if (onExport) onExport(csv, list);
    else download(csv, exportName);
  };

  const nf = (n: number) => n.toLocaleString(locale);
  const filtered = search.trim() !== "" || Object.values(filters).some((v) => v.length > 0);

  return (
    <Panel {...rest} error={error} onRetry={onRetry} stateLabels={stateLabels} title={title} description={description} action={action} level={headingLevel} padding="none" sheet className={`overflow-hidden ${className}`}>
      {views.length > 0 && (
        <div className="mt-3 border-b border-line px-5">
          <Tabs
            size="sm"
            variant="underline"
            label={t.views}
            value={view}
            onValueChange={pickView}
            items={views.map((v) => ({ value: v.id, label: v.label, count: nf(counts.get(v.id) ?? 0) }))}
            className="-mb-px"
          />
        </div>
      )}

      <FilterToolbar
        label={fillLabel(t.filters, { table: tableLabel })}
        searchPlaceholder={searchPlaceholder}
        search={search}
        onSearchChange={(next) => update({ search: next })}
        fields={fields}
        filters={filters}
        onFiltersChange={(next) => update({ filters: next })}
        quickFilter={quickFilter}
        sortOptions={sortOptions}
        sort={sort}
        onSortChange={(next) => update({ sort: next })}
        resultCount={matching.length}
        totalCount={filtered ? rows.length : undefined}
        itemLabel={itemLabel}
        locale={locale}
        labels={toolbarLabels}
        className="px-5 py-3"
      >
        {exportable && (
          <Button size="sm" variant="outline" leadingIcon={<Download aria-hidden strokeWidth={1.75} />} onClick={() => exportRows(sorted)} disabled={!sorted.length}>
            {t.export}
          </Button>
        )}
      </FilterToolbar>

      <AnimatePresence initial={false}>
        {chosen.length > 0 && (
          <motion.div
            key="bulk"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : springs.glide}
            className="overflow-hidden"
          >
            <div role="group" aria-label={t.selectedRows} className="mx-3 mb-2 flex flex-wrap items-center gap-1.5 rounded-control bg-signal-wash py-1 ps-3 pe-1">
              <p className="me-auto text-label font-medium leading-5 tabular-nums text-signal-ink">
                {fillLabel(t.selected, { count: nf(chosen.length) })}
              </p>
              {bulkActions?.map((a) => (
                <Button
                  key={a.id}
                  size="sm"
                  variant={a.tone === "critical" ? "destructive" : "ghost"}
                  leadingIcon={a.icon}
                  onClick={() => {
                    a.onSelect(chosen);
                    setSelected([]);
                  }}
                  className={a.tone === "critical" ? "" : "text-signal-ink"}
                >
                  {a.label}
                </Button>
              ))}
              {exportable && (
                <Button size="sm" variant="ghost" leadingIcon={<Download aria-hidden strokeWidth={1.75} />} onClick={() => exportRows(chosenRows())} className="text-signal-ink">
                  {t.exportSelected}
                </Button>
              )}
              <Button size="sm" variant="ghost" leadingIcon={<X aria-hidden strokeWidth={1.75} />} onClick={() => setSelected([])} className="text-signal-ink">
                {t.clearSelection}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <DataTable
        label={tableLabel}
        variant="plain"
        rows={pageRows}
        columns={columns}
        rowKey={rowKey}
        manualSort
        sort={sort}
        onSortChange={(next) => update({ sort: next })}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        onRowActivate={onRowActivate}
        density={density}
        minWidth={minWidth}
        locale={locale}
        loading={loading}
        labels={tableLabels}
        empty={
          <EmptyState
            variant="no-results"
            size="sm"
            headingAs={headingLevel < 4 ? (`h${headingLevel + 1}` as "h3" | "h4") : "h4"}
            title={fillLabel(t.noMatch, { items: itemLabel.other })}
            description={filtered ? t.noMatchHint : fillLabel(t.emptyView, { items: itemLabel.other })}
            primaryAction={filtered ? { label: t.clearFilters, onClick: () => update({ filters: {}, search: "" }) } : undefined}
          />
        }
        footer={
          sorted.length > pageSize ? (
            <Pagination
              total={sorted.length}
              page={shownPage}
              onPageChange={setPage}
              pageSize={pageSize}
              variant="compact"
              itemLabel={itemLabel.other}
              locale={locale}
              labels={paginationLabels}
            />
          ) : undefined
        }
      />
    </Panel>
  );
}
