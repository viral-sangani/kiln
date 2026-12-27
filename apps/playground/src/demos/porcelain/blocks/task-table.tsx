"use client";

import { Button } from "@kilnui/react/porcelain";
import {
  TaskTable,
  type TaskTableLabel,
  type TaskTablePerson,
  type TaskTableProject,
  type TaskTableRow,
  type TaskTableTask,
} from "@kilnui/react/porcelain/blocks";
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
