/*!
 * Kiln · Porcelain · Filter toolbar
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/filter-toolbar/filter-toolbar.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: built from Kiln's Input, FilterChips, Popover, Checkbox, RadioGroup, Button and IconButton; the
 * toolbar owns the filter values (controlled or not) instead of taking ready-made chips; adds search, a quick filter
 * row, sort and view controls and a result count; token utilities instead of the CSS module; `ref` as a prop.
 * Kept: the two-step Add filter menu, chips that show the field and its values, focus handed to the next chip when one
 * is removed, and a polite announcement of each change.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownUp, ChevronLeft, ChevronRight, ListFilter, Search, X } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { Button } from "../actions/button.js";
import { IconButton } from "../actions/icon-button.js";
import { Checkbox } from "../choice/checkbox.js";
import { FilterChips } from "../choice/filter-chips.js";
import { RadioGroup } from "../choice/radio-group.js";
import { Popover } from "../overlays/popover.js";
import { Input } from "../text-entry/input.js";

/** One value a field can take. */
export interface FilterToolbarOption {
  value: string;
  label: string;
  /** How many records have this value, shown beside it. */
  count?: number;
  icon?: ReactNode;
}

/** Something people can filter by, such as Status or Owner. */
export interface FilterToolbarField {
  id: string;
  label: string;
  icon?: ReactNode;
  options: FilterToolbarOption[];
  /** One value at a time instead of any number. */
  single?: boolean;
}

/** Chosen values by field id, e.g. `{ status: ["active", "paused"] }`. A field with no values is not filtering. */
export type FilterToolbarFilters = Record<string, string[]>;
export type FilterToolbarSortDirection = "asc" | "desc";
/** The same shape as a Data table's sort, so the two can share one state. */
export interface FilterToolbarSort {
  key: string;
  direction: FilterToolbarSortDirection;
}
export interface FilterToolbarSortOption {
  key: string;
  label: string;
}
/** One way to lay out the results, such as a table or a board. */
export interface FilterToolbarView {
  value: string;
  label: string;
  icon: ReactNode;
}

export interface FilterToolbarProps extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  /** Names the toolbar for screen readers, e.g. "Deal filters". */
  label?: string;
  /** Shows the search field. */
  searchable?: boolean;
  /** The search text. */
  search?: string;
  defaultSearch?: string;
  onSearchChange?: (search: string) => void;
  /** Placeholder and accessible name of the search field, e.g. "Search deals". */
  searchPlaceholder?: string;
  /** The fields people can filter by. */
  fields?: FilterToolbarField[];
  filters?: FilterToolbarFilters;
  defaultFilters?: FilterToolbarFilters;
  onFiltersChange?: (filters: FilterToolbarFilters) => void;
  /** The id of one field to show as chips in the toolbar, e.g. "status"; the others live under Filter. */
  quickFilter?: string;
  /** The columns people can sort by. Leave it out to hide Sort. */
  sortOptions?: FilterToolbarSortOption[];
  sort?: FilterToolbarSort | null;
  defaultSort?: FilterToolbarSort | null;
  onSortChange?: (sort: FilterToolbarSort | null) => void;
  /** Layouts to switch between, e.g. table and board. Leave it out to hide the switch. */
  views?: FilterToolbarView[];
  view?: string;
  defaultView?: string;
  onViewChange?: (view: string) => void;
  /** How many records match, e.g. 24. */
  resultCount?: number;
  /** How many records there are before filtering, e.g. 120; shown as "24 of 120". */
  totalCount?: number;
  /** The record noun, e.g. `{ one: "deal", other: "deals" }`. */
  itemLabel?: { one: string; other: string };
  /** Actions at the end of the toolbar, such as an Export button. */
  children?: ReactNode;
  /** Formats the counts. */
  locale?: string;
  /** Every word the toolbar writes; `{field}`, `{count}` and the like are filled in. */
  labels?: Partial<FilterToolbarLabels>;
  className?: string;
}

