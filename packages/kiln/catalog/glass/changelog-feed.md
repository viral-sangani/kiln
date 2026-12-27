# Changelog feed

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A scrolling list of product updates grouped by month, with kind filters, a month bar that follows the scroll, expandable entries and a subscribe field.

```tsx
import { ChangelogFeed } from "@kilnui/react/glass/blocks";
```

Search words: changelog, release notes, what's new, product updates, updates feed, version history, announcements.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ChangelogFeed, type ChangelogFeedEntry } from "@kilnui/react/glass/blocks";
import { ArrowUpRight } from "lucide-react";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Tidewater is a tide and wind forecast app for people who sail and paddle. Everything here is made up, and the
// block takes all of it through props.
const CF_ENTRIES: ChangelogFeedEntry[] = [
  {
    id: "saved-spots",
    date: "2026-12-09",
    version: "4.2.0",
    kind: "new",
    title: "Saved spots",
    summary: "Pin the harbours and beaches you go to, and open their forecast in one click.",
    details: ["Drag pinned spots to reorder them.", "Each spot remembers the boat or board you last checked it for.", "Share a spot with your club, or keep it to yourself."],
  },
  {
    id: "offline-charts",
    date: "2026-12-02",
    version: "4.1.2",
    kind: "improved",
    title: "Forecasts load without signal",
    summary: "The next three days of your saved spots download overnight, so they open at sea.",
    details: ["Downloads wait for Wi-Fi unless you turn that off in Settings."],
  },
  {
    id: "dst-shift",
    date: "2026-12-02",
    version: "4.1.2",
    kind: "fixed",
    title: "Tide times no longer jump an hour when the clocks change",
    summary: "On the night the clocks went back in October, high water showed an hour late.",
  },
  {
    id: "forecast-cli",
    date: "2026-11-18",
    version: "4.1.0",
    kind: "new",
    title: "Forecasts from the command line",
    summary: "Pull a spot's tides and wind into a spreadsheet or a club newsletter from your terminal.",
    details: ["Authenticate with a personal token.", "CSV and JSON, in your units."],
    media: {
      type: "code",
      title: "weekend.sh",
      language: "bash",
      code: 'tidewater forecast \\\n  --spot "Falmouth" \\\n  --days 3 \\\n  --format csv',
    },
  },
  {
    id: "calm-days",
    date: "2026-11-04",
    version: "4.0.0",
    kind: "improved",
    title: "A calmer week view",
    summary: "Days under 5 knots fold away, and each day's best window sits beside its date.",
  },
  {
    id: "southern-arrows",
    date: "2026-10-27",
    version: "3.9.3",
    kind: "fixed",
    title: "Wind arrows point the right way south of the equator",
    summary: "Arrows showed where the wind blew to instead of where it came from in the southern hemisphere.",
  },
  {
    id: "spot-notes",
    date: "2026-10-14",
    version: "3.9.0",
    kind: "new",
    title: "Notes on spots",
    summary: "Write down where to launch, where the rocks are, and when the car park fills up.",
    details: ["Notes sync to everyone you share the spot with.", "A note can pin itself to a tide height, such as 'only above 2 m'."],
  },
  {
    id: "keyboard-hours",
    date: "2026-09-30",
    version: "3.8.1",
    kind: "improved",
    title: "Step through the hours with the keyboard",
    summary: "Left and right move an hour, Shift moves a day, and the readout follows.",
  },
  {
    id: "midnight-tide",
    date: "2026-09-16",
    version: "3.8.0",
    kind: "fixed",
    title: "High tides near midnight stay on the right day",
    summary: "A high tide at 23:50 in another time zone could appear under the next day.",
  },
];

export default function ChangelogFeedExample() {
  return (
    <ChangelogFeed
      entries={CF_ENTRIES}
      description="Version 4.2 shipped on December 9, 2026."
      onSubscribe={() => wait(900)}
      endNote={
        <>
          That's everything since 3.8 in September.{" "}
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
  /** Replaces the words the feed writes itself, e.g. `{ subscribe: "Abonnieren" }`. */
  labels?: Partial<ChangelogFeedLabels>;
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

/** Every word the feed writes itself, for translation. The kinds' tags are `kindLabels`. */
export interface ChangelogFeedLabels {
  // Subscribe
  /** The pill that opens the email field: "Subscribe". */
  subscribe: string;
  /** Names the email field: "Email address for release notes". */
  email: string;
  /** The email field's placeholder: "you@company.com". */
  emailPlaceholder: string;
  /** Names the send button: "Subscribe to release notes". */
  send: string;
  /** When the address doesn't look like one: "Enter a valid email address". */
  invalidEmail: string;
  /** When `onSubscribe` rejects without a message: "That didn't go through. Try again.". */
  failed: string;
  /** The pill once it worked: "Subscribed". */
  subscribed: string;
  /** Announced once it worked: "Subscribed. Updates will go to {email}.". */
  subscribedTo: string;
  /** Takes it back: "Undo". */
  undo: string;
  /** Names the Undo button: "Undo subscription for {email}". */
  undoFor: string;
  // Filter and counts
  /** Names the kind filter: "Filter by kind". */
  filterByKind: string;
  /** Clears the filter: "Show all". */
  showAll: string;
  /** After the rolling count when nothing is filtered: "updates". */
  updates: string;
  /** After the rolling count when filtered: "of {total} updates". */
  ofUpdates: string;
  /** Announced when nothing is filtered: "Showing all {total} updates". */
  showingAll: string;
  /** Announced when filtered: "Showing {shown} of {total} updates". */
  showing: string;
  // Months
  /** The bar when no month is left: "No updates". */
  noUpdates: string;
  /** After the month's count in the bar: "update" or "updates". */
  monthCount: (count: number) => string;
  /** Names the month buttons: "Jump to month". */
  jumpToMonth: string;
  /** Names one month button: "Jump to {month}". */
  jumpTo: string;
  /** Entries without a date: "Undated". */
  undated: string;
  // List
  /** Names the scrolling list: "Release notes". */
  releaseNotes: string;
  /** When the filter hides every entry: "No updates of this kind yet.". */
  noUpdatesOfKind: string;
  /** An entry's release: "v{version}". */
  version: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/changelog-feed. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/changelog-feed.tsx`.
