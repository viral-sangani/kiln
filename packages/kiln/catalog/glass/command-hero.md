# Command hero

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A landing section with a command palette in the page that searches AI agents and tasks, runs one with Enter and reports the hand-off.

```tsx
import { CommandHero } from "@kilnui/react/glass/blocks";
```

Search words: command menu, cmdk, spotlight search, AI agents, inline command palette, launcher, hero section, landing page.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import {
  CommandHero,
  type CommandHeroGroup,
  type CommandHeroItem,
} from "@kilnui/react/glass/blocks";
import { ChartNoAxesColumn, FileText, Inbox, LifeBuoy, MessagesSquare, Scale } from "lucide-react";

const WC_GROUPS: CommandHeroGroup[] = [
  {
    id: "agents",
    label: "Agents",
    items: [
      { id: "iris", label: "Iris · Support", description: "Hand the support queue to Iris", icon: <LifeBuoy />, agent: "Iris" },
      { id: "otto", label: "Otto · Finance analyst", description: "Ask for this month's spending report", icon: <ChartNoAxesColumn />, agent: "Otto" },
      { id: "juno", label: "Juno · Legal reviewer", description: "Check a contract against our standard terms", icon: <Scale />, agent: "Juno" },
    ],
  },
  {
    id: "actions",
    label: "Actions",
    items: [
      { id: "triage", label: "Triage new support tickets", description: "14 tickets waiting in the queue", icon: <Inbox />, agent: "Iris" },
      { id: "notes", label: "Draft this week's release notes", description: "From the 23 merged pull requests", icon: <FileText />, agent: "Otto" },
      { id: "feedback", label: "Summarise customer feedback", description: "Across 52 recent conversations", icon: <MessagesSquare />, agent: "Iris" },
    ],
  },
];

/** Stands in for your agent API: the hand-off takes a moment. */
const wcHandOff = (_item: CommandHeroItem) => new Promise((resolve) => setTimeout(resolve, 1200));

export default function CommandHeroDemo() {
  return (
    <CommandHero
      headingLevel={3}
      groups={WC_GROUPS}
      onRun={wcHandOff}
      onlineCount={3}
      description="Summon any agent or run a task from anywhere. One keystroke opens your whole workforce."
    />
  );
}
```

## API

### CommandHero

A section with a command palette in the page, not a dialog: search agents and tasks, move with ↑ and ↓, run with
Enter or a click, and watch the status bar say who has the work. ⌘K (or Ctrl+K) focuses the search from anywhere,
as does the button under the heading.

`CommandHero(props: CommandHeroProps)`. Defaults: `placeholder = "Ask an agent or run a task…"`, `shortcut = "k"`, `openLabel = "Open command menu"`, `title = "Command your workforce"`, `headingLevel = 2`, `className = ""`.

```ts
export interface CommandHeroProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The rows, under their headings. */
  groups: CommandHeroGroup[];
  /** Runs a row picked with Enter or a click. Return a promise to show “Sending” until it settles. */
  onRun?: (item: CommandHeroItem) => void | Promise<unknown>;
  /** Agents ready to take work, shown in the status bar, e.g. 3. */
  onlineCount?: number;
  /** The search field's hint, which also names it (default "Ask an agent or run a task…"). */
  placeholder?: string;
  /** The letter that focuses the search with ⌘ or Ctrl from anywhere on the page (default "k"). False turns it off. */
  shortcut?: string | false;
  /** The button under the text that focuses the search (default "Open command menu"). */
  openLabel?: string;
  /** The heading under the palette (default "Command your workforce"). */
  title?: ReactNode;
  /** A line or two under the heading. */
  description?: ReactNode;
  /** Another action beside the open button, e.g. a link to the docs. */
  action?: ReactNode;
  /** Level of the heading (default 2). */
  headingLevel?: HeadingLevel;
  /** Replaces the words the hero writes itself, e.g. `{ ready: "Bereit" }`. */
  labels?: Partial<CommandHeroLabels>;
  className?: string;
}
```

### Types

```ts
/** A task or an agent the palette can hand work to. */
export interface CommandHeroItem {
  /** Unique across all groups, e.g. "triage". */
  id: string;
  /** e.g. "Triage new support tickets". The search matches it. */
  label: string;
  /** A muted line under the label, e.g. "12 tickets waiting in the queue". The search matches it too. */
  description?: string;
  /** A 16 px glyph, e.g. `<Inbox />`. */
  icon?: ReactNode;
  /** The agent that picks the task up, named while it runs, e.g. "Sarah". */
  agent: string;
}

/** A heading and its rows, e.g. Agents or Actions. */
export interface CommandHeroGroup {
  id: string;
  label: string;
  items: CommandHeroItem[];
}

/** Every word the hero writes itself, for translation. */
export interface CommandHeroLabels {
  /** The shortcut's modifier on keyboards other than Apple's: "Ctrl". */
  ctrl: string;
  /** Names the button that empties the search: "Clear search". */
  clearSearch: string;
  /** The key on that button: "Esc". */
  escape: string;
  /** Names the list: "Agents and actions". */
  list: string;
  /** Beside the active row: "Run". */
  run: string;
  /** When nothing matches the search: "No agents or actions match “{query}”". */
  noMatch: string;
  /** The status bar at rest: "Workforce ready". */
  ready: string;
  /** While a run is on its way: "Sending to {agent}: {task}". */
  sending: string;
  /** Once it is handed over: "Handed to {agent}: {task}". */
  handed: string;
  /** When it fails: "Couldn't reach {agent}: {task}". */
  failed: string;
  /** The online count: "3 agents online". */
  online: (count: number) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/command-hero. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/command-hero.tsx`.
