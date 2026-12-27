/*!
 * Kiln · Porcelain · Task table
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/tables/one/task-table.tsx and
 * parts.tsx @ e619cf0.
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Tabs, Input, Kbd, Dropdown menu, Segmented control, Icon button, Button, Badge,
 * Avatar, Status icon, Priority icon, Data table, Pagination and Empty state with Porcelain tokens; Kiln's status and
 * priority vocabularies; lucide icons in place of Keyline; no sample content: projects, people and labels come from
 * props; "Add task" shows only with `onTaskAdd` and hands the work to it; the table view's rows-per-page and the group
 * pagers are Kiln's Pagination; headings take a level; ⌘K / Ctrl+K is opt-in and shows the platform's key.
 */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode, type ComponentProps } from "react";
import { ArrowDownWideNarrow, ArrowUpDown, CircleCheck, CirclePlus, CircleUser, ClipboardCheck, EyeOff, Globe, Hash, List, Lock, MoreHorizontal, PanelsTopLeft, Search, SlidersHorizontal, Table, User } from "lucide-react";
import { useControllableState } from "../../../core/state.js";
import { modifierKeyLabel } from "../../../core/sidebars-data.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import { Avatar, AvatarGroup } from "../components/data-display/avatar.js";
import { DataTable, type DataTableColumn } from "../components/data-display/data-table.js";
import { Kbd } from "../components/data-display/kbd.js";
import { Badge, type BadgeTone } from "../components/feedback/badge.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import { PRIORITIES, PRIORITY_LABELS, PriorityIcon, type Priority } from "../components/feedback/priority-icon.js";
import { STATUS_LABELS, StatusIcon, WORKFLOW_STATUSES, type WorkflowStatus } from "../components/feedback/status-icon.js";
import { Pagination } from "../components/navigation/pagination.js";
import { Tabs } from "../components/navigation/tabs.js";
import { DropdownMenu, type DropdownMenuEntry } from "../components/overlays/dropdown-menu.js";
import { Tooltip } from "../components/overlays/tooltip.js";
import { Input } from "../components/text-entry/input.js";
import type { HeadingLevel } from "./parts.js";

export interface TaskTablePerson {
  /** Unique key, e.g. "u-ada". */
  id: string;
  /** e.g. "Ada Brennan". */
  name: string;
  /** A photo URL. Without one the avatar shows initials. */
  avatar?: string;
}

export interface TaskTableLabel {
  /** Unique key, e.g. "research". */
  id: string;
  /** e.g. "Research". */
  name: string;
  /** The badge's tone (default neutral). */
  tone?: BadgeTone;
}

export interface TaskTableTask {
  /** Unique key, e.g. "t-104". */
  id: string;
  /** e.g. "Draft the onboarding checklist". */
  title: string;
  status: WorkflowStatus;
  priority: Priority;
  /** A label's id. */
  label?: string;
  /** The due date as `YYYY-MM-DD`, e.g. "2026-03-15". */
  due?: string;
  /** The assignee's person id. */
  assignee?: string;
  /** How many subtasks it has, e.g. 3. */
  subtasks?: number;
  /** The parent task's title, for grouping by parent. */
  parent?: string;
}

export interface TaskTableProject {
  /** Unique key, e.g. "p-web". */
  id: string;
  /** e.g. "Website refresh". */
  name: string;
  /** Shows a globe or a lock beside the name. */
  visibility?: "public" | "private";
  tasks: TaskTableTask[];
}

/** A task with the id of the project it belongs to, as views and `onTaskOpen` get it. */
export type TaskTableRow = TaskTableTask & { project: string };
export type TaskTableView = "overview" | "list" | "table";
export type TaskTableGroupBy = "label" | "assignee" | "status" | "parent" | "priority" | "none";
export type TaskTableSortKey = "due" | "priority" | "title" | "status";
export interface TaskTableSort {
  key: TaskTableSortKey;
  direction: "asc" | "desc";
}
export interface TaskTableFilters {
  status: WorkflowStatus[];
  priority: Priority[];
  label: string[];
  assignee: string[];
}