/** Every word FilterToolbar writes itself. `{name}` slots are filled in. */
export interface FilterToolbarLabels {
  /** "Any": a field with nothing picked. */
  any: string;
  /** "{count} selected": a field with more than two values picked. */
  selected: string;
  /** "All": the option that clears a field. */
  all: string;
  /** "Filter": the button that opens the fields. */
  filter: string;
  /** "Add filter" */
  addFilter: string;
  /** "{field} filter": a field's chip. */
  fieldFilter: string;
  /** "Remove the {field} filter" */
  removeFilter: string;
  /** "Removed the {field} filter": announced. */
  removed: string;
  /** "Fields": the list of fields. */
  fields: string;
  /** "Back to fields" */
  backToFields: string;
  /** "Clear all" */
  clearAll: string;
  /** "Filters cleared": announced. */
  cleared: string;
  /** "{count} {noun}": the result count. */
  count: string;
  /** "{count} of {total} {noun}": the result count out of a total. */
  countOfTotal: string;
  /** "Sort": the sort button and its panel. */
  sort: string;
  /** "Sort by" */
  sortBy: string;
  /** "Order" */
  order: string;
  /** "Ascending" */
  ascending: string;
  /** "Descending" */
  descending: string;
  /** "Clear sort" */
  clearSort: string;
  /** "View" */
  view: string;
}

/** The toolbar's own words, in English. */
export const filterToolbarLabels: FilterToolbarLabels = {
  any: "Any",
  selected: "{count} selected",
  all: "All",
  filter: "Filter",
  addFilter: "Add filter",
  fieldFilter: "{field} filter",
  removeFilter: "Remove the {field} filter",
  removed: "Removed the {field} filter",
  fields: "Fields",
  backToFields: "Back to fields",
  clearAll: "Clear all",
  cleared: "Filters cleared",
  count: "{count} {noun}",
  countOfTotal: "{count} of {total} {noun}",
  sort: "Sort",
  sortBy: "Sort by",
  order: "Order",
  ascending: "Ascending",
  descending: "Descending",
  clearSort: "Clear sort",
  view: "View",
};

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

/** "Active", "Active, Paused" or "3 selected". */
export function filterToolbarSummary(field: FilterToolbarField, values: readonly string[], labels: Pick<FilterToolbarLabels, "any" | "selected"> = filterToolbarLabels): string {
  if (values.length === 0) return labels.any;
  if (values.length > 2) return fillLabel(labels.selected, { count: values.length });
  return values.map((v) => field.options.find((o) => o.value === v)?.label ?? v).join(", ");
}

/** Moves focus among `[data-ft-item]` rows with the arrow keys, Home and End. */
function onListKeys(e: KeyboardEvent<HTMLElement>, back?: () => void) {
  const target = e.target as HTMLElement;
  if (!target.matches("[data-ft-item]")) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-ft-item]")];
  const at = items.indexOf(target);
  const go = (i: number) => {
    e.preventDefault();
    items[(i + items.length) % items.length]?.focus();
  };
  if (e.key === "ArrowDown") go(at + 1);
  else if (e.key === "ArrowUp") go(at - 1);
  else if (e.key === "Home") go(0);
  else if (e.key === "End") go(items.length - 1);
  else if (e.key === (getComputedStyle(e.currentTarget).direction === "rtl" ? "ArrowRight" : "ArrowLeft") && back) {
    e.preventDefault();
    back();
  }
}

function Count({ value, locale }: { value?: number; locale: string }) {
  if (value === undefined) return null;
  // The space keeps the name "High 3" rather than "High3"; the margin sets the visible gap.
  return (
    <>
      {" "}
      <span className="ms-1 text-caption leading-4 tabular-nums text-ink-muted">{value.toLocaleString(locale)}</span>
    </>
  );
}

/** The values of one field: checkboxes, or radios for a single-value field. */
function ValueList({ field, values, onChange, locale, back }: { field: FilterToolbarField; values: string[]; onChange: (next: string[]) => void; locale: string; back?: () => void }) {
  if (field.single) {
    return (
      <RadioGroup
        size="sm"
        aria-label={field.label}
        value={values[0] ?? ""}
        onValueChange={(v) => onChange([v])}
        options={field.options.map((o) => ({ value: o.value, label: o.label, meta: o.count?.toLocaleString(locale) }))}
        className="px-2 py-1"
      />
    );
  }
  return (
    <div role="group" aria-label={field.label} onKeyDown={(e) => onListKeys(e, back)} className="flex max-h-72 flex-col overflow-y-auto">
      {field.options.map((o) => (
        <Checkbox
          key={o.value}
          size="sm"
          data-ft-item=""
          checked={values.includes(o.value)}
          onCheckedChange={(on) => onChange(on ? [...values, o.value] : values.filter((v) => v !== o.value))}
          label={
            <span className="inline-flex items-center gap-1.5">
              {o.icon && <span className="grid shrink-0 text-ink-muted [&_svg]:size-4">{o.icon}</span>}
              {o.label}
              <Count value={o.count} locale={locale} />
            </span>
          }
          className="min-h-8 w-full rounded-control-xs px-2 py-1.5 hover:bg-inset"
        />
      ))}
    </div>
  );
}

