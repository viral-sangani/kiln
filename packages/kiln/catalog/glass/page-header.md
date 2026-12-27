# Page header

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

The top of an app page with breadcrumbs, title, status, actions and tabs that condenses as the body scrolls.

```tsx
import { PageHeader } from "@kilnui/react/glass/blocks";
```

Search words: page title, app header, project header, toolbar, sticky page header, section tabs, breadcrumb header, overflow menu.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { AvatarGroup, Badge } from "@kilnui/react/glass";
import { PageHeader, type PageHeaderTab } from "@kilnui/react/glass/blocks";
import { Archive, Bell, BellRing, CalendarDays, FileText, Link2, Megaphone, Plus } from "lucide-react";
import { useState } from "react";

// ─── Page header ────────────────────────────────────────────────────────────────────────────────
const PROJECT_MEMBERS = [{ name: "Maya Ortiz" }, { name: "Sam Okafor" }, { name: "Priya Nair" }, { name: "Leo Brandt" }, { name: "Ines Duarte" }];

const PROJECT_ISSUES = [
  { id: "ONB-214", title: "Welcome email links to the old help center" },
  { id: "ONB-211", title: "Skip button on step two has no focus style" },
  { id: "ONB-209", title: "Invite teammates step loses typed addresses on back" },
  { id: "ONB-207", title: "Workspace name field accepts only 24 characters" },
  { id: "ONB-205", title: "Show progress across the five setup steps" },
  { id: "ONB-203", title: "Import from spreadsheet times out above 2,000 rows" },
  { id: "ONB-198", title: "Copy for the empty planner is out of date" },
  { id: "ONB-196", title: "Calendar connect fails silently on a revoked token" },
];

const PROJECT_UPDATES = [
  { who: "Maya Ortiz", date: "Mar 14", text: "Step two is live for 20% of new workspaces. Completion is up 6 points so far." },
  { who: "Sam Okafor", date: "Mar 7", text: "The import step now streams rows, so large spreadsheets no longer block the flow." },
  { who: "Priya Nair", date: "Feb 28", text: "Interviews done. People want to see how many steps are left before they start." },
];

const PROJECT_FILES = ["Onboarding flow v4", "Interview notes, round two", "Activation baseline", "Welcome email copy", "Rollout plan"];