export interface TaskTableProps extends Omit<ComponentProps<"section">, "action" | "title"> {
  /** The page's name, e.g. "Tasks"; the breadcrumb ends in the current view (default "Tasks"). */
  title?: string;
  /** Controls at the end of the header, e.g. a Share button. */
  action?: ReactNode;
  /** Heading level for the view name; panels and groups go one and two below (default 2). */
  headingLevel?: HeadingLevel;
  /** The projects and their tasks. */
  projects: TaskTableProject[];
  /** Everyone who can be assigned. */
  people?: TaskTablePerson[];
  /** The labels tasks can carry. */
  labels?: TaskTableLabel[];
  /** The signed-in person's id: "Only my tasks" filters to it. */
  currentUserId?: string;
  /** overview: a panel per project; list: one panel grouped by status; table: rows and columns. Controlled. */
  view?: TaskTableView;
  /** The view at first, uncontrolled (default "overview"). */
  defaultView?: TaskTableView;
  /** Called when a view tab is chosen. */
  onViewChange?: (view: TaskTableView) => void;
  /** How the overview's panels group at first; each panel can change its own (default "label"). */
  defaultGroupBy?: TaskTableGroupBy;
  /** The sort, when you control it. */
  sort?: TaskTableSort;
  /** The sort at first, uncontrolled (default due date, ascending). */
  defaultSort?: TaskTableSort;
  /** Called with the new sort. */
  onSortChange?: (sort: TaskTableSort) => void;
  /** The filters, when you control them. */
  filters?: TaskTableFilters;
  /** The filters at first, uncontrolled. */
  defaultFilters?: Partial<TaskTableFilters>;
  /** Called with the new filters. */
  onFiltersChange?: (filters: TaskTableFilters) => void;
  /** Rows per group in the overview and list (default 5). */
  pageSize?: number;
  /** Rows per page in the table at first (default 10). */
  tablePageSize?: number;
  /** The open task's id, when you control it. Its row is marked. */
  activeTaskId?: string | null;
  /** Called with a task when its row is chosen, e.g. to open its details. */
  onTaskOpen?: (task: TaskTableRow) => void;
  /** Shows "Add task"; called when it is pressed. */
  onTaskAdd?: () => void;
  /** ⌘K / Ctrl+K focuses the search. Give it to one table per page. */
  searchShortcut?: boolean;
}

