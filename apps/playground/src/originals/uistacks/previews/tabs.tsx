/* The same scene as Kiln's tabs demo, built from the UI Stacks original. */
import { Tabs, type TabItem } from "../components/navigation/tabs";
import { Circle, CircleCheck, FileText } from "lucide-react";

/* Tabs: the sections of a project page, each with its own panel. */
const TASKS = [
  { title: "Audit the billing pages", done: true },
  { title: "Draft the new navigation", done: true },
  { title: "Rewrite the empty states", done: false },
  { title: "Write the migration guide", done: false },
  { title: "Plan the beta rollout", done: false },
];

const FILES = [
  { name: "Portal audit.pdf", meta: "2.4 MB · Ana Souza" },
  { name: "Navigation sketches.png", meta: "860 KB · Marcus Lee" },
  { name: "Beta rollout plan.docx", meta: "48 KB · Priya Raman" },
];

const ACTIVITY = [
  { who: "Marcus Lee", what: "moved “Draft the new navigation” to done", when: "2h ago" },
  { who: "Ana Souza", what: "uploaded Portal audit.pdf", when: "Yesterday" },
  { who: "Priya Raman", what: "set the due date to March 27", when: "Monday" },
];

const PROJECT_TABS: TabItem[] = [
  {
    value: "overview",
    label: "Overview",
    content: (
      <div className="flex flex-col gap-2">
        <p className="text-[14px] text-fg">Larkspur is the spring refresh of the customer portal: clearer billing, faster search and a calmer home page.</p>
        <p className="text-[13px] text-fg-muted">Lead: Priya Raman · Due March 27</p>
      </div>
    ),
  },
  {
    value: "tasks",
    label: "Tasks",
    count: TASKS.length,
    content: (
      <ul className="flex flex-col gap-2">
        {TASKS.map((t) => (
          <li key={t.title} className={`flex items-center gap-2 text-[14px] ${t.done ? "text-fg-muted line-through" : "text-fg"}`}>
            {t.done ? <CircleCheck size={16} strokeWidth={1.5} className="shrink-0 text-success-text" /> : <Circle size={16} strokeWidth={1.5} className="shrink-0 text-fg-subtle" />}
            <span>
              {t.title}
              {t.done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    value: "files",
    label: "Files",
    count: FILES.length,
    content: (
      <ul className="flex flex-col gap-2.5">
        {FILES.map((f) => (
          <li key={f.name} className="flex items-center gap-2.5">
            <FileText size={16} strokeWidth={1.5} className="shrink-0 text-fg-muted" />
            <span className="min-w-0 flex-1 truncate text-[14px] text-fg">{f.name}</span>
            <span className="shrink-0 text-[13px] text-fg-muted">{f.meta}</span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    value: "activity",
    label: "Activity",
    content: (
      <ul className="flex flex-col gap-2">
        {ACTIVITY.map((a) => (
          <li key={a.what} className="text-[14px] text-fg-muted">
            <span className="font-medium text-fg">{a.who}</span> {a.what} <span className="text-[13px] text-fg-subtle">· {a.when}</span>
          </li>
        ))}
      </ul>
    ),
  },
];

export default function TabsDemo() {
  return <Tabs items={PROJECT_TABS} defaultValue="overview" label="Project sections" className="w-full max-w-md" />;
}
