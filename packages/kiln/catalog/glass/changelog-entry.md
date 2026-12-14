# Changelog entry

Liquid Glass theme · Marketing · component · ported from UI Stacks (MIT)

One release with its version, date, tagged changes and longer notes behind Read more.

```tsx
import { ChangelogEntry } from "@kiln/ui/glass";
```

Search words: changelog, release notes, what's new, version history, updates.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ChangelogEntry } from "@kiln/ui/glass";

export default function ChangelogEntryExample() {
  return (
    <ChangelogEntry
      version="v2.4"
      date="Dec 8, 2026"
      dateTime="2026-12-08"
      title="Charts follow your theme"
      description="Every chart now reads Kiln's data colours, so a custom theme reaches your dashboards with no extra code."
      changes={[
        { kind: "new", text: "Grouped bar chart with a tooltip per group and arrow-key navigation." },
        { kind: "improved", text: "Donut slices stay distinct at six segments in Dark." },
        { kind: "fixed", text: "Compare bars no longer shift when a period still has days to come." },
      ]}
      details={
        <>
          <p>Charts used to take a colour list as a prop. They now read the viz-1 to viz-5 tokens, so overriding those on any element rethemes every chart inside it.</p>
          <p>Passing your own colours still works and wins over the tokens. Nothing to change when you upgrade.</p>
        </>
      }
      author={{ name: "Noor Halvorsen", role: "Design engineer" }}
    />
  );
}
```

## API

### ChangelogEntry

One release in a product changelog: version and date, title, a short paragraph, the list of changes with a small
outline tag each, optional longer notes behind Read more, and an optional author.

`ChangelogEntry(props: ChangelogEntryProps)`. Defaults: `changes = []`, `defaultOpen = false`, `readMoreLabel = "Read more"`, `readLessLabel = "Show less"`, `headingLevel = 3`, `className = ""`.

```ts
export interface ChangelogEntryProps {
  /** e.g. "v1.16". */
  version: string;
  /** Shown as written, e.g. "Nov 12". Pass `dateTime` for the machine-readable date. */
  date: string;
  dateTime?: string;
  title: ReactNode;
  /** The short paragraph under the title. */
  description?: ReactNode;
  /** The list of changes, each with a New, Improved or Fixed tag. */
  changes?: ChangeItem[];
  /** Longer notes behind a "Read more" toggle that opens with a smooth height animation. */
  details?: ReactNode;
  /** Controlled open state of the details. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  readMoreLabel?: string;
  readLessLabel?: string;
  author?: ChangelogAuthor;
  /** Heading level of the title, to fit the page outline. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Tag text per kind. */
  kindLabels?: Partial<Record<ChangeKind, string>>;
  className?: string;
}
```

### Types

```ts
export type ChangeKind = "new" | "improved" | "fixed";

export interface ChangeItem {
  kind: ChangeKind;
  text: ReactNode;
}

export interface ChangelogAuthor {
  name: string;
  /** e.g. "Design engineer". */
  role?: string;
  /** A photo; without it the circle shows the first letter of the name. */
  avatar?: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/changelog-entry.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/marketing/changelog-entry` in the playground.
