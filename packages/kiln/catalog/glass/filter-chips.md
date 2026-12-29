# Filter chips

Liquid Glass theme · Choice · primitive · ported from UI Stacks (MIT)

Pill toggles with counts that narrow a list, several at a time or just one, with extras folded behind “+N more”.

```tsx
import { FilterChips } from "@kilnui/react/glass";
```

Search words: filters, chips, tags, toggle group, facets, pill filters, chip group, show more chips.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { FilterChips, type FilterChipOption } from "@kilnui/react/glass";
import { useState } from "react";

/* Filter chips: stage chips (several at once, the last two folded behind "+2 more") and owner chips (one at a time)
   narrowing a deal pipeline. */
type Owner = "me" | "team" | "none";

const STAGES: { value: string; label: string; deals: Record<Owner, number> }[] = [
  { value: "lead", label: "Lead", deals: { me: 12, team: 23, none: 13 } },
  { value: "qualified", label: "Qualified", deals: { me: 9, team: 17, none: 5 } },
  { value: "proposal", label: "Proposal", deals: { me: 5, team: 8, none: 1 } },
  { value: "negotiation", label: "Negotiation", deals: { me: 3, team: 4, none: 0 } },
  { value: "won", label: "Won", deals: { me: 4, team: 5, none: 0 } },
];

const OWNERS: FilterChipOption[] = [
  { value: "me", label: "Me" },
  { value: "team", label: "Teammates" },
  { value: "none", label: "Unassigned" },
];

export default function FilterChipsDemo() {
  const [stages, setStages] = useState<string[]>(["qualified", "proposal"]);
  const [owner, setOwner] = useState<string[]>([]);
  const dealsFor = (deals: Record<Owner, number>) => (owner.length > 0 ? deals[owner[0] as Owner] : deals.me + deals.team + deals.none);
  const options: FilterChipOption[] = STAGES.map((s) => ({ value: s.value, label: s.label, count: dealsFor(s.deals) }));
  const shown = options.filter((o) => stages.length === 0 || stages.includes(o.value)).reduce((sum, o) => sum + (o.count ?? 0), 0);
  return (
    <div className="flex w-full flex-col gap-3">
      <FilterChips aria-label="Filter deals by stage" options={options} value={stages} onValueChange={setStages} maxVisible={3} />
      <FilterChips
        aria-label="Filter deals by owner"
        multiple={false}
        all="Any owner"
        clearLabel={false}
        size="sm"
        options={OWNERS}
        value={owner}
        onValueChange={setOwner}
      />
      <p aria-live="polite" className="text-label text-ink-muted">
        Showing <span className="font-medium tabular-nums text-ink">{shown}</span> {shown === 1 ? "deal" : "deals"}
      </p>
    </div>
  );
}
```

## API

### FilterChips

`FilterChips(props: FilterChipsProps)`. Defaults: `multiple = true`, `all = true`, `clearLabel = "Clear"`, `size = "md"`, `locale = "en-US"`, `` moreLabel = (hidden) => `+${hidden} more` ``, `lessLabel = "Show less"`, `disabled = false`, `"aria-label" = "Filters"`, `className = ""`.

```ts
export interface FilterChipsProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  options: FilterChipOption[];
  /** The selected values. Empty means everything (the All chip is on). */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Several chips at once (toggle buttons) or one at a time (a radio group). */
  multiple?: boolean;
  /** The chip that clears the selection. Pass a string to rename it, or false to hide it. */
  all?: boolean | string;
  /** The count on the All chip. Defaults to the sum of the option counts. */
  allCount?: number;
  /** The text link that clears the selection; it shows while something is selected. False hides it. */
  clearLabel?: string | false;
  /** Chip height: 32, 36 or 40 px (sm, md, lg), matching Button. */
  size?: FilterChipsSize;
  /** BCP 47 locale for the counts, e.g. "id-ID" for 1.250. Default "en-US". */
  locale?: string;
  /** Chips shown before the rest fold behind a "+N more" chip, e.g. 6. Chips picked before it folds stay in view. */
  maxVisible?: number;
  /** The fold chip's text while folded, e.g. (n) => `${n} more tags`. Default "+N more". */
  moreLabel?: (hidden: number) => string;
  /** The fold chip's text while open, e.g. "Fewer". Default "Show less". */
  lessLabel?: string;
  disabled?: boolean;
  /** Names the group for screen readers, e.g. "Filter by stage". */
  "aria-label"?: string;
  /** The other words it writes itself, to translate them, e.g. `{ all: "Alle", clearName: "Filter: {clear}" }`. */
  labels?: Partial<FilterChipsLabels>;
  className?: string;
}
```

### Types

```ts
export interface FilterChipOption {
  value: string;
  label: string;
  /** Rows with this value, shown after the label. */
  count?: number;
  /** A 16 px glyph before the label. */
  icon?: ReactNode;
  disabled?: boolean;
}

export type FilterChipsSize = "sm" | "md" | "lg";

/** The words Filter chips writes itself, besides `clearLabel`, `moreLabel` and `lessLabel`. */
export interface FilterChipsLabels {
  /** The chip that clears the selection, unless `all` names it: "All". */
  all: string;
  /** The clear link's name; `{clear}` is `clearLabel`, the part that shows: "{clear} filters". */
  clearName: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/filter-chips. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/filter-chips.tsx`.
