import { useState } from "react";
import { Avatar, Button } from "@kiln/ui/porcelain";
import { SwipeActions, SwipeActionsRow, type SwipeActionsAction } from "@kiln/ui/porcelain";
import { PullToRefresh } from "@kiln/ui/porcelain";
import { DynamicIsland, DynamicIslandView } from "@kiln/ui/porcelain";
import { ActionBar, type ActionBarItem } from "@kiln/ui/porcelain";
import { OverflowActions, type OverflowActionsItem } from "@kiln/ui/porcelain";
import { ExpandableTabs, type ExpandableTabsItem } from "@kiln/ui/porcelain";
import { MorphingTabs, type MorphingTabsItem } from "@kiln/ui/porcelain";
import { MorphingSearch, type MorphingSearchResult } from "@kiln/ui/porcelain";
import { Dock, DockItem, DockSeparator } from "@kiln/ui/porcelain";
import { PreviewRail, type PreviewRailItem } from "@kiln/ui/porcelain";
import { BloomMenu, type BloomMenuItem } from "@kiln/ui/porcelain";
import { BounceNav, type BounceNavItem } from "@kiln/ui/porcelain";
import {
  Archive,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CalendarPlus,
  CheckSquare,
  Clock3,
  Copy,
  CreditCard,
  Download,
  FileDown,
  FolderInput,
  Forward,
  Home,
  Image,
  Inbox,
  LayoutDashboard,
  ListTodo,
  Mail,
  MailOpen,
  MessageSquare,
  Mic,
  Music2,
  Pencil,
  Phone,
  Pin,
  Receipt,
  Reply,
  Search,
  Settings,
  Share2,
  StickyNote,
  Timer,
  Trash2,
  User,
  UserPlus,
  Users,
  Vote,
} from "lucide-react";
import type { Demo } from "../types";

/* Swipe actions: an inbox. Swipe a row left to archive or delete it, right to mark it read; keys use its menu. */

const INBOX = [
  { id: "msg-1", from: "Lena Ortiz", subject: "Venue shortlist for the offsite", preview: "Three options near the lake, all with a big kitchen.", time: "9:41" },
  { id: "msg-2", from: "Billing", subject: "Invoice #2087 is ready", preview: "Your December invoice for the Team plan is attached.", time: "8:15" },
  { id: "msg-3", from: "Arjun Mehta", subject: "Re: launch checklist", preview: "I moved the QA pass to Thursday so design can finish.", time: "Tue" },
  { id: "msg-4", from: "Kai Nakamura", subject: "Photos from Saturday", preview: "The full set is in the shared album now.", time: "Mon" },
];

function SwipeActionsDemo() {
  const [messages, setMessages] = useState(INBOX);
  const [unread, setUnread] = useState<string[]>(["msg-1", "msg-3"]);
  const [last, setLast] = useState<{ verb: string; message: (typeof INBOX)[number]; at: number } | null>(null);

  const remove = (message: (typeof INBOX)[number], verb: string) => {
    setLast({ verb, message, at: messages.indexOf(message) });
    setMessages((list) => list.filter((m) => m.id !== message.id));
  };
  const undo = () => {
    if (!last) return;
    setMessages((list) => [...list.slice(0, last.at), last.message, ...list.slice(last.at)]);
    setLast(null);
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <SwipeActions aria-label="Inbox">
        {messages.map((message) => {
          const isUnread = unread.includes(message.id);
          const leading: SwipeActionsAction[] = [
            {
              id: "read",
              label: isUnread ? "Mark read" : "Mark unread",
              icon: isUnread ? <MailOpen /> : <Mail />,
              tone: "accent",
              keepRow: true,
              onSelect: () => setUnread((ids) => (isUnread ? ids.filter((id) => id !== message.id) : [...ids, message.id])),
            },
          ];
          const trailing: SwipeActionsAction[] = [
            { id: "archive", label: "Archive", icon: <Archive />, tone: "success", onSelect: () => remove(message, "Archived") },
            { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onSelect: () => remove(message, "Deleted") },
          ];
          return (
            <SwipeActionsRow key={message.id} value={message.id} label={message.subject} leading={leading} trailing={trailing}>
              <div className="flex items-start gap-3 px-4 py-3">
                <Avatar name={message.from} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <p className={`min-w-0 flex-1 truncate text-body ${isUnread ? "font-semibold text-ink" : "text-ink-muted"}`}>{message.from}</p>
                    <span className="shrink-0 text-caption text-ink-faint">{message.time}</span>
                  </div>
                  <p className={`truncate text-body ${isUnread ? "font-medium text-ink" : "text-ink-muted"}`}>{message.subject}</p>
                  <p className="truncate text-label text-ink-muted">{message.preview}</p>
                </div>
              </div>
            </SwipeActionsRow>
          );
        })}
      </SwipeActions>
      <div className="flex min-h-8 items-center justify-between gap-3 px-1" aria-live="polite">
        {last ? (
          <>
            <span className="truncate text-label text-ink-muted">
              {last.verb} “{last.message.subject}”
            </span>
            <Button size="xs" variant="ghost" onClick={undo}>
              Undo
            </Button>
          </>
        ) : messages.length === 0 ? (
          <span className="text-label text-ink-muted">You're all caught up.</span>
        ) : null}
      </div>
    </div>
  );
}

