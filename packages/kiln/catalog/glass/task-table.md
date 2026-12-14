# Task table

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A project tracker section with search (⌘K), filters, sort and Overview, List and Table views of tasks grouped by label, assignee, status, parent or priority, each group paged.

```tsx
import { TaskTable } from "@kiln/ui/glass/blocks";
```

Search words: task list, project tracker, issue tracker, todo table, linear issues, asana list, kanban list view, work items.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import {
  TaskTable,
  type TaskTableLabel,
  type TaskTablePerson,
  type TaskTableProject,
  type TaskTableRow,
  type TaskTableTask,
} from "@kiln/ui/glass/blocks";
import { Share2 } from "lucide-react";
import { useState } from "react";

const TASK_PEOPLE: TaskTablePerson[] = [
  { id: "u-ada", name: "Ada Brennan" },
  { id: "u-femi", name: "Femi Okoro" },
  { id: "u-hana", name: "Hana Iqbal" },
  { id: "u-milo", name: "Milo Lund" },
];

const TASK_LABELS: TaskTableLabel[] = [
  { id: "research", name: "Research", tone: "accent" },
  { id: "design", name: "Design", tone: "pro" },
  { id: "build", name: "Build", tone: "success" },
  { id: "content", name: "Content", tone: "warning" },
];

const VERBS = ["Draft", "Audit", "Map", "Prototype", "Refine", "Test", "Document", "Polish"];

const SUBJECTS = ["onboarding checklist", "pricing page copy", "search results", "billing emails", "empty states", "mobile navigation", "export flow", "team permissions", "usage dashboard", "release notes"];

const STATUS_CYCLE: TaskTableTask["status"][] = ["todo", "in-progress", "in-review", "done", "backlog", "todo", "blocked"];

const PRIORITY_CYCLE: TaskTableTask["priority"][] = ["high", "medium", "urgent", "low", "none", "medium"];

function makeTasks(prefix: string, count: number, offset: number): TaskTableTask[] {
  return Array.from({ length: count }, (_, k) => {
    const i = k + offset;
    return {
      id: `${prefix}-${k + 1}`,
      title: `${VERBS[i % VERBS.length]} ${SUBJECTS[(i * 3) % SUBJECTS.length]}`,
      status: STATUS_CYCLE[i % STATUS_CYCLE.length]!,
      priority: PRIORITY_CYCLE[i % PRIORITY_CYCLE.length]!,
      label: TASK_LABELS[i % TASK_LABELS.length]!.id,
      due: `2026-${String(1 + (i % 3)).padStart(2, "0")}-${String(3 + ((i * 7) % 25)).padStart(2, "0")}`,
      assignee: TASK_PEOPLE[(i * 5) % TASK_PEOPLE.length]!.id,
      subtasks: i % 4 === 0 ? 0 : i % 5,
      parent: i % 3 === 0 ? "Spring launch" : i % 3 === 1 ? "Self-serve billing" : undefined,
    };
  });
}

const TASK_PROJECTS: TaskTableProject[] = [
  { id: "p-web", name: "Website refresh", visibility: "public", tasks: makeTasks("web", 14, 0) },
  { id: "p-app", name: "Mobile app", visibility: "private", tasks: makeTasks("app", 12, 5) },
];

export default function TaskTableDemo() {
  const [projects, setProjects] = useState(TASK_PROJECTS);
  const [opened, setOpened] = useState<TaskTableRow | null>(null);
  const addTask = () =>
    setProjects((list) =>
      list.map((project, i) =>
        i === 0 ? { ...project, tasks: [{ id: `web-new-${project.tasks.length + 1}`, title: "Untitled task", status: "todo", priority: "none", due: "2026-03-28", assignee: "u-ada" }, ...project.tasks] } : project,
      ),
    );
  return (
    <div className="flex flex-col gap-2">
      <TaskTable
        className="h-[680px]"
        headingLevel={3}
        projects={projects}
        people={TASK_PEOPLE}
        labels={TASK_LABELS}
        currentUserId="u-ada"
        activeTaskId={opened?.id ?? null}
        onTaskOpen={setOpened}
        onTaskAdd={addTask}
        searchShortcut
        action={
          <Button variant="outline" size="sm" leadingIcon={<Share2 />}>
            Share
          </Button>
        }
      />
      <p className="px-1 text-label text-ink-muted" aria-live="polite">
        {opened ? `Opened “${opened.title}”` : "Choose a task to open it."}
      </p>
    </div>
  );
}
```

## API

### TaskTable

A project tracker's task table: search, filters, "only mine", completed and sort feed three views. Overview shows a
panel per project grouped by label, assignee, status, parent or priority, with each group paged; List shows every
task grouped by status; Table shows sortable rows and columns with pages.

`TaskTable(props: TaskTableProps)`. Defaults: `title = "Tasks"`, `headingLevel = 2`, `people = []`, `labels = []`, `defaultView = "overview"`, `defaultGroupBy = "label"`, `defaultSort = { key: "due", direction: "asc" }`, `pageSize = 5`, `tablePageSize = 10`, `searchShortcut = false`, `className = ""`.

```ts
export interface TaskTableProps {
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
  className?: string;
}
```

### Types

```ts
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
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/task-table.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/task-table` in the playground.
