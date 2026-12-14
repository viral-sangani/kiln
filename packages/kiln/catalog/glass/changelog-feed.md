# Changelog feed

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A scrolling list of product updates grouped by month, with kind filters, a month bar that follows the scroll, expandable entries and a subscribe field.

```tsx
import { ChangelogFeed } from "@kiln/ui/glass/blocks";
```

Search words: changelog, release notes, what's new, product updates, updates feed, version history, announcements.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { ChangelogFeed, type ChangelogFeedEntry } from "@kiln/ui/glass/blocks";
import { ArrowUpRight } from "lucide-react";

// Sample data is invented for the playground. The blocks take everything through props.
/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const CF_ENTRIES: ChangelogFeedEntry[] = [
  {
    id: "saved-views",
    date: "2026-12-09",
    version: "3.9.0",
    kind: "new",
    title: "Saved views",
    summary: "Pin a filtered list to the sidebar and come back to it in one click.",
    details: ["Save any combination of filters, sort and grouping.", "Drag pinned views to reorder them.", "Share a view with your team, or keep it to yourself."],
  },
  {
    id: "csv-export",
    date: "2026-12-02",
    version: "3.8.2",
    kind: "improved",
    title: "Faster CSV exports",
    summary: "Exports of a year of entries now finish in seconds instead of minutes.",
    details: ["Large exports stream as they are built, so the download starts at once."],
  },
  {
    id: "timer-drift",
    date: "2026-12-02",
    version: "3.8.2",
    kind: "fixed",
    title: "Timers no longer drift after sleep",
    summary: "A laptop waking from sleep could add a few seconds to a running timer.",
  },
  {
    id: "invoice-cli",
    date: "2026-11-18",
    version: "3.8.0",
    kind: "new",
    title: "Invoices from the command line",
    summary: "Export approved time as an invoice draft from your terminal or a CI job.",
    details: ["Authenticate with a workspace token.", "Drafts land in Invoices for a final check before sending."],
    media: {
      type: "code",
      title: "export-invoices.sh",
      language: "bash",
      code: "hourglass invoices draft \\\n  --client northwind \\\n  --period 2026-11 \\\n  --approved-only",
    },
  },
  {
    id: "week-view",
    date: "2026-11-04",
    version: "3.7.0",
    kind: "improved",
    title: "A calmer week view",
    summary: "Days with no entries fold away, and totals sit beside each day instead of below.",
  },
  {
    id: "rounding",
    date: "2026-10-27",
    version: "3.6.3",
    kind: "fixed",
    title: "Rounding on invoices matches the report",
    summary: "Invoices rounded each entry while reports rounded the total; both now round the total.",
  },
  {
    id: "approvals-notes",
    date: "2026-10-14",
    version: "3.6.0",
    kind: "new",
    title: "Notes on approvals",
    summary: "Leave a note when you approve or send back a week.",
    details: ["Notes appear beside the week for the person who logged it.", "Sent-back weeks show what to change at the top."],
  },
  {
    id: "keyboard-entry",
    date: "2026-09-30",
    version: "3.5.1",
    kind: "improved",
    title: "Keyboard entry everywhere",
    summary: "Type durations like 1h 30m in any cell, and move between days with the arrow keys.",
  },
  {
    id: "timezone-fix",
    date: "2026-09-16",
    version: "3.5.0",
    kind: "fixed",
    title: "Entries near midnight stay on the right day",
    summary: "Entries logged across midnight in another time zone could move to the next day.",
  },
];