/* Pull to refresh: a feed in a fixed-height scroller. Pull down from the top, or use the Refresh button. */

const FEED = [
  { id: "f1", who: "Maya Chen", what: "published Release notes 4.2", when: "2 min ago" },
  { id: "f2", who: "Tom Alvarez", what: "commented on Pricing page copy", when: "18 min ago" },
  { id: "f3", who: "Sara Kim", what: "closed 6 issues in Mobile", when: "1 h ago" },
  { id: "f4", who: "Dev Patel", what: "invited 2 people to Design", when: "3 h ago" },
  { id: "f5", who: "Noor Haddad", what: "uploaded Brand kit v3", when: "Yesterday" },
];
const INCOMING = [
  { who: "Ines Duarte", what: "merged Faster image uploads" },
  { who: "Leo Brandt", what: "started a poll in General" },
  { who: "Hana Sato", what: "shared Q1 roadmap" },
];

function PullToRefreshDemo() {
  const [items, setItems] = useState(FEED);
  const [fetched, setFetched] = useState(0);

  const refresh = async () => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const next = INCOMING[fetched % INCOMING.length]!;
    setItems((list) => [{ id: `new-${fetched}`, ...next, when: "Just now" }, ...list]);
    setFetched((n) => n + 1);
  };

  return (
    <PullToRefresh onRefresh={refresh} aria-label="Team activity" className="h-80 w-full max-w-sm rounded-panel shadow-resting">
      <ul className="divide-y divide-line-soft">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 px-4 py-3">
            <Avatar name={item.who} size="sm" />
            <p className="min-w-0 flex-1 text-body text-ink">
              <span className="font-medium">{item.who}</span> <span className="text-ink-muted">{item.what}</span>
            </p>
            <span className="shrink-0 text-caption text-ink-faint">{item.when}</span>
          </li>
        ))}
      </ul>
    </PullToRefresh>
  );
}

/* Dynamic island: a pill at the top of a screen that grows into whichever live activity is running. */

const ACTIVITIES = [
  { id: null, label: "Compact" },
  { id: "call", label: "Call" },
  { id: "timer", label: "Timer" },
  { id: "upload", label: "Upload" },
] as const;