export function FilterToolbar({
  label = "Filters",
  searchable = true,
  search: searchProp,
  defaultSearch = "",
  onSearchChange,
  searchPlaceholder = "Search",
  fields = [],
  filters: filtersProp,
  defaultFilters = {},
  onFiltersChange,
  quickFilter,
  sortOptions,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  views,
  view: viewProp,
  defaultView,
  onViewChange,
  resultCount,
  totalCount,
  itemLabel = { one: "result", other: "results" },
  labels,
  children,
  locale = "en-US",
  className = "",
  ...rest
}: FilterToolbarProps) {
  const reduce = useReduceMotion();
  const uid = useId();
  const text = { ...filterToolbarLabels, ...labels };
  const [search, setSearch] = useControllableState(searchProp, defaultSearch, onSearchChange);
  const [filters, setFilters] = useControllableState(filtersProp, defaultFilters, onFiltersChange);
  const [sort, setSort] = useControllableState<FilterToolbarSort | null>(sortProp, defaultSort, onSortChange);
  const [view, setView] = useControllableState(viewProp, defaultView ?? views?.[0]?.value ?? "", onViewChange);

  const searchRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const viewsRef = useRef<HTMLDivElement>(null);

  const quick = fields.find((f) => f.id === quickFilter);
  const others = fields.filter((f) => f.id !== quickFilter);
  const fieldOf = (id: string) => fields.find((f) => f.id === id);

  /* While a chip's own popover is open, the chip stays even with every value cleared. */
  const [editing, setEditing] = useState<string | null>(null);
  const applied = Object.keys(filters).filter((id) => id !== quickFilter && fieldOf(id) && ((filters[id]?.length ?? 0) > 0 || id === editing));
  const active = Object.values(filters).some((v) => v.length > 0) || search.trim() !== "";

  /* Focus to hand over after a chip goes away: the id of the chip to focus, or "" for the Filter button. */
  const pendingFocus = useRef<string | null>(null);
  useEffect(() => {
    const id = pendingFocus.current;
    if (id === null) return;
    pendingFocus.current = null;
    const chip = id ? chipsRef.current?.querySelector<HTMLElement>(`[data-ft-chip="${CSS.escape(id)}"]`) : null;
    (chip ?? addRef.current ?? searchRef.current)?.focus();
  });

  const [said, setSaid] = useState("");
  const say = (line: string) => setSaid((prev) => line + (prev.endsWith(" ") ? "" : " "));

  const setField = (id: string, values: string[]) => {
    const next = { ...filters };
    if (values.length) next[id] = values;
    else delete next[id];
    setFilters(next);
  };
  const remove = (id: string, index: number, fromKeyboard: boolean) => {
    const field = fieldOf(id);
    setField(id, []);
    if (fromKeyboard) pendingFocus.current = applied[index + 1] ?? applied[index - 1] ?? "";
    say(fillLabel(text.removed, { field: field?.label ?? id }));
  };
  const clearAll = () => {
    setFilters({});
    if (search) setSearch("");
    say(text.cleared);
    (searchRef.current ?? addRef.current)?.focus();
  };

  /* Add filter: the field list, then that field's values. */
  const [step, setStep] = useState<string | null>(null);
  const stepField = step ? fieldOf(step) : undefined;
  const stepList = useRef<HTMLDivElement>(null);
  const backTo = useRef<string | null>(null);
  useEffect(() => {
    const list = stepList.current;
    if (!list) return;
    const target = step
      ? (list.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ?? list.querySelector<HTMLElement>('[data-ft-item], [role="radio"]'))
      : backTo.current ? list.querySelector<HTMLElement>(`[data-ft-field="${backTo.current}"]`) : null;
    target?.focus();
  }, [step]);

  const nf = (n: number) => n.toLocaleString(locale);
  const noun = (n: number) => (n === 1 ? itemLabel.one : itemLabel.other);
  const countText = resultCount === undefined ? null : totalCount !== undefined && totalCount !== resultCount ? fillLabel(text.countOfTotal, { count: nf(resultCount), total: nf(totalCount), noun: noun(totalCount) }) : fillLabel(text.count, { count: nf(resultCount), noun: noun(resultCount) });

  const chipMotion = reduce
    ? { initial: false as const, exit: { opacity: 0, transition: { duration: 0 } } }
    : { layout: "position" as const, initial: { opacity: 0, scale: 0.92 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.92, transition: { duration: 0.12 } }, transition: springs.snap };

  const sortLabel = sort ? sortOptions?.find((o) => o.key === sort.key)?.label : undefined;

  const onViewKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!views?.length) return;
    const at = views.findIndex((v) => v.value === view);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    const step = e.key === forward || e.key === "ArrowDown" ? 1 : e.key === backward || e.key === "ArrowUp" ? -1 : 0;
    const edge = e.key === "Home" ? 0 : e.key === "End" ? views.length - 1 : null;
    if (!step && edge === null) return;
    e.preventDefault();
    const next = views[edge ?? (at + step + views.length) % views.length];
    if (!next) return;
    setView(next.value);
    viewsRef.current?.querySelector<HTMLElement>(`[data-ft-view="${next.value}"]`)?.focus();
  };

  return (
    <div {...rest} role="group" aria-label={label} className={`@container min-w-0 ${className}`}>
      <div ref={chipsRef} className="flex flex-wrap items-center gap-2">
        {searchable && (
          <Input
            ref={searchRef}
            type="text"
            role="searchbox"
            enterKeyHint="search"
            clearable
            size="sm"
            value={search}
            onValueChange={setSearch}
            onKeyDown={(e) => {
              if (e.key === "Escape" && search) {
                e.preventDefault();
                setSearch("");
              }
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            autoComplete="off"
            leadingIcon={<Search aria-hidden strokeWidth={1.75} />}
            className="w-full @lg:w-60"
          />
        )}

        {quick && (
          <FilterChips
            size="sm"
            aria-label={quick.label}
            multiple={!quick.single}
            all={quick.single ? text.all : false}
            clearLabel={false}
            locale={locale}
            options={quick.options.map((o) => ({ value: o.value, label: o.label, count: o.count, icon: o.icon }))}
            value={filters[quick.id] ?? []}
            onValueChange={(next) => setField(quick.id, next)}
          />
        )}

        <AnimatePresence initial={false} mode="popLayout">
          {applied.map((id, index) => {
            const field = fieldOf(id);
            if (!field) return null;
            const values = filters[id] ?? [];
            return (
              <motion.div key={id} {...chipMotion} className="inline-flex h-8 items-stretch rounded-chip bg-inset text-label leading-5 text-ink">
                <Popover
                  portal
                  width={248}
                  padding="sm"
                  aria-label={fillLabel(text.fieldFilter, { field: field.label })}
                  onOpenChange={(open) => {
                    setEditing(open ? id : null);
                    if (!open && !(filters[id]?.length ?? 0)) pendingFocus.current = "";
                  }}
                  trigger={
                    <button type="button" data-ft-chip={id} className={`flex items-center gap-1 rounded-s-chip ps-3 pe-1.5 transition-colors hover:bg-tint ${focusRing}`}>
                      {field.icon && <span className="grid shrink-0 text-ink-muted [&_svg]:size-4">{field.icon}</span>}
                      <span className="text-ink-muted">{field.label}:</span>{" "}
                      <span className="max-w-48 truncate font-medium">{filterToolbarSummary(field, values, text)}</span>
                    </button>
                  }
                >
                  <ValueList field={field} values={values} onChange={(next) => setField(id, next)} locale={locale} />
                </Popover>
                <button
                  type="button"
                  aria-label={fillLabel(text.removeFilter, { field: field.label })}
                  onClick={(e) => remove(id, index, e.detail === 0)}
                  className={`grid w-7 place-items-center rounded-e-chip text-ink-muted transition-colors hover:bg-tint hover:text-ink ${focusRing}`}
                >
                  <X size={14} strokeWidth={1.75} aria-hidden />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {others.length > 0 && (
          <Popover
            portal
            width={248}
            padding="sm"
            aria-label={stepField ? fillLabel(text.fieldFilter, { field: stepField.label }) : text.addFilter}
            onOpenChange={(open) => {
              if (!open) {
                backTo.current = null;
                setStep(null);
              }
            }}
            trigger={
              <Button ref={addRef} size="sm" variant="ghost" leadingIcon={<ListFilter aria-hidden strokeWidth={1.75} />}>
                {text.filter}
              </Button>
            }
          >
            <div ref={stepList}>
              {stepField ? (
                <>
                  <div className="mb-1 flex items-center gap-1 border-b border-line-soft pb-1.5">
                    <IconButton
                      size="xs"
                      shape="square"
                      variant="ghost"
                      aria-label={text.backToFields}
                      onClick={() => {
                        backTo.current = stepField.id;
                        setStep(null);
                      }}
                    >
                      <ChevronLeft aria-hidden strokeWidth={1.75} />
                    </IconButton>
                    <span className="text-label font-medium leading-5 text-ink">{stepField.label}</span>
                  </div>
                  <ValueList
                    field={stepField}
                    values={filters[stepField.id] ?? []}
                    onChange={(next) => setField(stepField.id, next)}
                    locale={locale}
                    back={() => {
                      backTo.current = stepField.id;
                      setStep(null);
                    }}
                  />
                </>
              ) : (
                <div role="group" aria-label={text.fields} onKeyDown={(e) => onListKeys(e)} className="flex flex-col">
                  {others.map((f) => {
                    const n = filters[f.id]?.length ?? 0;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        data-ft-item=""
                        data-ft-field={f.id}
                        onClick={() => setStep(f.id)}
                        onKeyDown={(e) => {
                          if (e.key === "ArrowRight") {
                            e.preventDefault();
                            setStep(f.id);
                          }
                        }}
                        className={`flex h-8 items-center gap-2 rounded-control-xs px-2 text-start text-label leading-5 text-ink transition-colors hover:bg-inset ${focusRing} focus-visible:ring-offset-0`}
                      >
                        {f.icon && <span className="grid shrink-0 text-ink-muted [&_svg]:size-4">{f.icon}</span>}
                        <span className="min-w-0 flex-1 truncate">{f.label}</span>
                        {n > 0 && <span className="rounded-chip bg-signal-wash px-1.5 text-caption leading-4 tabular-nums text-signal-ink">{nf(n)}</span>}
                        <ChevronRight size={14} strokeWidth={1.75} aria-hidden className="shrink-0 text-ink-muted" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </Popover>
        )}

        {active && (
          <Button size="sm" variant="ghost" onClick={clearAll} className="text-ink-muted">
            {text.clearAll}
          </Button>
        )}

        <div className="ms-auto flex flex-wrap items-center gap-1.5">
          {countText !== null && (
            <p role="status" className="px-1 text-label leading-5 tabular-nums text-ink-muted">
              {countText}
            </p>
          )}
          {sortOptions && sortOptions.length > 0 && (
            <Popover
              portal
              width={232}
              align="end"
              aria-label={text.sort}
              trigger={
                <Button size="sm" variant="ghost" leadingIcon={<ArrowDownUp aria-hidden strokeWidth={1.75} />}>
                  {text.sort}
                  {sortLabel && <span className="font-normal text-ink-muted @max-md:sr-only">· {sortLabel}</span>}
                </Button>
              }
            >
              <div className="flex flex-col gap-4">
                <RadioGroup
                  size="sm"
                  label={text.sortBy}
                  value={sort?.key ?? ""}
                  onValueChange={(key) => setSort({ key, direction: sort?.direction ?? "asc" })}
                  options={sortOptions.map((o) => ({ value: o.key, label: o.label }))}
                />
                {sort && (
                  <RadioGroup
                    size="sm"
                    label={text.order}
                    orientation="horizontal"
                    value={sort.direction}
                    onValueChange={(direction) => setSort({ key: sort.key, direction: direction as FilterToolbarSortDirection })}
                    options={[
                      { value: "asc", label: text.ascending },
                      { value: "desc", label: text.descending },
                    ]}
                  />
                )}
                {sort && (
                  <Button size="xs" variant="outline" onClick={() => setSort(null)} className="self-start">
                    {text.clearSort}
                  </Button>
                )}
              </div>
            </Popover>
          )}
          {views && views.length > 1 && (
            <div ref={viewsRef} role="radiogroup" aria-label={text.view} onKeyDown={onViewKeys} className="flex items-center gap-0.5 rounded-control-sm bg-inset p-0.5">
              {views.map((v) => {
                const on = v.value === view;
                return (
                  <button
                    key={v.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={v.label}
                    title={v.label}
                    data-ft-view={v.value}
                    tabIndex={on ? 0 : -1}
                    onClick={() => setView(v.value)}
                    className={`relative grid size-7 place-items-center rounded-control-xs transition-colors [&_svg]:relative [&_svg]:size-4 ${on ? "text-ink" : "text-ink-muted hover:text-ink"} ${focusRing}`}
                  >
                    {on && (
                      <motion.span
                        layoutId={`${uid}-view`}
                        aria-hidden
                        transition={reduce ? { duration: 0 } : springs.snap}
                        className="absolute inset-0 rounded-control-xs bg-panel shadow-control dark:bg-float"
                      />
                    )}
                    {v.icon}
                  </button>
                );
              })}
            </div>
          )}
          {children}
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
