# Changelog entry

Liquid Glass theme · Marketing · component · based on UI Stacks (MIT)

One release with its version, date, tagged changes and longer notes behind Read more.

```tsx
import { ChangelogEntry, changelogEntryLabels } from "@kiln/ui/glass";
```

Search words: changelog, release notes, what's new, version history, updates.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { ChangelogEntry } from "@kiln/ui/glass";

export default function ChangelogEntryExample() {
  return (
    <ChangelogEntry
      version="Shop update"
      date="March 6, 2027"
      dateTime="2027-03-06"
      title="Order by Friday, collect on Saturday"
      description="You can now set a weekly order once, and we bake it for you every Saturday until you stop it."
      changes={[
        { kind: "new", text: "Weekly orders: pick your loaves once, pause any week from your account." },
        { kind: "improved", text: "Every product lists its flour, seeds and allergens, copied from our recipe cards." },
        { kind: "fixed", text: "Collection times no longer offer slots after the shop has closed." },
      ]}
      details={
        <>
          <p>Weekly orders close at 6 pm on Friday, the same time as one-off orders, because that is when we start the dough.</p>
          <p>If you are away, pause the week before Friday evening and nothing is baked or charged.</p>
        </>
      }
      author={{ name: "Elsie Marr", role: "Bakes, and keeps the website" }}
    />
  );
}
```

## API

### ChangelogEntry

One release in a product changelog: version and date, title, a short paragraph, the list of changes with a small
outline tag each, optional longer notes behind Read more, and an optional author.

`ChangelogEntry(props: ChangelogEntryProps)`. Defaults: `changes = []`, `defaultOpen = false`, `headingLevel = 3`, `className = ""`.

```ts
export interface ChangelogEntryProps extends Omit<ComponentProps<"article">, "title"> {
  /** The release, e.g. "v1.16" or "Spring menu". */
  version: string;
  /** Shown as written, e.g. "Nov 12". Pass `dateTime` for the machine-readable date. */
  date: string;
  /** The machine-readable date, e.g. "2026-11-12". */
  dateTime?: string;
  /** What the release is about, in a few words. */
  title: ReactNode;
  /** The short paragraph under the title. */
  description?: ReactNode;
  /** The list of changes, each with a New, Improved or Fixed tag. */
  changes?: ChangeItem[];
  /** Longer notes behind a "Read more" toggle that opens with a smooth height animation. */
  details?: ReactNode;
  /** Controlled open state of the details. */
  open?: boolean;
  /** Details open at first, when the entry controls itself. */
  defaultOpen?: boolean;
  /** Called when Read more or Show less is pressed. */
  onOpenChange?: (open: boolean) => void;
  /** Who wrote the notes, shown at the foot. */
  author?: ChangelogAuthor;
  /** Heading level of the title, to fit the page outline. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Replace any built-in word: the tags and Read more / Show less. */
  labels?: Partial<ChangelogEntryLabels>;
}
```

### Also exported

```ts
/** Every word the entry writes itself. */
const changelogEntryLabels = {
  new: "New",
  improved: "Improved",
  fixed: "Fixed",
  readMore: "Read more",
  readLess: "Show less",
}
```

### Types

```ts
export type ChangeKind = "new" | "improved" | "fixed";

export interface ChangeItem {
  /** Which tag it gets: New, Improved or Fixed. */
  kind: ChangeKind;
  /** One line about the change. */
  text: ReactNode;
}

export interface ChangelogAuthor {
  /** Who wrote the notes. */
  name: string;
  /** What they do, e.g. "Head baker". */
  role?: string;
  /** A photo; without it the circle shows the first letter of the name. */
  avatar?: string;
}

export type ChangelogEntryLabels = typeof changelogEntryLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/marketing/changelog-entry. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/marketing/changelog-entry.tsx`.