const EMPTY_FILTERS: TaskTableFilters = { status: [], priority: [], label: [], assignee: [] };
const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 };
const STATUS_RANK = Object.fromEntries(WORKFLOW_STATUSES.map((s, i) => [s, i])) as Record<WorkflowStatus, number>;
const SORT_LABELS: Record<TaskTableSortKey, string> = { due: "Due date", priority: "Priority", title: "Name", status: "Status" };
const GROUP_LABELS: Record<TaskTableGroupBy, string> = { label: "Label", assignee: "Assignee", status: "Status", parent: "Parent", priority: "Priority", none: "None" };
const VIEWS: { value: TaskTableView; label: string; icon: ReactNode }[] = [
  { value: "overview", label: "Overview", icon: <PanelsTopLeft /> },
  { value: "list", label: "List", icon: <List /> },
  { value: "table", label: "Table", icon: <Table /> },
];
const MARKS = ["bg-viz-1", "bg-viz-2", "bg-viz-3", "bg-viz-4", "bg-viz-5"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-03-15" → "Mar 15", without time zones moving the day. */
const shortDate = (iso: string | undefined) => (iso ? `${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""} ${Number(iso.slice(8, 10))}` : "–");
const toggleIn = <T,>(list: readonly T[], value: T) => (list.includes(value) ? list.filter((each) => each !== value) : [...list, value]);
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-1 focus-visible:ring-offset-panel";

function compare(sort: TaskTableSort) {
  const dir = sort.direction === "asc" ? 1 : -1;
  return (a: TaskTableRow, b: TaskTableRow) => {
    const by =
      sort.key === "due"
        ? (a.due ?? "9999").localeCompare(b.due ?? "9999")
        : sort.key === "priority"
          ? PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
          : sort.key === "status"
            ? STATUS_RANK[a.status] - STATUS_RANK[b.status]
            : a.title.localeCompare(b.title);
    return by * dir || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
  };
}

interface Context {
  people: Map<string, TaskTablePerson>;
  labels: Map<string, TaskTableLabel>;
  pageSize: number;
  active: string | null | undefined;
  open: (task: TaskTableRow) => void;
  level: HeadingLevel;
  sort: TaskTableSort;
  setSort: (sort: TaskTableSort) => void;
}

/**
 * A project tracker's task table: search, filters, "only mine", completed and sort feed three views. Overview shows a
 * panel per project grouped by label, assignee, status, parent or priority, with each group paged; List shows every
 * task grouped by status; Table shows sortable rows and columns with pages.
 */
export function TaskTable({
  title = "Tasks",
  action,
  headingLevel = 2,
  projects,
  people = [],
  labels = [],
  currentUserId,
  view: viewProp,
  defaultView = "overview",
  onViewChange,
  defaultGroupBy = "label",
  sort: sortProp,
  defaultSort = { key: "due", direction: "asc" },
  onSortChange,
  filters: filtersProp,
  defaultFilters,
  onFiltersChange,
  pageSize = 5,
  tablePageSize = 10,
  activeTaskId,
  onTaskOpen,
  onTaskAdd,
  searchShortcut = false,
  className = "",
  ...rest
}: TaskTableProps) {
  const id = useId();
  const [view, setView] = useControllableState(viewProp, defaultView, onViewChange);
  const [sort, setSort] = useControllableState(sortProp, defaultSort, onSortChange);
  const [filters, setFilters] = useControllableState(filtersProp, { ...EMPTY_FILTERS, ...defaultFilters }, onFiltersChange);
  const [active, setActive] = useControllableState<string | null | undefined>(activeTaskId, null);
  const [query, setQuery] = useState("");
  const [mine, setMine] = useState(false);
  const [hideDone, setHideDone] = useState(false);
  const [columns, setColumns] = useState<1 | 2>(2);
  const [mod, setMod] = useState("⌘");
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => setMod(modifierKeyLabel()), []);

  const peopleById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const labelsById = useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels]);

  // The one pipeline every view reads.
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: TaskTableRow[] = [];
    for (const project of projects) {
      for (const task of project.tasks) {
        if (q && !task.title.toLowerCase().includes(q)) continue;
        if (filters.status.length && !filters.status.includes(task.status)) continue;
        if (filters.priority.length && !filters.priority.includes(task.priority)) continue;
        if (filters.label.length && !(task.label && filters.label.includes(task.label))) continue;
        if (filters.assignee.length && !(task.assignee && filters.assignee.includes(task.assignee))) continue;
        if (mine && task.assignee !== currentUserId) continue;
        if (hideDone && (task.status === "done" || task.status === "canceled")) continue;
        out.push({ ...task, project: project.id });
      }
    }
    return out.sort(compare(sort));
  }, [projects, query, filters, mine, currentUserId, hideDone, sort]);

  const filterCount = filters.status.length + filters.priority.length + filters.label.length + filters.assignee.length;

  useEffect(() => {
    if (!searchShortcut) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchShortcut]);

  const open = (task: TaskTableRow) => {
    setActive(task.id);
    onTaskOpen?.(task);
  };
  const reset = () => {
    setFilters(EMPTY_FILTERS);
    setMine(false);
    setHideDone(false);
    setQuery("");
  };
  const context: Context = { people: peopleById, labels: labelsById, pageSize, active, open, level: headingLevel, sort, setSort };
  const viewLabel = VIEWS.find((v) => v.value === view)?.label ?? "";
  const Heading = `h${headingLevel}` as const;
  const noMatch = <EmptyState variant="no-results" size="sm" title="No tasks match" description="Clear the search or a filter to see tasks here." secondaryAction={{ label: "Reset filters", onClick: reset }} headingAs={(["h3", "h4", "h5"] as const)[headingLevel - 2] as "h3"} />;

  const filterEntries: DropdownMenuEntry[] = [
    {
      type: "sub",
      id: "status",
      label: "Status",
      icon: <CircleCheck />,
      items: WORKFLOW_STATUSES.map((s) => ({ type: "checkbox" as const, id: `status-${s}`, label: STATUS_LABELS[s], icon: <StatusIcon status={s} label={null} />, checked: filters.status.includes(s), onCheckedChange: () => setFilters({ ...filters, status: toggleIn(filters.status, s) }) })),
    },
    {
      type: "sub",
      id: "priority",
      label: "Priority",
      icon: <ArrowDownWideNarrow />,
      items: PRIORITIES.map((p) => ({ type: "checkbox" as const, id: `priority-${p}`, label: PRIORITY_LABELS[p], icon: <PriorityIcon priority={p} label={null} />, checked: filters.priority.includes(p), onCheckedChange: () => setFilters({ ...filters, priority: toggleIn(filters.priority, p) }) })),
    },
    ...(labels.length
      ? [
          {
            type: "sub" as const,
            id: "label",
            label: "Label",
            icon: <Hash />,
            items: labels.map((l) => ({ type: "checkbox" as const, id: `label-${l.id}`, label: l.name, checked: filters.label.includes(l.id), onCheckedChange: () => setFilters({ ...filters, label: toggleIn(filters.label, l.id) }) })),
          },
        ]
      : []),
    ...(people.length
      ? [
          {
            type: "sub" as const,
            id: "assignee",
            label: "Assignee",
            icon: <User />,
            items: people.map((p) => ({ type: "checkbox" as const, id: `assignee-${p.id}`, label: p.name, icon: <Avatar name={p.name} src={p.avatar} size="xs" />, checked: filters.assignee.includes(p.id), onCheckedChange: () => setFilters({ ...filters, assignee: toggleIn(filters.assignee, p.id) }) })),
          },
        ]
      : []),
    ...(filterCount ? [{ type: "separator" as const, id: "clear-sep" }, { id: "clear", label: "Clear filters", onSelect: () => setFilters(EMPTY_FILTERS) }] : []),
  ];

  let body: ReactNode;
  if (view === "table") body = <TaskTableGrid rows={rows} projects={projects} context={context} pageSize={tablePageSize} empty={noMatch} />;
  else if (view === "list") body = <TaskTablePanel title="All tasks" mark={<List aria-hidden className="size-3.5 text-ink-muted" />} tasks={rows} defaultGroupBy="status" context={context} empty={noMatch} />;
  // With nothing left anywhere, one empty state rather than one per project.
  else if (!rows.length) body = noMatch;
  else
    body = (
      <div className={`grid items-start gap-4 ${columns === 2 ? "@6xl:grid-cols-2" : ""}`}>
        {projects.map((project, i) => (
          <TaskTablePanel
            key={project.id}
            title={project.name}
            mark={<span aria-hidden className={`size-3.5 shrink-0 rounded-mini ${MARKS[i % MARKS.length]}`} />}
            visibility={project.visibility}
            tasks={rows.filter((row) => row.project === project.id)}
            defaultGroupBy={defaultGroupBy}
            context={context}
            empty={noMatch}
          />
        ))}
      </div>
    );

  return (
    <section {...rest} aria-labelledby={`${id}-title`} className={`@container flex min-h-0 min-w-0 flex-col rounded-panel bg-panel text-ink shadow-resting ${className}`}>
      <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-body font-medium leading-5">
          <ClipboardCheck aria-hidden className="size-4 shrink-0 text-ink-muted" />
          <span className="hidden text-ink-muted @xl:inline">{title}</span>
          <span aria-hidden className="hidden text-ink-faint @xl:inline">
            /
          </span>
          <Heading id={`${id}-title`} aria-current="page" className="truncate text-body font-semibold text-ink">
            <span className="sr-only @xl:hidden">{title}: </span>
            {viewLabel}
          </Heading>
          <DropdownMenu
            align="start"
            aria-label="Page options"
            items={[
              { id: "columns", label: columns === 2 ? "One column" : "Two columns", onSelect: () => setColumns(columns === 2 ? 1 : 2) },
              { id: "reset", label: "Reset filters", onSelect: reset },
            ]}
            trigger={
              <IconButton aria-label="Page options" size="xs" variant="ghost">
                <MoreHorizontal />
              </IconButton>
            }
          />
        </nav>
        {/* On a narrow section the search takes a row of its own, so it never squeezes to nothing. */}
        <div className="flex w-full min-w-0 items-center gap-2 @xl:ms-auto @xl:w-auto @xl:flex-1 @xl:justify-end">
          {people.length > 0 && (
            <span className="me-1 hidden @5xl:flex">
              <AvatarGroup people={people.map((p) => ({ name: p.name, src: p.avatar }))} size="xs" max={5} />
            </span>
          )}
          <Input
            ref={search}
            type="search"
            size="sm"
            aria-label="Search tasks"
            placeholder="Search tasks…"
            value={query}
            onValueChange={setQuery}
            clearable
            onClear={() => setQuery("")}
            leadingIcon={<Search />}
            trailing={searchShortcut && !query ? <Kbd>{`${mod}K`}</Kbd> : undefined}
            className="min-w-0 flex-1 @xl:max-w-60"
          />
          {action}
        </div>
      </header>

      <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 border-b border-line-soft px-4 pt-1 @5xl:flex-nowrap">
        <Tabs label="Views" size="sm" value={view} onValueChange={(v) => setView(v as TaskTableView)} items={VIEWS.map((v) => ({ value: v.value, label: v.label, icon: v.icon }))} className="-mb-px min-w-0 flex-1" />
        <div className="flex w-full flex-wrap items-center gap-1.5 pb-2 @5xl:w-auto">
          <Tooltip content="Only my tasks">
            <IconButton aria-label="Only my tasks" aria-pressed={mine} size="sm" variant={mine ? "soft" : "outline"} disabled={!currentUserId} onClick={() => setMine(!mine)}>
              <CircleUser />
            </IconButton>
          </Tooltip>
          <Tooltip content={hideDone ? "Show completed" : "Hide completed"}>
            <IconButton aria-label="Hide completed" aria-pressed={hideDone} size="sm" variant={hideDone ? "soft" : "outline"} onClick={() => setHideDone(!hideDone)}>
              <EyeOff />
            </IconButton>
          </Tooltip>
          <DropdownMenu
            align="end"
            aria-label="Filter"
            items={filterEntries}
            trigger={
              <Button variant="outline" size="sm" leadingIcon={<SlidersHorizontal />} aria-label={filterCount ? `Filter, ${filterCount} active` : "Filter"}>
                <span className="hidden @xl:inline">{filterCount ? `Filter (${filterCount})` : "Filter"}</span>
              </Button>
            }
          />
          <TaskTableSortMenu sort={sort} setSort={setSort} trigger="button" />
          {onTaskAdd && (
            <Button variant="primary" size="sm" leadingIcon={<CirclePlus />} onClick={onTaskAdd} className="ms-auto @5xl:ms-0">
              Add task
            </Button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 pt-4">{body}</div>
      <span role="status" aria-live="polite" className="sr-only">
        {`${rows.length} ${rows.length === 1 ? "task" : "tasks"}`}
      </span>
    </section>
  );
}

function TaskTableSortMenu({ sort, setSort, trigger }: { sort: TaskTableSort; setSort: (sort: TaskTableSort) => void; trigger: "button" | "icon" }) {
  return (
    <DropdownMenu
      align="end"
      aria-label="Sort"
      items={[
        { type: "radio", id: "key", label: "Sort by", value: sort.key, onValueChange: (key) => setSort({ ...sort, key: key as TaskTableSortKey }), options: (Object.keys(SORT_LABELS) as TaskTableSortKey[]).map((key) => ({ value: key, label: SORT_LABELS[key] })) },
        { type: "separator", id: "sep" },
        { type: "radio", id: "direction", label: "Order", value: sort.direction, onValueChange: (direction) => setSort({ ...sort, direction: direction as TaskTableSort["direction"] }), options: [{ value: "asc", label: "Ascending" }, { value: "desc", label: "Descending" }] },
      ]}
      trigger={
        trigger === "button" ? (
          <Button variant="outline" size="sm" leadingIcon={<ArrowUpDown />} aria-label={`Sort by ${SORT_LABELS[sort.key].toLowerCase()}`}>
            <span className="hidden @xl:inline">Sort</span>
          </Button>
        ) : (
          <IconButton aria-label={`Sort by ${SORT_LABELS[sort.key].toLowerCase()}`} size="xs" variant="ghost">
            <ArrowDownWideNarrow />
          </IconButton>
        )
      }
    />
  );
}

interface Group {
  key: string;
  name: string;
  icon: ReactNode;
  rows: TaskTableRow[];
}

function groupRows(rows: TaskTableRow[], by: TaskTableGroupBy, context: Context): Group[] {
  if (by === "none") return [{ key: "all", name: "All tasks", icon: <Hash aria-hidden className="size-4 text-ink-muted" />, rows }];
  const map = new Map<string, TaskTableRow[]>();
  for (const row of rows) {
    const key = (by === "label" ? row.label : by === "assignee" ? row.assignee : by === "status" ? row.status : by === "priority" ? row.priority : row.parent) ?? "";
    map.set(key, [...(map.get(key) ?? []), row]);
  }
  // A stable order: labels and people as given, statuses and priorities by rank, the rest by name; the unset last.
  const known = by === "label" ? [...context.labels.keys()] : by === "assignee" ? [...context.people.keys()] : by === "status" ? [...WORKFLOW_STATUSES] : by === "priority" ? [...PRIORITIES] : [];
  const order = [...known.filter((key) => map.has(key)), ...[...map.keys()].filter((key) => key && !known.includes(key)).sort((a, b) => a.localeCompare(b)), ...(map.has("") ? [""] : [])];
  return order.map((key) => {
    const rows = map.get(key)!;
    if (by === "label") return { key: key || "none", name: context.labels.get(key)?.name ?? (key || "No label"), icon: <Hash aria-hidden className="size-4 text-ink-muted" />, rows };
    if (by === "assignee") {
      const person = context.people.get(key);
      return { key: key || "none", name: person?.name ?? (key || "Unassigned"), icon: person ? <Avatar name={person.name} src={person.avatar} size="xs" /> : <User aria-hidden className="size-4 text-ink-muted" />, rows };
    }
    if (by === "status") return { key, name: STATUS_LABELS[key as WorkflowStatus], icon: <StatusIcon status={key as WorkflowStatus} label={null} />, rows };
    if (by === "priority") return { key, name: PRIORITY_LABELS[key as Priority], icon: <PriorityIcon priority={key as Priority} label={null} />, rows };
    return { key: key || "none", name: key || "No parent", icon: <List aria-hidden className="size-4 text-ink-muted" />, rows };
  });
}

function TaskTablePanel({ title, mark, visibility, tasks, defaultGroupBy, context, empty }: { title: string; mark: ReactNode; visibility?: "public" | "private"; tasks: TaskTableRow[]; defaultGroupBy: TaskTableGroupBy; context: Context; empty: ReactNode }) {
  const id = useId();
  const [groupBy, setGroupBy] = useState<TaskTableGroupBy>(defaultGroupBy);
  const [showDone, setShowDone] = useState(true);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const [assignee, setAssignee] = useState("");
  const visible = tasks.filter((t) => (showDone || (t.status !== "done" && t.status !== "canceled")) && (!assignee || t.assignee === assignee));
  const groups = groupRows(visible, groupBy, context);
  const Heading = `h${context.level + 1}` as "h3";
  const person = assignee ? context.people.get(assignee) : undefined;
  const toggle = (key: string) =>
    setCollapsed((set) => {
      const next = new Set(set);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <section aria-labelledby={`${id}-title`} className="overflow-hidden rounded-panel bg-panel ring-1 ring-line-soft">
      <div className="flex h-12 items-center gap-2.5 border-b border-line-soft ps-5 pe-3">
        {mark}
        <Heading id={`${id}-title`} className="truncate text-body font-semibold leading-5 text-ink">
          {title}
        </Heading>
        {visibility === "public" ? <Globe role="img" aria-label="Public" className="size-4 shrink-0 text-ink-muted" /> : visibility === "private" ? <Lock role="img" aria-label="Private" className="size-4 shrink-0 text-ink-muted" /> : null}
        <Badge size="sm" className="tabular-nums">
          {visible.length}
        </Badge>
        <div className="ms-auto flex items-center gap-0.5">
          <TaskTableSortMenu sort={context.sort} setSort={context.setSort} trigger="icon" />
          {context.people.size > 0 && (
            <DropdownMenu
              align="end"
              aria-label={`Filter ${title} by assignee`}
              items={[{ type: "radio", id: "assignee", value: assignee, onValueChange: setAssignee, options: [{ value: "", label: "Everyone" }, ...[...context.people.values()].map((p) => ({ value: p.id, label: p.name, icon: <Avatar name={p.name} src={p.avatar} size="xs" /> }))] }]}
              trigger={
                <IconButton aria-label={person ? `Assignee: ${person.name}` : `Filter ${title} by assignee`} size="xs" variant={person ? "soft" : "ghost"}>
                  {person ? <Avatar name={person.name} src={person.avatar} size="xs" /> : <User />}
                </IconButton>
              }
            />
          )}
          <DropdownMenu
            align="end"
            aria-label={`${title} options`}
            items={[
              { id: "expand", label: "Expand all groups", onSelect: () => setCollapsed(new Set()) },
              { id: "collapse", label: "Collapse all groups", onSelect: () => setCollapsed(new Set(groups.map((g) => g.key))) },
              { type: "separator", id: "sep" },
              { type: "checkbox", id: "done", label: "Show completed", checked: showDone, onCheckedChange: setShowDone },
            ]}
            trigger={
              <IconButton aria-label={`${title} options`} size="xs" variant="ghost">
                <MoreHorizontal />
              </IconButton>
            }
          />
        </div>
      </div>
      <div className="flex min-h-11 items-center gap-2 overflow-x-auto border-b border-line-soft bg-inset px-4 py-1.5 [scrollbar-width:none]">
        <span id={`${id}-group`} className="shrink-0 text-caption font-medium text-ink-muted">
          Group by
        </span>
        <SegmentedControl
          size="sm"
          aria-labelledby={`${id}-group`}
          value={groupBy}
          onValueChange={(v) => setGroupBy(v as TaskTableGroupBy)}
          options={(Object.keys(GROUP_LABELS) as TaskTableGroupBy[]).map((key) => ({ value: key, label: GROUP_LABELS[key] }))}
        />
      </div>
      {groups.length && visible.length ? groups.map((group) => <TaskTableGroup key={group.key} group={group} collapsed={collapsed.has(group.key)} onToggle={() => toggle(group.key)} context={context} />) : <div className="p-4">{empty}</div>}
    </section>
  );
}

function TaskTableGroup({ group, collapsed, onToggle, context }: { group: Group; collapsed: boolean; onToggle: () => void; context: Context }) {
  const id = useId();
  const [page, setPage] = useState(1);
  const [reversed, setReversed] = useState(false);
  const pages = Math.max(1, Math.ceil(group.rows.length / context.pageSize));
  const current = Math.min(page, pages);
  const ordered = reversed ? [...group.rows].reverse() : group.rows;
  const shown = ordered.slice((current - 1) * context.pageSize, current * context.pageSize);
  const Heading = `h${context.level + 2}` as "h4";
  return (
    <div className="border-b border-line-soft last:border-b-0">
      <div className="flex h-11 items-center gap-2.5 ps-5 pe-3">
        <span className="grid size-5 shrink-0 place-items-center">{group.icon}</span>
        <Heading className="truncate text-caption font-medium uppercase leading-4 tracking-[0.02em] text-ink-muted">{group.name}</Heading>
        <Badge size="sm" className="tabular-nums">
          {group.rows.length}
        </Badge>
        <div className="ms-auto flex items-center gap-0.5">
          <Tooltip content={collapsed ? "Show tasks" : "Hide tasks"}>
            <IconButton aria-label={`${group.name} tasks`} aria-expanded={!collapsed} aria-controls={collapsed ? undefined : `${id}-list`} size="xs" variant={collapsed ? "soft" : "ghost"} onClick={onToggle}>
              <EyeOff />
            </IconButton>
          </Tooltip>
          <Tooltip content={reversed ? "Restore order" : "Reverse order"}>
            <IconButton aria-label={`Reverse ${group.name} order`} aria-pressed={reversed} size="xs" variant={reversed ? "soft" : "ghost"} onClick={() => setReversed(!reversed)}>
              <ArrowDownWideNarrow className={reversed ? "rotate-180" : ""} />
            </IconButton>
          </Tooltip>
        </div>
      </div>
      {!collapsed && (
        <div id={`${id}-list`} className="px-3 pb-3">
          <ul className="flex flex-col gap-1.5">
            {shown.map((row) => (
              <li key={row.id}>
                <TaskTableTaskRow row={row} context={context} />
              </li>
            ))}
          </ul>
          {pages > 1 && <Pagination variant="compact" total={group.rows.length} page={current} onPageChange={setPage} pageSize={context.pageSize} pageSizes={[]} showRange aria-label={`${group.name} pages`} className="mt-2 ps-2" />}
        </div>
      )}
    </div>
  );
}

function TaskTableTaskRow({ row, context }: { row: TaskTableRow; context: Context }) {
  const person = row.assignee ? context.people.get(row.assignee) : undefined;
  const label = row.label ? context.labels.get(row.label) : undefined;
  const current = context.active === row.id;
  return (
    <button
      type="button"
      aria-current={current ? "true" : undefined}
      onClick={() => context.open(row)}
      className={`flex h-10 w-full min-w-0 items-center gap-2.5 rounded-control bg-panel ps-3 pe-2.5 text-start ring-1 transition-colors ${current ? "bg-tint ring-line" : "ring-line-soft hover:bg-inset"} ${focusRing}`}
    >
      <StatusIcon status={row.status} size={14} />
      <PriorityIcon priority={row.priority} size={14} />
      <span className="ms-1 min-w-0 truncate text-body font-medium leading-5 text-ink">{row.title}</span>
      {row.subtasks ? (
        <span className="hidden shrink-0 items-center gap-1 text-caption tabular-nums text-ink-muted @xl:flex">
          <List aria-hidden className="size-3" />
          {row.subtasks}
          <span className="sr-only">subtasks</span>
        </span>
      ) : null}
      <span className="ms-auto flex shrink-0 items-center gap-3 ps-3">
        {/* The wrapper hides it on a narrow section: the badge's own display class would beat a hidden on it. */}
        {label && (
          <span className="hidden @xl:inline-flex">
            <Badge size="sm" variant="outline" tone={label.tone}>
              {label.name}
            </Badge>
          </span>
        )}
        <span className="w-12 text-end text-label tabular-nums text-ink-muted">
          <span className="sr-only">Due </span>
          {shortDate(row.due)}
        </span>
        {person && <Avatar name={person.name} src={person.avatar} size="xs" />}
      </span>
    </button>
  );
}

function TaskTableGrid({ rows, projects, context, pageSize, empty }: { rows: TaskTableRow[]; projects: TaskTableProject[]; context: Context; pageSize: number; empty: ReactNode }) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const shown = rows.slice((current - 1) * size, current * size);
  const projectIndex = new Map(projects.map((p, i) => [p.id, i]));
  const projectName = new Map(projects.map((p) => [p.id, p.name]));

  if (!rows.length) return <>{empty}</>;
  const columns: DataTableColumn<TaskTableRow>[] = [
    {
      key: "title",
      header: "Task",
      sortable: true,
      width: "34%",
      cell: (row) => (
        <span className="flex min-w-0 items-center gap-2.5 font-medium text-ink">
          <span className="truncate">{row.title}</span>
          {row.subtasks ? (
            <span className="flex shrink-0 items-center gap-1 text-caption font-normal tabular-nums text-ink-muted">
              <List aria-hidden className="size-3" />
              {row.subtasks}
              <span className="sr-only">subtasks</span>
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "project",
      header: "Project",
      hideBelow: 900,
      cell: (row) => (
        <span className="flex min-w-0 items-center gap-2 text-ink-muted">
          <span aria-hidden className={`size-3 shrink-0 rounded-mini ${MARKS[(projectIndex.get(row.project) ?? 0) % MARKS.length]}`} />
          <span className="truncate">{projectName.get(row.project)}</span>
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (row) => (
        <span className="flex items-center gap-2 text-ink-muted">
          <StatusIcon status={row.status} size={14} label={null} />
          {STATUS_LABELS[row.status]}
        </span>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      sortable: true,
      hideBelow: 700,
      cell: (row) => (
        <span className="flex items-center gap-2 text-ink-muted">
          <PriorityIcon priority={row.priority} size={14} label={null} />
          {PRIORITY_LABELS[row.priority]}
        </span>
      ),
    },
    {
      key: "label",
      header: "Label",
      hideBelow: 1000,
      cell: (row) => {
        const label = row.label ? context.labels.get(row.label) : undefined;
        return label ? (
          <Badge size="sm" variant="outline" tone={label.tone}>
            {label.name}
          </Badge>
        ) : (
          <span className="text-ink-faint">–</span>
        );
      },
    },
    { key: "due", header: "Due", sortable: true, cell: (row) => <span className="tabular-nums text-ink-muted">{shortDate(row.due)}</span> },
    {
      key: "assignee",
      header: "Assignee",
      hideBelow: 800,
      cell: (row) => {
        const person = row.assignee ? context.people.get(row.assignee) : undefined;
        return person ? (
          <span className="flex min-w-0 items-center gap-2 text-ink-muted">
            <Avatar name={person.name} src={person.avatar} size="xs" />
            <span className="truncate">{person.name}</span>
          </span>
        ) : (
          <span className="text-ink-faint">–</span>
        );
      },
    },
  ];
  return (
    <DataTable
      label="Tasks"
      rows={shown}
      columns={columns}
      rowKey={(row) => row.id}
      sort={context.sort}
      manualSort
      onSortChange={(next) => context.setSort(next ? (next as TaskTableSort) : { key: context.sort.key, direction: "asc" })}
      onRowActivate={context.open}
      density="compact"
      className="ring-1 ring-line-soft"
      footer={<Pagination total={rows.length} page={current} onPageChange={setPage} pageSize={size} onPageSizeChange={(n) => (setSize(n), setPage(1))} pageSizes={[10, 20, 50]} showRange itemLabel="tasks" siblings={1} aria-label="Task pages" />}
    />
  );
}
