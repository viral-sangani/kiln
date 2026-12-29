# Multi-select

Liquid Glass theme · Choice · primitive · ported from Arc (MIT)

A field for picking several options, shown as removable chips, with search, select all, clear and a maximum.

```tsx
import { MultiSelect } from "@kilnui/react/glass";
```

Search words: multi select, multiselect, tags select, chips select, checkbox list, multiple choice dropdown, token picker, assignee picker, people picker, user picker, pick multiple people.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { MultiSelect, type MultiSelectGroup } from "@kilnui/react/glass";

/* Multi-select: which teams can comment on a document, capped at four. */
const SHARE_TEAMS: MultiSelectGroup[] = [
  {
    label: "Product",
    options: [
      { value: "design", label: "Design", description: "12 people" },
      { value: "research", label: "Research", description: "5 people", keywords: ["ux"] },
      { value: "pm", label: "Product management", description: "8 people", keywords: ["pm"] },
    ],
  },
  {
    label: "Engineering",
    options: [
      { value: "platform", label: "Platform", description: "21 people", keywords: ["infra"] },
      { value: "mobile", label: "Mobile", description: "9 people", keywords: ["ios", "android"] },
      { value: "security", label: "Security", description: "Ask an admin to add them", disabled: true },
    ],
  },
  {
    label: "Business",
    options: [
      { value: "sales", label: "Sales", description: "14 people" },
      { value: "support", label: "Support", description: "17 people" },
    ],
  },
];

export default function MultiSelectDemo() {
  const [teams, setTeams] = useState(["design", "research", "platform"]);
  return (
    <div className="w-full max-w-sm">
      <MultiSelect label="Share with" name="teams" options={SHARE_TEAMS} value={teams} onValueChange={setTeams} max={4} placeholder="Choose teams" hint="Everyone on these teams can comment." />
    </div>
  );
}
```

## API

### MultiSelect

A field for picking several options from a list. Picks show as chips with a remove button each, and "+N" for
the rest. The panel has a search field, select all and clear, and an optional maximum. ↑ ↓ move through the list
from the search field, Enter toggles, Escape closes. For one pick, use Select. Other button props go to the field's
button; className goes to the wrapper.

`MultiSelect(props: MultiSelectProps)`. Defaults: `defaultValue = []`, `defaultOpen = false`, `size = "md"`, `maxChips = 2`, `searchable = true`, `bulkActions = true`, `required = false`, `listMaxHeight = 280`, `disabled = false`, `className = ""`.

```ts
export interface MultiSelectProps extends NativeButton {
  /** Options, or groups of options under a heading. */
  options: (MultiSelectOption | MultiSelectGroup)[];
  /** Controlled picks, in the order they were made, e.g. ["design", "research"]. */
  value?: string[];
  /** Starting picks when uncontrolled. */
  defaultValue?: string[];
  /** Called with every change, e.g. setTeams. */
  onValueChange?: (value: string[]) => void;
  /** Controlled open state of the panel. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the panel opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Text above the field that names it, e.g. "Teams". Without one, pass aria-label. */
  label?: ReactNode;
  /** Helper text under the field, e.g. "Everyone in these teams gets access". An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field, e.g. "Pick at least one team". Setting it turns the field red. */
  error?: ReactNode;
  /** Shown while nothing is picked, e.g. "Choose teams". Default `labels.placeholder`. */
  placeholder?: string;
  /** Height and text size, matching Input. */
  size?: MultiSelectSize;
  /** The most that can be picked, e.g. 3. The other options turn off once it is reached. */
  max?: number;
  /** How many chips show before "+N" stands for the rest. */
  maxChips?: number;
  /** A search field at the top of the panel. */
  searchable?: boolean;
  /** The search field's placeholder, which also names it. Default `labels.search`. */
  searchPlaceholder?: string;
  /** Shown when the search matches nothing; gets the typed text. Default `labels.noMatches`. */
  emptyText?: (query: string) => ReactNode;
  /** "Select all" and "Clear" at the bottom of the panel. */
  bulkActions?: boolean;
  /** Posts every pick under this name, e.g. "teams". A disabled field posts nothing. */
  name?: string;
  /** Stops the form from being sent until something is picked. */
  required?: boolean;
  /** Words to replace, e.g. `{ selectAll: "Alle auswählen" }`. */
  labels?: Partial<MultiSelectLabels>;
  /** The list's height in px before it scrolls. */
  listMaxHeight?: number;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Also exported

```ts
/** Every word Multi-select writes itself. `{count}`, `{max}`, `{label}`, `{labels}` and `{query}` are filled in. */
const multiSelectLabels = {
  placeholder: "Choose…",
  search: "Search…",
  noMatches: "No matches for “{query}”",
  summary: "{count} selected: {labels}",
  remove: "Remove {label}",
  clearAll: "Clear all",
  selectAll: "Select all",
  clear: "Clear",
  countOfMax: "{count} of {max}",
  count: "{count} selected",
  limit: "Limit reached: you can pick up to {max}.",
  oneResult: "{count} result",
  results: "{count} results",
}
```

### Types

```ts
export type MultiSelectSize = "sm" | "md" | "lg" | "xl";

export interface MultiSelectOption {
  /** What the field holds and posts, e.g. "design". */
  value: string;
  /** What people read, e.g. "Design". The search matches it. */
  label: string;
  /** A muted second line in the list, e.g. "4 people". */
  description?: string;
  /** A 16 px icon before the label in the list. */
  icon?: ReactNode;
  /** Extra words the search matches, e.g. ["ux", "ui"]. */
  keywords?: string[];
  /** Shown dimmed and can't be picked. */
  disabled?: boolean;
}

export interface MultiSelectGroup {
  /** A heading that also names the group, e.g. "Engineering". */
  label: string;
  /** The group's options. */
  options: MultiSelectOption[];
}

export type MultiSelectLabels = typeof multiSelectLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/multi-select. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/multi-select.tsx`.