export default function PageHeaderDemo() {
  const [tab, setTab] = useState("issues");
  const [following, setFollowing] = useState(false);
  const [issues, setIssues] = useState(PROJECT_ISSUES);
  const [note, setNote] = useState("");
  const tabs: PageHeaderTab[] = [
    { value: "overview", label: "Overview" },
    { value: "issues", label: "Issues", count: issues.length },
    { value: "updates", label: "Updates", count: PROJECT_UPDATES.length },
    { value: "files", label: "Files", count: PROJECT_FILES.length },
  ];
  return (
    <div className="flex w-full flex-col gap-3">
      <PageHeader
        className="h-[560px] rounded-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]"
        breadcrumbs={[
          { label: "Quarry", href: "/" },
          { label: "Projects", href: "/projects" },
          { label: "Mobile onboarding" },
        ]}
        onBreadcrumbNavigate={(item, _index, event) => {
          event.preventDefault();
          setNote(`Opened ${item.label}`);
        }}
        title="Mobile onboarding"
        status={
          <Badge tone="success" dot>
            On track
          </Badge>
        }
        description="Shortening the first-run flow to three steps and rolling it out to new workspaces from April 2."
        meta={
          <>
            <AvatarGroup people={PROJECT_MEMBERS} size="xs" max={4} aria-label="Project members" />
            <span>
              Led by <span className="font-medium text-ink">Maya Ortiz</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden size={14} strokeWidth={1.75} />
              Target Apr 2
            </span>
          </>
        }
        actions={[
          { id: "follow", label: following ? "Following" : "Follow", icon: following ? <BellRing /> : <Bell />, onSelect: () => setFollowing((on) => !on) },
          { id: "share", label: "Share update", icon: <Megaphone />, onSelect: () => setNote("Update shared with the project team") },
        ]}
        menu={[
          { id: "copy", label: "Copy link", icon: <Link2 />, onSelect: () => setNote("Link copied") },
          { id: "archive", label: "Archive project", icon: <Archive />, tone: "danger", onSelect: () => setNote("Project archived") },
        ]}
        primaryAction={{
          id: "new",
          label: "New issue",
          icon: <Plus />,
          onSelect: () => {
            setIssues((list) => [{ id: `ONB-${215 + list.length - PROJECT_ISSUES.length}`, title: "Untitled issue" }, ...list]);
            setTab("issues");
            setNote("Issue created");
          },
        }}
        tabs={tabs}
        value={tab}
        onValueChange={setTab}
        tabsLabel="Project sections"
      >
        {(current) =>
          current === "issues" ? (
            <ul className="m-0 list-none p-0">
              {issues.map((issue) => (
                <li key={issue.id} className="flex min-h-[52px] items-center gap-3 border-b border-line-soft text-body last:border-b-0">
                  <span className="w-[72px] shrink-0 text-label tabular-nums text-ink-faint">{issue.id}</span>
                  <span className="min-w-0 flex-1 truncate text-ink">{issue.title}</span>
                </li>
              ))}
            </ul>
          ) : current === "updates" ? (
            <ol className="m-0 grid list-none gap-6 p-0">
              {PROJECT_UPDATES.map((update) => (
                <li key={update.date} className="grid gap-1">
                  <span className="text-label text-ink-muted">
                    <span className="font-medium text-ink">{update.who}</span> · {update.date}
                  </span>
                  <p className="m-0 max-w-[60ch] text-body leading-[22px] text-ink-muted">{update.text}</p>
                </li>
              ))}
            </ol>
          ) : current === "files" ? (
            <ul className="m-0 list-none p-0">
              {PROJECT_FILES.map((file) => (
                <li key={file} className="flex min-h-12 items-center gap-3 border-b border-line-soft text-body text-ink last:border-b-0">
                  <FileText aria-hidden size={16} className="text-ink-muted" />
                  {file}
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid min-h-[600px] content-start gap-4 text-body leading-[22px] text-ink-muted">
              <p className="m-0 max-w-[60ch]">Three of five milestones are done. Scroll this body: the header condenses to one row, and its title leads back to the top.</p>
              <p className="m-0 max-w-[60ch]">Narrow the window: Follow and Share update fold into the More actions menu, and New issue keeps its icon.</p>
            </div>
          )
        }
      </PageHeader>
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {note}
      </p>
    </div>
  );
}
```

## API

### PageHeader

The top of an app page: breadcrumbs, a title with its status, a description and facts, actions, and section tabs
over a scrolling body. Scrolling condenses it to one row where the title takes the breadcrumbs' place and leads back
to the top; when the header narrows, secondary actions fold into the overflow menu and the primary one keeps its icon.

`PageHeader(props: PageHeaderProps)`. Defaults: `actions = []`, `menu = []`, `tabsLabel = "Sections"`, `condense = true`, `headingLevel = 1`, `className = ""`.

```ts
export interface PageHeaderProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** Root first; the last one is the current page, e.g. Acme › Projects › Checkout redesign. */
  breadcrumbs?: BreadcrumbItem[];
  /** Called when a crumb is chosen. Call `event.preventDefault()` to route in your app. */
  onBreadcrumbNavigate?: BreadcrumbsProps["onNavigate"];
  /** e.g. "Checkout redesign". Also names the section and the compact "back to top" button. */
  title: string;
  /** Beside the title, and in the condensed bar, e.g. `<Badge tone="success" dot>On track</Badge>`. */
  status?: ReactNode;
  /** One or two lines under the title. */
  description?: ReactNode;
  /** A row of small facts under the description, e.g. members, owner and a due date. */
  meta?: ReactNode;
  /** Secondary actions as buttons. When the header is too narrow for them, they fold into the overflow menu. */
  actions?: PageHeaderAction[];
  /** Rows that always live in the overflow menu, e.g. Copy link and Archive. */
  menu?: DropdownMenuEntry[];
  /** The one primary action at the end, e.g. "New issue". On a very narrow header only its icon shows. */
  primaryAction?: PageHeaderAction | null;
  /** Sections under the title, e.g. Overview, Issues, Updates. */
  tabs?: PageHeaderTab[];
  /** The current tab (controlled), e.g. "issues". */
  value?: string;
  /** The first tab shown when uncontrolled. Defaults to the first tab. */
  defaultValue?: string;
  /** Called with the tab's value when another tab is chosen. */
  onValueChange?: (value: string) => void;
  /** Names the tab row (default "Sections"). */
  tabsLabel?: string;
  /** The page body under the header. A function gets the current tab, e.g. `(tab) => <IssueList filter={tab} />`. */
  children?: ReactNode | ((value: string | undefined) => ReactNode);
  /** Scrolling the body condenses the header to one row with the title (default true). Give the header a height so the body scrolls. */
  condense?: boolean;
  /** Level of the title (default 1). */
  headingLevel?: 1 | 2 | 3 | 4;
  /** Replaces the words the header writes itself, e.g. `{ moreActions: "Weitere Aktionen" }`. */
  labels?: Partial<PageHeaderLabels>;
  /** Replaces the breadcrumbs' own words, e.g. `{ more: (n) => `${n} weitere` }`. */
  breadcrumbsLabels?: Partial<BreadcrumbsLabels>;
}
```

### Types

```ts
export interface PageHeaderAction {
  /** Stable key, e.g. "follow". */
  id: string;
  /** e.g. "Follow". Also the name of an icon-only primary action on a narrow header. */
  label: string;
  /** A 16 px glyph, e.g. `<Bell />`. */
  icon?: ReactNode;
  /** e.g. `() => setFollowing(true)`. */
  onSelect?: () => void;
  disabled?: boolean;
  /** Shows a spinner on the button (not in the menu). */
  loading?: boolean;
  /** "danger" for an action that deletes or cannot be undone, in the menu. */
  tone?: "neutral" | "danger";
}

export interface PageHeaderTab {
  /** Stable id, also what `value` matches, e.g. "issues". */
  value: string;
  /** e.g. "Issues". */
  label: string;
  /** A count after the label, e.g. 12. */
  count?: number | string;
  /** A 16 px glyph before the label. */
  icon?: ReactNode;
}

/** Every word the header writes itself, for translation. */
export interface PageHeaderLabels {
  /** Names the condensed bar's title, which scrolls back up: "{title}, back to top". */
  backToTop: string;
  /** Names the overflow menu's button: "More actions". */
  moreActions: string;
  /** Names the body when there are no tabs: "{title} content". */
  content: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/page-header. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/page-header.tsx`.