export default function ChangelogFeedExample() {
  return (
    <ChangelogFeed
      entries={CF_ENTRIES}
      description="Version 3.9 shipped on December 9, 2026."
      onSubscribe={() => wait(900)}
      endNote={
        <>
          That's everything since 3.5 in September.{" "}
          <a href="#archive" className="inline-flex items-center gap-0.5 font-medium text-ink underline underline-offset-2">
            Older releases
            <ArrowUpRight aria-hidden size={14} strokeWidth={1.75} />
          </a>
        </>
      }
    />
  );
}
```

## API

### ChangelogFeed

A product changelog as a card: a heading with an optional Subscribe pill that opens into an email field, filters for
New, Improved and Fixed with counts, and a month bar whose label follows the list as it scrolls, with buttons that
jump to a month. Each entry shows its date, version, kind, title and one line; it opens to bullet points and an
optional picture or snippet. For a single release laid out as an article, use Changelog entry.

`ChangelogFeed(props: ChangelogFeedProps)`. Defaults: `title = "Changelog"`, `headingLevel = 2`, `defaultFilter = []`, `height = 560`, `locale = "en-US"`, `className = ""`.

```ts
export interface ChangelogFeedProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue" | "onChange"> {
  /** The changes, newest first. */
  entries: ChangelogFeedEntry[];
  /** The heading (default "Changelog"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "Version 3.8 shipped on November 4, 2026". */
  description?: ReactNode;
  /** One action at the top right, beside Subscribe, e.g. an RSS link button. */
  action?: ReactNode;
  /** Level of the heading (default 2); month headings are one level below. */
  headingLevel?: HeadingLevel;
  /** Shows a Subscribe button that opens an email field. Called with the address; return a promise to show a spinner
   *  until it settles, and reject to show the error. */
  onSubscribe?: (email: string) => Promise<unknown> | void;
  /** The kinds shown, when you control the filter; an empty list shows every kind. */
  filter?: ChangeKind[];
  /** The kinds shown at first when uncontrolled (default every kind). */
  defaultFilter?: ChangeKind[];
  /** Called when a kind is turned on or off. */
  onFilterChange?: (filter: ChangeKind[]) => void;
  /** The open entries, by id, when you control them. */
  value?: string[];
  /** The entries open at first when uncontrolled (default the newest). */
  defaultValue?: string[];
  /** Called with the open ids when an entry opens or closes. */
  onValueChange?: (value: string[]) => void;
  /** Height of the scrolling list, in px (default 560). */
  height?: number;
  /** A closing line under the last entry, e.g. "That's everything since 3.0 in June." */
  endNote?: ReactNode;
  /** Tag text per kind (default New, Improved, Fixed). */
  kindLabels?: Partial<Record<ChangeKind, string>>;
  /** BCP 47 locale for months and dates (default "en-US"). */
  locale?: string;
  className?: string;
}
```

### Types

```ts
/** A picture or a snippet under an open entry's details. */
export type ChangelogFeedMedia =
  | {
      type: "image";
      /** e.g. "/changelog/saved-views.png". */
      src: string;
      /** What the picture shows, e.g. "The sidebar with three saved views pinned under Inbox". */
      alt: string;
      /** A line under it, e.g. "Pinned views stay in the order you drag them to". */
      caption?: string;
    }
  | {
      type: "code";
      /** The header label, e.g. "export-invoices.sh". */
      title: string;
      code: string;
      /** For the light syntax colour (default "text"). */
      language?: CodeLanguage;
    };

/** One change in the feed. */
export interface ChangelogFeedEntry {
  /** Stable id, e.g. "saved-views". */
  id: string;
  /** ISO date it shipped, e.g. "2026-11-04". The feed groups entries by its month. */
  date: string;
  /** The release it shipped in, without the v, e.g. "3.8.0". */
  version: string;
  /** New, Improved or Fixed: the same kinds as Changelog entry. */
  kind: ChangeKind;
  /** e.g. "Saved views". */
  title: string;
  /** One line under the title, e.g. "Pin a filtered list to the sidebar and come back to it in one click." */
  summary: string;
  /** Bullet points shown when the entry opens. */
  details?: string[];
  /** A picture or a code snippet shown when the entry opens. */
  media?: ChangelogFeedMedia;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/changelog-feed.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/changelog-feed` in the playground.
