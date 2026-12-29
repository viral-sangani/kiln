# Comparison table

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A table that compares your product with alternatives feature by feature, with a sticky header, grouped rows and a switch to show only the differences.

```tsx
import { ComparisonTable } from "@kilnui/react/glass/blocks";
```

Search words: feature comparison, us vs them, competitor table, versus page, feature matrix, checkmark table, alternatives.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { Button } from "@kilnui/react/glass";
import {
  ComparisonTable,
  type ComparisonTableColumn,
  type ComparisonTableSection,
} from "@kilnui/react/glass/blocks";

const CT_COLUMNS: ComparisonTableColumn[] = [
  { id: "folio", name: "Folio", caption: "Free for five people", highlight: true },
  { id: "wiki", name: "Wiki tools", caption: "Per seat" },
  { id: "docs", name: "Shared docs", caption: "Bundled with mail" },
];

const CT_SECTIONS: ComparisonTableSection[] = [
  {
    id: "writing",
    title: "Writing",
    rows: [
      { id: "editor", feature: "Live editing together", values: { folio: true, wiki: "partial", docs: true } },
      { id: "comments", feature: "Inline comments", hint: "Comments stay with the paragraph they are on", values: { folio: true, wiki: true, docs: true } },
      { id: "templates", feature: "Page templates", values: { folio: "40+", wiki: "12", docs: { value: "partial", note: "Only for new files" } } },
      { id: "markdown", feature: "Markdown shortcuts", values: { folio: true, wiki: true, docs: false } },
    ],
  },
  {
    id: "publishing",
    title: "Publishing",
    rows: [
      { id: "domain", feature: "Custom domain", values: { folio: true, wiki: { value: true, note: "Business plan" }, docs: false } },
      { id: "search", feature: "Full-text search for readers", values: { folio: true, wiki: true, docs: false } },
      { id: "versions", feature: "Versioned docs", hint: "Keep 2.x and 3.x side by side", values: { folio: true, wiki: false, docs: false } },
    ],
  },
  {
    id: "teams",
    title: "Teams",
    rows: [
      { id: "sso", feature: "Single sign-on", values: { folio: true, wiki: true, docs: true } },
      { id: "groups", feature: "Permission groups", values: { folio: true, wiki: true, docs: "partial" } },
      { id: "audit", feature: "Audit log", values: { folio: "1 year", wiki: "90 days", docs: false } },
    ],
  },
];

export default function ComparisonTableExample() {
  return (
    <ComparisonTable
      className="kiln-glass-panel rounded-panel"
      columns={CT_COLUMNS}
      sections={CT_SECTIONS}
      description="How Folio stacks up for teams that write and publish documentation."
      columnAction={
        <Button size="sm" variant="primary">
          Start free
        </Button>
      }
    />
  );
}
```

## API

### ComparisonTable

A feature comparison of your product against others for a pricing or "why us" page: titled groups of rows with
checks, partial marks, dashes and plain values, your column on a soft band, a header that sticks while you scroll,
and an "Only differences" switch that folds away the rows where everyone agrees. On a phone it shows your column
beside one competitor, with a picker for which.

`ComparisonTable(props: ComparisonTableProps)`. Defaults: `title = "How we compare"`, `headingLevel = 2`, `defaultDifferencesOnly = false`, `stickyTop = 0`, `stackBelow = 640`, `className = ""`.

```ts
export interface ComparisonTableProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The products, in order. Mark yours with `highlight`. */
  columns: ComparisonTableColumn[];
  /** The features, in titled groups. */
  sections: ComparisonTableSection[];
  /** The heading (default "How we compare"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "Everything a growing team needs, without the enterprise price." */
  description?: ReactNode;
  /** One action beside the "Only differences" switch, e.g. a "Download as PDF" button. */
  action?: ReactNode;
  /** Level of the heading (default 2). */
  headingLevel?: HeadingLevel;
  /** Hides rows where every shown column holds the same value, when you control it. */
  differencesOnly?: boolean;
  /** Starts with only the differences shown, when uncontrolled (default false). */
  defaultDifferencesOnly?: boolean;
  /** Called when the switch is flipped. */
  onDifferencesOnlyChange?: (differencesOnly: boolean) => void;
  /** In the phone layout, the competitor shown beside yours, by column id, when you control it, e.g. "suite". */
  compareWith?: string;
  /** The competitor shown at first when uncontrolled (default the first one). */
  defaultCompareWith?: string;
  /** Called with the column id a person picks. */
  onCompareWithChange?: (id: string) => void;
  /** Under your column, e.g. `<Button variant="primary" size="sm">Start free trial</Button>`. */
  columnAction?: ReactNode;
  /** Space above the sticky header, e.g. 64 under a fixed site header (default 0). */
  stickyTop?: number;
  /** Caps the table's height and scrolls it inside the block, the header sticking to its top, e.g. 560. */
  maxHeight?: number | string;
  /** Below this width (px) the table shows your column and one competitor, with a picker (default 640). */
  stackBelow?: number;
  /** Replaces the words the table writes itself, e.g. `{ included: "Enthalten" }`. */
  labels?: Partial<ComparisonTableLabels>;
  className?: string;
}
```

### Types

```ts
/** true is included, false is not, "partial" is limited, and text prints as written (a limit, a price). Add a note
 *  under it with `{ value: "partial", note: "Desktop app only" }`. */
export type ComparisonTableValue = ContentCell;

/** One product in the comparison. */
export interface ComparisonTableColumn {
  /** Stable id the rows' `values` use, e.g. "relay". */
  id: string;
  /** e.g. "Relay". */
  name: string;
  /** A short line under the name, e.g. "Free for five people". */
  caption?: string;
  /** Your product: it gets the band and stays on screen in the phone layout. Default the first column. */
  highlight?: boolean;
}

/** One feature, with a value per column. */
export interface ComparisonTableRow {
  /** Stable id, e.g. "sso". */
  id: string;
  /** e.g. "SAML single sign-on". */
  feature: string;
  /** A quieter line under the feature, e.g. "Comments stay with the paragraph they are on". */
  hint?: string;
  /** A value per column id: `{ relay: true, suite: "partial", sheets: false }`. A missing value reads "Not included". */
  values: Record<string, ComparisonTableValue>;
}

/** A titled group of rows, e.g. "Security". */
export interface ComparisonTableSection {
  id: string;
  title: string;
  rows: ComparisonTableRow[];
}

/** Every word the table writes itself, for translation. */
export interface ComparisonTableLabels {
  /** A check, read and in the key: "Included". */
  included: string;
  /** A half mark, read and in the key: "Partial". */
  partial: string;
  /** A dash, read and in the key: "Not included". */
  notIncluded: string;
  /** The switch: "Only differences". */
  onlyDifferences: string;
  /** Names the phone layout's picker: "Compare {name} with". */
  compareWith: string;
  /** Names the scrolling table: "{title}, scrollable". */
  scrollable: string;
  /** Names it there when `title` is not a string: "Comparison". */
  comparison: string;
  /** The hidden first column's name: "Feature". */
  feature: string;
  /** Announced when the switch turns on: "Showing only the rows that differ". */
  showingDifferences: string;
  /** Announced when it turns off: "Showing every row". */
  showingAll: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/comparison-table. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/comparison-table.tsx`.