function DynamicIslandDemo() {
  const [view, setView] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <div className="flex h-36 w-full items-start justify-center">
        <DynamicIsland
          view={view}
          compact={
            <span className="flex items-center gap-2 px-4 py-2 text-label">
              <Mic aria-hidden className="size-3.5" /> Recording · 0:42
            </span>
          }
        >
          <DynamicIslandView id="call">
            <div className="flex w-60 items-center gap-3">
              <Avatar name="Rosa Lindqvist" size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-medium">Rosa Lindqvist</p>
                <p className="text-label opacity-70">Mobile · 03:18</p>
              </div>
              <span aria-hidden className="grid size-9 place-items-center rounded-full bg-on-contrast/15">
                <Phone className="size-4" />
              </span>
            </div>
          </DynamicIslandView>
          <DynamicIslandView id="timer">
            <div className="flex w-56 items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-label opacity-70">
                <Timer aria-hidden className="size-4" /> Pasta
              </span>
              <span className="text-title font-semibold tabular-nums">07:45</span>
            </div>
          </DynamicIslandView>
          <DynamicIslandView id="upload">
            <div className="flex w-60 flex-col gap-2">
              <div className="flex items-center justify-between text-label">
                <span className="flex items-center gap-2">
                  <Download aria-hidden className="size-4" /> Trip-photos.zip
                </span>
                <span className="tabular-nums opacity-70">64%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-on-contrast/20">
                <div className="h-full w-[64%] rounded-full bg-on-contrast" />
              </div>
            </div>
          </DynamicIslandView>
        </DynamicIsland>
      </div>
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Live activity">
        {ACTIVITIES.map((activity) => (
          <Button key={activity.label} size="sm" variant={view === activity.id ? "primary" : "secondary"} aria-pressed={view === activity.id} onClick={() => setView(activity.id)}>
            {activity.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

/* Action bar: a floating toolbar for a selected email. It shows icons at rest and its labels on hover or focus. */

const MAIL_ACTIONS: ActionBarItem[] = [
  { id: "reply", label: "Reply", icon: <Reply />, shortcut: ["R"] },
  { id: "forward", label: "Forward", icon: <Forward />, shortcut: ["F"] },
  { id: "snooze", label: "Snooze", icon: <Clock3 />, badge: 2 },
  { id: "archive", label: "Archive", icon: <Archive />, shortcut: ["E"] },
  { id: "delete", label: "Delete", icon: <Trash2 /> },
];

function ActionBarDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <ActionBar aria-label="Email actions" items={MAIL_ACTIONS} onAction={(item) => setLast(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {last ? `${last} chosen` : "Hover or tab into the bar"}
      </p>
    </div>
  );
}

/* Overflow actions: two actions always show; the rest slide out of the More button. */

const DOC_PRIMARY: OverflowActionsItem[] = [
  { id: "share", label: "Share", icon: <Share2 /> },
  { id: "comment", label: "Comment", icon: <MessageSquare /> },
];
const DOC_MORE: OverflowActionsItem[] = [
  { id: "duplicate", label: "Duplicate", icon: <Copy /> },
  { id: "move", label: "Move", icon: <FolderInput /> },
  { id: "export", label: "Export", icon: <FileDown /> },
];

function OverflowActionsDemo() {
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-4">
      <OverflowActions aria-label="Document actions" primaryActions={DOC_PRIMARY} overflowActions={DOC_MORE} onAction={(item) => setLast(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {last ? `${last} chosen` : "Nothing chosen yet"}
      </p>
    </div>
  );
}

/* Expandable tabs: a bottom bar whose tab opens a panel above it, morphing out of the bar. */

const PHONE_TABS: ExpandableTabsItem[] = [
  {
    id: "home",
    label: "Home",
    icon: <Home />,
    content: (
      <div className="w-64">
        <p className="text-body font-medium text-ink">Good morning</p>
        <p className="mt-1 text-label text-ink-muted">3 meetings today, the first at 10:30.</p>
      </div>
    ),
  },
  {
    id: "search",
    label: "Search",
    icon: <Search />,
    content: (
      <div className="w-64">
        <p className="text-caption font-medium text-ink-muted">Recent</p>
        <ul className="mt-2 flex flex-col gap-1.5 text-body text-ink">
          <li>Quarterly report</li>
          <li>Team offsite</li>
          <li>Logo files</li>
        </ul>
      </div>
    ),
  },
  {
    id: "alerts",
    label: "Alerts",
    icon: <Bell />,
    content: (
      <div className="w-72">
        <p className="text-body text-ink">
          <span className="font-medium">Omar</span> <span className="text-ink-muted">assigned you Fix the sign-up form.</span>
        </p>
        <p className="mt-2 text-body text-ink">
          <span className="font-medium">Build 512</span> <span className="text-ink-muted">passed on main.</span>
        </p>
      </div>
    ),
  },
  {
    id: "profile",
    label: "Profile",
    icon: <User />,
    content: (
      <div className="flex w-60 items-center gap-3">
        <Avatar name="Jamie Rivera" size="md" />
        <div>
          <p className="text-body font-medium text-ink">Jamie Rivera</p>
          <p className="text-label text-ink-muted">Product design</p>
        </div>
      </div>
    ),
  },
];

function ExpandableTabsDemo() {
  return (
    <div className="flex min-h-72 w-full items-end justify-center">
      <ExpandableTabs aria-label="App sections" items={PHONE_TABS} />
    </div>
  );
}

/* Morphing tabs: tabs that join their panel in one liquid shape. Drag or Alt+Arrow to reorder, Delete to close. */

const WORKSPACE_TABS: MorphingTabsItem[] = [
  { id: "overview", label: "Overview", icon: <LayoutDashboard />, content: <TabBody title="Overview" text="Revenue is up 12% on last month, led by annual plans." /> },
  { id: "reports", label: "Reports", icon: <BarChart3 />, content: <TabBody title="Reports" text="Four scheduled reports go out every Monday at 8:00." /> },
  { id: "team", label: "Team", icon: <Users />, content: <TabBody title="Team" text="Nine members, two invitations waiting for an answer." /> },
  { id: "billing", label: "Billing", icon: <CreditCard />, content: <TabBody title="Billing" text="The next invoice, for $480, is due on January 3." /> },
];

function TabBody({ title, text }: { title: string; text: string }) {
  return (
    <div className="p-5">
      <p className="text-title-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 text-body text-ink-muted">{text}</p>
    </div>
  );
}

function MorphingTabsDemo() {
  const [tabs, setTabs] = useState(WORKSPACE_TABS);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <MorphingTabs aria-label="Workspace" items={tabs} onClose={(id) => setTabs((list) => list.filter((tab) => tab.id !== id))} />
      {tabs.length < WORKSPACE_TABS.length && (
        <Button size="sm" variant="ghost" className="self-start" onClick={() => setTabs(WORKSPACE_TABS)}>
          Reopen closed tabs
        </Button>
      )}
    </div>
  );
}

/* Morphing search: one bar, two modes. With `results` it is a quick switcher; without, Enter turns terms into filter chips. */

const PAGES: MorphingSearchResult[] = [
  { id: "dashboard", title: "Dashboard", description: "Today's numbers at a glance", icon: <LayoutDashboard />, keywords: ["home", "overview"] },
  { id: "invoices", title: "Invoices", description: "Sent, paid and overdue", icon: <Receipt />, keywords: ["billing", "payments"] },
  { id: "calendar", title: "Calendar", description: "Meetings and deadlines", icon: <Calendar />, keywords: ["schedule", "events"] },
  { id: "people", title: "People", description: "Your team and guests", icon: <Users />, keywords: ["members", "contacts"] },
  { id: "settings", title: "Settings", description: "Workspace and account", icon: <Settings />, keywords: ["preferences", "account"] },
];
const ORDER_TERMS = ["Paid", "Refunded", "Pending", "Express shipping", "Gift wrap", "Over $100", "Returning customer"];

function MorphingSearchDemo() {
  const [opened, setOpened] = useState<string | null>(null);
  const [filters, setFilters] = useState<string[]>(["Paid"]);
  return (
    <div className="grid w-full gap-10 md:grid-cols-2">
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Pick a result</p>
        <MorphingSearch results={PAGES} onSelect={(page) => setOpened(page.title)} placeholder="Jump to…" label="Jump to a page" />
        <p className="h-5 text-label text-ink-muted" aria-live="polite">
          {opened ? `Opened ${opened}` : ""}
        </p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <p className="text-caption font-medium text-ink-muted">Filter with chips</p>
        <MorphingSearch suggestions={ORDER_TERMS} chips={filters} onChipsChange={setFilters} defaultRecents={["Pending"]} placeholder="Filter orders" maxChips={4} name="filter" />
        <p className="h-5 text-label text-ink-muted">{filters.length ? `${filters.length} of 4 filters` : "No filters"}</p>
      </div>
    </div>
  );
}

/* Dock: app icons with tooltips and a highlight that glides to the open one. Hover it slowly to see it magnify. */

const APPS = [
  { id: "home", label: "Home", icon: <Home /> },
  { id: "inbox", label: "Inbox", icon: <Inbox /> },
  { id: "calendar", label: "Calendar", icon: <Calendar /> },
  { id: "photos", label: "Photos", icon: <Image /> },
  { id: "music", label: "Music", icon: <Music2 /> },
];

function DockDemo() {
  const [open, setOpen] = useState("home");
  return (
    <div className="flex min-h-40 w-full min-w-0 items-end justify-center pb-2">
      <Dock aria-label="Apps" magnify>
        {APPS.map((app) => (
          <DockItem key={app.id} label={app.label} active={open === app.id} onClick={() => setOpen(app.id)}>
            {app.icon}
          </DockItem>
        ))}
        <DockSeparator />
        <DockItem label="Settings" active={open === "settings"} onClick={() => setOpen("settings")}>
          <Settings />
        </DockItem>
        <DockItem label="Trash" disabled>
          <Trash2 />
        </DockItem>
      </Dock>
    </div>
  );
}

/* Preview rail: ticks beside a long guide. Point at or tab to a tick to preview its section; pick it to go there. */

const GUIDE: PreviewRailItem[] = [
  { id: "intro", label: "Introduction", description: "What the toolkit does and who it is for." },
  { id: "install", label: "Installation", description: "Add the package and import the styles." },
  { id: "config", label: "Configuration", description: "Options for paths, themes and output." },
  { id: "theming", label: "Theming", description: "Change colours, radii and type with tokens." },
  { id: "deploy", label: "Deployment", description: "Build for production and ship it." },
  { id: "faq", label: "FAQ", description: "Answers to the questions people ask most." },
];

function PreviewRailDemo() {
  const [section, setSection] = useState("intro");
  const current = GUIDE.find((item) => item.id === section) ?? GUIDE[0]!;
  return (
    <PreviewRail aria-label="Guide sections" items={GUIDE} value={section} onValueChange={setSection} className="max-w-xl">
      <article className="flex h-full flex-col justify-center gap-2 rounded-panel bg-panel p-6 shadow-resting">
        <p className="flex items-center gap-2 text-caption font-medium text-ink-muted">
          <BookOpen aria-hidden className="size-3.5" /> Guide
        </p>
        <h3 className="text-title font-semibold text-ink">{current.label}</h3>
        <p className="text-body text-ink-muted">{current.description}</p>
      </article>
    </PreviewRail>
  );
}

/* Bloom menu: a Create button that blooms into a grid of things to make. Arrow keys move through the grid. */

const CREATE_ITEMS: BloomMenuItem[] = [
  { id: "note", label: "Note", icon: <StickyNote /> },
  { id: "task", label: "Task", icon: <CheckSquare /> },
  { id: "event", label: "Event", icon: <CalendarPlus /> },
  { id: "contact", label: "Contact", icon: <UserPlus /> },
  { id: "expense", label: "Expense", icon: <Receipt /> },
  { id: "poll", label: "Poll", icon: <Vote /> },
];

function BloomMenuDemo() {
  const [made, setMade] = useState<string | null>(null);
  return (
    <div className="flex min-h-80 w-full flex-col items-center justify-center gap-6">
      <BloomMenu items={CREATE_ITEMS} onSelect={(item) => setMade(item.label)} />
      <p className="h-5 text-label text-ink-muted" aria-live="polite">
        {made ? `New ${made.toLowerCase()} created` : ""}
      </p>
    </div>
  );
}

/* Bounce nav: a sidebar list whose dot hops along an arc to the page you pick. */

const SIDEBAR: BounceNavItem[] = [
  { id: "today", label: "Today", icon: <Home /> },
  { id: "inbox", label: "Inbox", icon: <Inbox /> },
  { id: "tasks", label: "My tasks", icon: <ListTodo /> },
  { id: "notes", label: "Notes", icon: <Pencil /> },
  { id: "pinned", label: "Pinned", icon: <Pin /> },
  { id: "reports", label: "Reports", icon: <BarChart3 />, disabled: true },
];

function BounceNavDemo() {
  const [page, setPage] = useState("today");
  return (
    <div className="flex w-full max-w-sm gap-6">
      <BounceNav aria-label="Workspace" items={SIDEBAR} value={page} onValueChange={setPage} className="w-44 shrink-0" />
      <p className="self-center text-body text-ink-muted">
        Showing <span className="font-medium text-ink">{SIDEBAR.find((item) => item.id === page)?.label}</span>
      </p>
    </div>
  );
}

export const gesturesDemos: Demo[] = [
  {
    slug: "swipe-actions",
    name: "Swipe actions",
    category: "data-display",
    origin: "ported",
    summary: "A list whose rows slide sideways to reveal actions such as archive and delete, with a menu for keyboards.",
    keywords: ["swipeable list", "swipe to delete", "swipe row", "inbox actions", "leading trailing actions", "mail list"],
    render: () => <SwipeActionsDemo />,
  },
  {
    slug: "pull-to-refresh",
    name: "Pull to refresh",
    category: "feedback",
    origin: "ported",
    summary: "A scroll area that reloads its content when pulled down from the top, with a Refresh button for keyboards.",
    keywords: ["pull down refresh", "reload feed", "refresh control", "overscroll", "mobile refresh", "spinner"],
    render: () => <PullToRefreshDemo />,
  },
  {
    slug: "dynamic-island",
    name: "Dynamic island",
    category: "feedback",
    origin: "ported",
    summary: "A dark pill that springs open into the live activity that is running, such as a call, a timer or a download.",
    keywords: ["live activity", "morphing pill", "status pill", "notch", "now playing", "activity indicator"],
    render: () => <DynamicIslandDemo />,
  },
  {
    slug: "action-bar",
    name: "Action bar",
    category: "actions",
    origin: "ported",
    summary: "A floating toolbar of icon actions whose labels slide out when it is hovered or focused.",
    keywords: ["expandable toolbar", "floating toolbar", "selection actions", "bulk actions", "icon bar", "expanding action bar"],
    span: "wide",
    render: () => <ActionBarDemo />,
  },
  {
    slug: "overflow-actions",
    name: "Overflow actions",
    category: "actions",
    origin: "ported",
    summary: "A row of main actions whose extra actions slide out of a More button instead of a dropdown.",
    keywords: ["more actions", "overflow menu", "kebab", "action group", "expandable buttons", "secondary actions"],
    span: "wide",
    render: () => <OverflowActionsDemo />,
  },
  {
    slug: "expandable-tabs",
    name: "Expandable tabs",
    category: "navigation",
    origin: "ported",
    summary: "A bottom tab bar whose tabs open a panel that grows out of the bar, as on a phone.",
    keywords: ["tab bar", "bottom navigation", "morphing tabs panel", "expanding tabs", "mobile nav", "popover tabs"],
    render: () => <ExpandableTabsDemo />,
  },
  {
    slug: "morphing-tabs",
    name: "Morphing tabs",
    category: "navigation",
    origin: "ported",
    summary: "Tabs that join their panel in one liquid shape, and can be dragged to reorder or closed like browser tabs.",
    keywords: ["browser tabs", "closable tabs", "reorderable tabs", "draggable tabs", "liquid tabs", "document tabs"],
    span: "wide",
    render: () => <MorphingTabsDemo />,
  },
  {
    slug: "morphing-search",
    name: "Morphing search",
    category: "text-entry",
    origin: "ported",
    summary: "A search bar that widens when focused and grows a panel of results, or turns search terms into filter chips.",
    keywords: ["search bar", "autocomplete", "combobox", "filter chips", "quick switcher", "recent searches", "typeahead"],
    span: "wide",
    render: () => <MorphingSearchDemo />,
  },
  {
    slug: "dock",
    name: "Dock",
    category: "navigation",
    origin: "ported",
    summary: "A floating bar of app icons with tooltips, a gliding highlight on the open one, and optional magnification.",
    keywords: ["app dock", "macos dock", "launcher", "icon bar", "floating nav", "magnify"],
    render: () => <DockDemo />,
  },
  {
    slug: "preview-rail",
    name: "Preview rail",
    category: "navigation",
    origin: "ported",
    summary: "A rail of thin ticks for jumping between sections, which previews each section in a card as you point at it.",
    keywords: ["table of contents", "scroll spy", "section nav", "minimap", "page outline", "tick navigation"],
    span: "wide",
    render: () => <PreviewRailDemo />,
  },
  {
    slug: "bloom-menu",
    name: "Bloom menu",
    category: "overlays",
    origin: "ported",
    summary: "A button that blooms into a grid of actions from its own centre, such as a Create menu.",
    keywords: ["create menu", "grid menu", "morphing menu", "new item menu", "quick add", "launcher menu"],
    render: () => <BloomMenuDemo />,
  },
  {
    slug: "bounce-nav",
    name: "Bounce nav",
    category: "navigation",
    origin: "ported",
    summary: "A vertical list of links whose small dot hops along an arc to the current page.",
    keywords: ["sidebar nav", "side navigation", "vertical nav", "nav indicator", "menu list", "active dot"],
    render: () => <BounceNavDemo />,
  },
];
