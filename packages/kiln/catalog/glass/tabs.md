# Tabs

Liquid Glass theme · Navigation · primitive · ported from UI Stacks (MIT)

Switches between sibling views in one spot, with a sliding indicator and optional counts.

```tsx
import { Tabs } from "@kilnui/react/glass";
```

Search words: tabs, tab bar, segmented navigation, views, tab list.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { Tabs, type TabItem } from "@kilnui/react/glass";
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
        <p className="text-body text-ink">Larkspur is the spring refresh of the customer portal: clearer billing, faster search and a calmer home page.</p>
        <p className="text-label text-ink-muted">Lead: Priya Raman · Due March 27</p>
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
          <li key={t.title} className={`flex items-center gap-2 text-body ${t.done ? "text-ink-muted line-through" : "text-ink"}`}>
            {t.done ? <CircleCheck size={16} strokeWidth={1.5} className="shrink-0 text-positive-ink" /> : <Circle size={16} strokeWidth={1.5} className="shrink-0 text-ink-faint" />}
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
            <FileText size={16} strokeWidth={1.5} className="shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1 truncate text-body text-ink">{f.name}</span>
            <span className="shrink-0 text-label text-ink-muted">{f.meta}</span>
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
          <li key={a.what} className="text-body text-ink-muted">
            <span className="font-medium text-ink">{a.who}</span> {a.what} <span className="text-label text-ink-faint">· {a.when}</span>
          </li>
        ))}
      </ul>
    ),
  },
];

export default function TabsDemo() {
  return <Tabs items={PROJECT_TABS} size="sm" defaultValue="overview" label="Project sections" className="w-full max-w-md" />;
}
```

## API

### Tabs

`Tabs(props: TabsProps)`. Defaults: `size = "md"`, `layout = "hug"`, `className = ""`.

```ts
/** Other props, such as `style`, `id`, `data-*` and handlers, go on the root. */
export interface TabsProps extends NativeDiv {
  /** The tabs, in order. */
  items: TabItem[];
  /** The selected tab's value, when you control it. */
  value?: string;
  /** The tab selected at first when uncontrolled. Defaults to the first enabled tab. */
  defaultValue?: string;
  /** Called with a tab's value when it is selected. */
  onValueChange?: (value: string) => void;
  /** Underline for page sections, pill for compact view switches, vertical for settings. Defaults to pill with GlassSurfaces and underline otherwise. */
  variant?: TabsVariant;
  /** Tab height: sm 32 px, md 36 px. */
  size?: "sm" | "md";
  /** Hug keeps every tab at its natural width; stretch shares the width equally. */
  layout?: "hug" | "stretch";
  /** Accessible name for the tab list, e.g. "Record sections". */
  label?: string;
}
```

### Types

```ts
export type TabsVariant = "underline" | "pill" | "vertical";

export interface TabItem {
  /** Unique key, used in `value`, e.g. "scans". Any text: ids are built from the position. */
  value: string;
  /** The tab's text, e.g. "Scans". */
  label: string;
  /** A glyph before the label (16 px reads best). */
  icon?: ReactNode;
  /** A small count after the label, e.g. 12. */
  count?: number | string;
  /** Greys the tab out and skips it with the arrow keys. */
  disabled?: boolean;
  /** The panel for this tab. Leave it out when the view lives somewhere else. */
  content?: ReactNode;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/navigation/tabs. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/navigation/tabs.tsx`.
