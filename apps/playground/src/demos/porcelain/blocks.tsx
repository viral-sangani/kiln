import { Button, IconButton } from "@kiln/ui/porcelain";
import {
  AppShell,
  ApprovalWithHistory,
  BuildHealth,
  CustomerSummary,
  DataTests,
  Delta,
  ErrorBudget,
  Panel,
  ProfitAndLoss,
  PromptCache,
  SalesKpiRow,
  SalesToday,
  Sparkline,
  type AppShellNavSection,
  type SalesKpi,
} from "@kiln/ui/porcelain/blocks";
import { ChartColumn, Ellipsis, FolderKanban, House, Inbox, Settings, Share2, Users } from "lucide-react";
import { useState } from "react";
import type { MessageFeedback, PromptInputModel, PromptInputStatus } from "@kiln/ui/porcelain";
import { ChatPanel, type ChatPanelMessage, type ChatPanelSuggestion } from "@kiln/ui/porcelain/blocks";
import { CalendarClock, ChartLine, Mail } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Demo } from "../types";
import { SignIn, type SignInProvider } from "@kiln/ui/porcelain/blocks";
import { SignUp, type SignUpPlan } from "@kiln/ui/porcelain/blocks";
import { AppearanceSettings, type AppearanceSettingsValue, type AppearanceSwatch, type AppearanceToggle } from "@kiln/ui/porcelain/blocks";
import { WorkspaceSidebar, type WorkspaceSidebarSection, type WorkspaceSidebarWorkspace } from "@kiln/ui/porcelain/blocks";
import { PlannerCalendar, type PlannerEvent, type PlannerTodo, type PlannerTodoGroup } from "@kiln/ui/porcelain/blocks";
import { Building2, CircleDot, Code, Feather, Fingerprint, GitPullRequest, Palette, Receipt, Smartphone } from "lucide-react";
import { Badge } from "@kiln/ui/porcelain";
import { RecordsTable, type RecordsTableBulkAction, type RecordsTableColumn, type RecordsTableView } from "@kiln/ui/porcelain/blocks";
import { Archive, Plus, Trophy } from "lucide-react";

// Sample data is invented for the playground. Blocks take everything through props.

const usd = (v: number) => v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const days14 = ["Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3", "Dec 4", "Dec 5", "Dec 6", "Dec 7", "Dec 8", "Dec 9", "Dec 10"];

/* App shell ------------------------------------------------------------------------------------- */

const NAV: AppShellNavSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", icon: <House strokeWidth={1.5} />, href: "#home" },
      { id: "inbox", label: "Inbox", icon: <Inbox strokeWidth={1.5} />, href: "#inbox", badge: 3 },
      { id: "reports", label: "Reports", icon: <ChartColumn strokeWidth={1.5} />, href: "#reports" },
      { id: "customers", label: "Customers", icon: <Users strokeWidth={1.5} />, href: "#customers" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      { id: "spring-launch", label: "Spring launch", icon: <FolderKanban strokeWidth={1.5} />, href: "#spring-launch" },
      { id: "pricing-page", label: "Pricing page", icon: <FolderKanban strokeWidth={1.5} />, href: "#pricing-page" },
    ],
  },
];

const LABELS: Record<string, string> = { home: "Home", inbox: "Inbox", reports: "Reports", customers: "Customers", "spring-launch": "Spring launch", "pricing-page": "Pricing page" };

function AppShellDemo() {
  const [active, setActive] = useState("reports");
  return (
    <div className="h-[540px] overflow-hidden rounded-nested ring-1 ring-line-soft">
      <AppShell
        embedded
        brand={
          <>
            <span aria-hidden className="grid size-6 place-items-center rounded-chip bg-contrast text-caption font-semibold text-on-contrast">
              K
            </span>
            Kiln
          </>
        }
        nav={NAV}
        activeId={active}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive(item.id);
        }}
        search={{ placeholder: "Search" }}
        user={{ name: "Ada Okafor", detail: "ada@example.com" }}
        userAction={
          <IconButton aria-label="Settings" size="xs" variant="ghost">
            <Settings strokeWidth={1.5} />
          </IconButton>
        }
        breadcrumbs={[{ label: "Workspace", href: "#workspace" }, { label: LABELS[active] }]}
        actions={
          <>
            <Button size="sm" variant="secondary" leadingIcon={<Share2 strokeWidth={1.5} />}>
              Share
            </Button>
            <IconButton aria-label="More actions" size="sm" variant="ghost">
              <Ellipsis strokeWidth={1.5} />
            </IconButton>
          </>
        }
      >
        <h3 className="text-title font-medium leading-7 text-ink">{LABELS[active]}</h3>
        <p className="mt-1 max-w-prose text-body leading-6 text-ink-muted">
          The content area scrolls on its own while the header and sidebar stay put. Narrow the window below 768 px of shell width and
          the sidebar moves into a drawer behind the menu button.
        </p>
        <div className="mt-5 grid gap-3 @xl/shell:grid-cols-3">
          {["Revenue", "Orders", "Refunds"].map((name) => (
            <div key={name} className="h-28 rounded-nested bg-inset p-4 text-label text-ink-muted">
              {name}
            </div>
          ))}
        </div>
        <div className="mt-3 h-64 rounded-nested bg-inset" />
      </AppShell>
    </div>
  );
}

/* Approval with run history ---------------------------------------------------------------------- */

function ApprovalDemo() {
  return (
    <ApprovalWithHistory
      headingLevel={3}
      runLabel="Run #4182"
      runDetail="Started 10:41 AM by the billing agent"
      visibleSteps={3}
      steps={[
        { id: "s1", title: "Read support ticket 8841", detail: "Customer reports two charges for one order", time: "10:41 AM" },
        { id: "s2", title: "Looked up order #10482", detail: "payments.lookup returned two settled charges", time: "10:42 AM" },
        { id: "s3", title: "Tried to void the second charge", detail: "It had already settled, so it can't be voided", time: "10:42 AM", status: "failed" },
        { id: "s4", title: "Checked the refund policy", detail: "Duplicate charges are refunded in full", time: "10:43 AM" },
        { id: "s5", title: "Notify the account manager", detail: "Not needed for refunds under $5,000", time: "10:43 AM", status: "skipped" },
      ]}
      request={{
        overline: "Billing agent · Ledger",
        title: "Refund $1,240.00 to Harbor & Pine",
        description: "Order #10482 was charged twice on Dec 8. The agent wants to refund the second charge.",
        risk: "high",
        warning: "Refunds can't be reversed once sent.",
        expiry: "Expires in 9 min",
        details: [
          { label: "Tool", value: "payments.refund", mono: true },
          { label: "Amount", value: "$1,240.00" },
          { label: "Charge", value: "ch_3PqL…9xT", mono: true },
        ],
        allowAlways: true,
      }}
    />
  );
}

/* Sales KPI row -------------------------------------------------------------------------------- */

const KPIS: SalesKpi[] = [
  {
    id: "revenue",
    label: "Revenue",
    value: 184_320,
    format: usd,
    delta: 12.4,
    comparison: "vs last 14 days",
    data: [11.2, 12.1, 11.8, 12.9, 13.4, 12.6, 13.1, 13.8, 14.2, 13.6, 14.9, 15.3, 14.7, 15.8].map((v) => v * 1000),
    previous: [10.8, 11.1, 10.9, 11.4, 11.9, 11.2, 11.8, 12.1, 12.4, 11.9, 12.7, 12.6, 12.3, 12.9].map((v) => v * 1000),
    labels: days14,
  },
  {
    id: "orders",
    label: "Orders",
    value: 2_418,
    delta: 6.1,
    comparison: "vs last 14 days",
    data: [158, 166, 161, 172, 175, 168, 171, 177, 181, 174, 186, 190, 183, 196],
    previous: [151, 156, 152, 160, 164, 158, 163, 166, 169, 162, 171, 170, 168, 174],
    labels: days14,
  },
  {
    id: "conversion",
    label: "Conversion rate",
    value: 3.2,
    format: (v) => `${v.toFixed(1)}%`,
    delta: -0.4,
    deltaLabel: "0.4 pts",
    comparison: "vs last 14 days",
    data: [3.5, 3.4, 3.4, 3.3, 3.3, 3.2, 3.3, 3.2, 3.1, 3.2, 3.1, 3.2, 3.1, 3.2],
    previous: [3.6, 3.6, 3.5, 3.6, 3.7, 3.6, 3.6, 3.5, 3.6, 3.6, 3.7, 3.6, 3.6, 3.6],
    labels: days14,
  },
  {
    id: "aov",
    label: "Average order",
    value: 76.23,
    format: (v) => v.toLocaleString("en-US", { style: "currency", currency: "USD" }),
    delta: 5.9,
    comparison: "vs last 14 days",
    data: [70.9, 72.9, 73.3, 75, 76.6, 75, 76.6, 78, 78.5, 78.2, 80.1, 80.5, 80.3, 80.6],
    previous: [71.5, 71.2, 71.7, 71.3, 72.6, 70.9, 72.4, 72.9, 73.4, 73.5, 74.3, 74.1, 73.2, 74.1],
    labels: days14,
  },
];

/* Sales today ------------------------------------------------------------------------------------ */

const YESTERDAY = [210, 140, 90, 70, 60, 110, 260, 520, 840, 1120, 1310, 1420, 1580, 1490, 1360, 1290, 1340, 1450, 1620, 1710, 1530, 1120, 760, 420];
const TODAY = [240, 150, 110, 60, 80, 130, 300, 610, 910, 1260, 1390, 1510, 1690, 1580, 920];

/* Sign in and sign up ---------------------------------------------------------------------------- */

const authPause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function FieldnoteBrand() {
  return (
    <>
      <span aria-hidden className="grid size-7 place-items-center rounded-chip bg-contrast text-on-contrast">
        <Feather size={15} strokeWidth={2} />
      </span>
      Fieldnote
    </>
  );
}

const SIGN_IN_PROVIDERS: SignInProvider[] = [
  { id: "sso", name: "SSO", icon: <Building2 size={16} strokeWidth={1.75} /> },
  { id: "passkey", name: "Passkey", icon: <Fingerprint size={16} strokeWidth={1.75} /> },
];

function SignInDemo() {
  const [user, setUser] = useState<string | null>(null);
  if (user) {
    return (
      <div className="grid min-h-[600px] place-items-center rounded-panel-lg bg-panel p-6 text-center shadow-resting">
        <div>
          <p className="text-body-lg font-semibold leading-6 text-ink">Signed in as {user}</p>
          <p className="mt-1 text-label leading-5 text-ink-muted">Any password of 8 or more characters works in this demo.</p>
          <Button className="mt-4" variant="secondary" size="sm" onClick={() => setUser(null)}>
            Sign out
          </Button>
        </div>
      </div>
    );
  }
  return (
    <SignIn
      layout="split"
      headingLevel={3}
      title="Sign in to Fieldnote"
      description="Welcome back. Enter your details to continue."
      brand={<FieldnoteBrand />}
      action={
        <a href="#sign-up" className="rounded-chip text-label font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal">
          Create account
        </a>
      }
      providers={SIGN_IN_PROVIDERS}
      forgotPasswordHref="#reset"
      artCaption={
        <>
          <p className="text-pretty">“We moved our whole research team over in an afternoon. Notes, tags and all.”</p>
          <p className="mt-2 text-caption text-ink-muted">Jonah Weiss, Head of research at Northwind</p>
        </>
      }
      onSubmit={async ({ email, password }) => {
        await authPause(900);
        if (password.length < 8) throw new Error("That email and password don't match. Try again or reset your password.");
        setUser(email);
      }}
    />
  );
}

const SIGN_UP_PLANS: SignUpPlan[] = [
  { value: "free", label: "Free", description: "Up to 3 projects and 5 members", price: "$0" },
  { value: "team", label: "Team", description: "Unlimited projects and shared views", price: "$12 / seat" },
  { value: "business", label: "Business", description: "SSO, audit log and priority support", price: "$24 / seat" },
];

function SignUpDemo() {
  return (
    <SignUp
      headingLevel={3}
      title="Create your Fieldnote account"
      brand={<FieldnoteBrand />}
      domain="fieldnote.app"
      plans={SIGN_UP_PLANS}
      defaultValues={{ plan: "team" }}
      onStepSubmit={(step) => (step === "account" ? authPause(700) : undefined)}
      onComplete={() => authPause(900)}
      continueHref="#workspace"
    />
  );
}

/* Appearance settings ---------------------------------------------------------------------------- */

const APPEARANCE_SWATCHES: AppearanceSwatch[] = [
  { value: "#2C68F6", label: "Blue" },
  { value: "#6E56CF", label: "Violet" },
  { value: "#D6406A", label: "Rose" },
  { value: "#D9692B", label: "Orange" },
  { value: "#24965E", label: "Green" },
  { value: "#2B2F36", label: "Graphite" },
];

const APPEARANCE_TOGGLES: AppearanceToggle[] = [
  { id: "sidebar", label: "Open with the sidebar showing", description: "Every page starts with the navigation visible." },
  { id: "avatars", label: "Show teammates' avatars", description: "In lists, tables and comment threads." },
  { id: "motion", label: "Reduce interface motion", description: "Swap slides and springs for quick fades." },
];

const APPEARANCE_START: AppearanceSettingsValue = {
  logo: null,
  brandColor: "#2C68F6",
  theme: "system",
  density: "comfortable",
  toggles: { sidebar: true, avatars: true, motion: false },
};

function AppearanceSettingsDemo() {
  return (
    <AppearanceSettings
      headingLevel={3}
      description="How Fieldnote looks for everyone in Northwind Studio."
      defaultValue={APPEARANCE_START}
      swatches={APPEARANCE_SWATCHES}
      toggles={APPEARANCE_TOGGLES}
      onSave={() => authPause(800)}
    />
  );
}

/* Workspace sidebar ------------------------------------------------------------------------------- */

const WORKSPACES: WorkspaceSidebarWorkspace[] = [
  { id: "northwind", name: "Northwind Studio", detail: "Team plan · 12 members" },
  { id: "fieldnote", name: "Fieldnote Labs", detail: "Free plan · 3 members" },
  { id: "harbor", name: "Harbor & Pine", detail: "Business plan · 41 members" },
];

const WORKSPACE_SECTIONS: WorkspaceSidebarSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", icon: <House strokeWidth={1.5} />, href: "#home" },
      { id: "inbox", label: "Inbox", icon: <Inbox strokeWidth={1.5} />, href: "#inbox", badge: 4 },
      { id: "my-issues", label: "My issues", icon: <CircleDot strokeWidth={1.5} />, href: "#my-issues" },
      { id: "reviews", label: "Reviews", icon: <GitPullRequest strokeWidth={1.5} />, href: "#reviews", badge: "New" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    addLabel: "New project",
    items: [
      {
        id: "website",
        label: "Website refresh",
        icon: <FolderKanban strokeWidth={1.5} />,
        children: [
          { id: "website-roadmap", label: "Roadmap", href: "#website-roadmap" },
          { id: "website-backlog", label: "Backlog", href: "#website-backlog", badge: 12 },
          { id: "website-specs", label: "Specs", href: "#website-specs" },
        ],
      },
      {
        id: "mobile",
        label: "Mobile app",
        icon: <Smartphone strokeWidth={1.5} />,
        children: [
          { id: "mobile-board", label: "Board", href: "#mobile-board" },
          { id: "mobile-releases", label: "Releases", href: "#mobile-releases", badge: 2 },
        ],
      },
      { id: "billing", label: "Billing v2", icon: <Receipt strokeWidth={1.5} />, href: "#billing" },
    ],
  },
  {
    id: "teams",
    label: "Teams",
    items: [
      {
        id: "design",
        label: "Design",
        icon: <Palette strokeWidth={1.5} />,
        children: [
          { id: "design-critiques", label: "Critiques", href: "#design-critiques" },
          { id: "design-system", label: "Design system", href: "#design-system" },
        ],
      },
      { id: "engineering", label: "Engineering", icon: <Code strokeWidth={1.5} />, href: "#engineering" },
    ],
  },
];

function WorkspaceSidebarDemo() {
  const [sections, setSections] = useState(WORKSPACE_SECTIONS);
  const [active, setActive] = useState({ id: "website-roadmap", label: "Roadmap" });
  return (
    <div className="flex h-[620px] gap-3 rounded-nested bg-page p-2 ring-1 ring-line-soft">
      <WorkspaceSidebar
        headingLevel={3}
        workspaces={WORKSPACES}
        defaultWorkspaceId="northwind"
        sections={sections}
        activeId={active.id}
        onNavigate={(item, event) => {
          event.preventDefault();
          setActive({ id: item.id, label: item.label });
        }}
        onItemCreate={(sectionId, label) =>
          setSections((list) =>
            list.map((section) =>
              section.id === sectionId
                ? { ...section, items: [...section.items, { id: `${sectionId}-${Date.now()}`, label, icon: <FolderKanban strokeWidth={1.5} />, href: "#new" }] }
                : section,
            ),
          )
        }
        user={{ name: "Mira Chen", detail: "mira@example.com" }}
        userAction={
          <IconButton aria-label="Account settings" size="xs" variant="ghost">
            <Settings strokeWidth={1.5} />
          </IconButton>
        }
      />
      <div className="hidden min-w-0 flex-1 flex-col gap-3 p-4 sm:flex">
        <p className="text-title font-medium leading-7 text-ink">{active.label}</p>
        <p className="max-w-prose text-body leading-6 text-ink-muted">Press / to search the sidebar. Every item filters, groups included, and the matches open.</p>
        <div className="mt-2 h-40 rounded-nested bg-inset" />
        <div className="h-24 rounded-nested bg-inset" />
      </div>
    </div>
  );
}

/* Planner calendar -------------------------------------------------------------------------------- */

// The sample week is the current one, so the now-line and the next-up card have something to show.
const PLANNER_MONDAY = (() => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
})();
const plannerAt = (day: number, hour: number, minute = 0) => new Date(PLANNER_MONDAY.getFullYear(), PLANNER_MONDAY.getMonth(), PLANNER_MONDAY.getDate() + day, hour, minute);
const plannerSoon = (() => {
  const start = new Date(Math.ceil((Date.now() + 20 * 60_000) / (15 * 60_000)) * 15 * 60_000);
  return { start, end: new Date(+start + 30 * 60_000) };
})();

const PLANNER_PEOPLE = {
  mira: { id: "mira", name: "Mira Chen" },
  tomas: { id: "tomas", name: "Tomás Reyes" },
  priya: { id: "priya", name: "Priya Nair" },
  jonah: { id: "jonah", name: "Jonah Weiss" },
  lena: { id: "lena", name: "Lena Park" },
};

const PLANNER_EVENTS: PlannerEvent[] = [
  ...[0, 1, 2, 3, 4].map(
    (day): PlannerEvent => ({
      id: `standup-${day}`,
      title: "Team stand-up",
      start: plannerAt(day, 9, 30),
      end: plannerAt(day, 9, 45),
      color: "accent",
      meetingUrl: "https://meet.example.com/standup",
      people: [PLANNER_PEOPLE.mira, PLANNER_PEOPLE.tomas, PLANNER_PEOPLE.priya],
      replies: { tomas: "yes", priya: "yes" },
      rsvp: "yes",
    }),
  ),
  {
    id: "roadmap",
    title: "Q1 roadmap review",
    start: plannerAt(0, 11),
    end: plannerAt(0, 12, 30),
    color: "violet",
    location: "Studio, room 2",
    description: "Agree the three bets for Q1 and who leads each. Bring one slide per bet.",
    people: [PLANNER_PEOPLE.lena, PLANNER_PEOPLE.mira, PLANNER_PEOPLE.jonah, PLANNER_PEOPLE.priya],
    replies: { mira: "yes", jonah: "maybe" },
  },
  { id: "lunch", title: "Lunch with Harbor & Pine", start: plannerAt(1, 12, 30), end: plannerAt(1, 13, 30), color: "amber", location: "Café Lumen, Pier St." },
  {
    id: "critique",
    title: "Design critique",
    start: plannerAt(1, 14),
    end: plannerAt(1, 15),
    color: "green",
    meetingUrl: "https://meet.example.com/critique",
    people: [PLANNER_PEOPLE.priya, PLANNER_PEOPLE.mira, PLANNER_PEOPLE.lena],
    replies: { mira: "yes", lena: "no" },
  },
  { id: "focus-tue", title: "Focus: pricing copy", start: plannerAt(1, 14, 30), end: plannerAt(1, 16, 30) },
  {
    id: "interview",
    title: "Interview: product designer",
    start: plannerAt(2, 10, 30),
    end: plannerAt(2, 11, 30),
    color: "violet",
    location: "Video call",
    meetingUrl: "https://meet.example.com/interview",
    people: [PLANNER_PEOPLE.jonah, PLANNER_PEOPLE.mira],
    replies: { mira: "yes" },
  },
  { id: "one-on-one", title: "1:1 with Tomás", start: plannerAt(2, 15), end: plannerAt(2, 15, 30), color: "accent", people: [PLANNER_PEOPLE.mira, PLANNER_PEOPLE.tomas] },
  { id: "demo-day", title: "Sprint demo", start: plannerAt(3, 16), end: plannerAt(3, 17), color: "green", location: "Studio, main room", description: "Ten minutes per team. Recordings go in the shared folder." },
  { id: "focus-thu", title: "Focus: onboarding flow", start: plannerAt(3, 9, 45), end: plannerAt(3, 12) },
  { id: "retro", title: "Retro", start: plannerAt(4, 15, 30), end: plannerAt(4, 16, 15), color: "accent", meetingUrl: "https://meet.example.com/retro" },
  { id: "climb", title: "Climbing", start: plannerAt(5, 10), end: plannerAt(5, 12), color: "amber", location: "Boulder Barn" },
  {
    id: "pairing",
    title: "Pairing: billing export",
    ...plannerSoon,
    color: "red",
    meetingUrl: "https://meet.example.com/pairing",
    people: [PLANNER_PEOPLE.tomas, PLANNER_PEOPLE.mira],
    replies: { mira: "maybe" },
  },
];

const PLANNER_TODO_GROUPS: PlannerTodoGroup[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "later", label: "Later", defaultClosed: true },
];

const PLANNER_TODOS: PlannerTodo[] = [
  { id: "t1", label: "Send the Q1 bets deck", done: false, group: "today" },
  { id: "t2", label: "Review Priya's onboarding draft", done: true, group: "today" },
  { id: "t3", label: "Book the room for sprint demo", done: false, group: "today" },
  { id: "t4", label: "Write the pricing page copy", done: false, group: "week" },
  { id: "t5", label: "Reply to Harbor & Pine", done: false, group: "week" },
  { id: "t6", label: "Plan the offsite agenda", done: false, group: "later" },
];

function PlannerCalendarDemo() {
  const [events, setEvents] = useState(PLANNER_EVENTS);
  const [todos, setTodos] = useState(PLANNER_TODOS);
  return (
    <div className="h-[720px]">
      <PlannerCalendar
        title="Studio planner"
        headingLevel={3}
        events={events}
        todos={todos}
        todoGroups={PLANNER_TODO_GROUPS}
        onTodoToggle={(id, done) => setTodos((list) => list.map((todo) => (todo.id === id ? { ...todo, done } : todo)))}
        onTodoCreate={(group, label) => setTodos((list) => [...list, { id: `todo-${Date.now()}`, label, done: false, group }])}
        onSlotSelect={(slot) => setEvents((list) => [...list, { id: `event-${+slot.start}`, title: "New event", ...slot, color: "green" }])}
        onRsvp={(event, rsvp) => setEvents((list) => list.map((e) => (e.id === event.id ? { ...e, rsvp } : e)))}
        onEventDelete={(event) => setEvents((list) => list.filter((e) => e.id !== event.id))}
      />
    </div>
  );
}

/* The demos ---------------------------------------------------------------------------------------- */

/* Block parts ---------------------------------------------------------------------------------- */

const SIGNUPS = [72, 75, 71, 80, 84, 79, 88, 86, 91, 95, 90, 98, 101, 104];

/* Chat panel ------------------------------------------------------------------------------------ */

// A scripted assistant stands in for a model: it thinks for a moment, then streams a canned reply. In an app, the
// messages and status come from your chat hook (useChat or similar) and ChatPanel only draws them.

const CHAT_MODELS: PromptInputModel[] = [
  { value: "swift", label: "Swift", description: "Fast answers for everyday questions" },
  { value: "deep", label: "Deep", description: "Slower; reasons through hard problems" },
];

const CHAT_SUGGESTIONS: ChatPanelSuggestion[] = [
  { prompt: "Summarize this week's signups", description: "Trends and the biggest changes", icon: <ChartLine /> },
  { prompt: "Draft a renewal email for Northwind", description: "Friendly, under 120 words", icon: <Mail /> },
  { prompt: "When is the next billing run?", description: "Dates and what it includes", icon: <CalendarClock /> },
];

const CHAT_REPLIES: Record<string, { thought: string; text: string }> = {
  "Summarize this week's signups": {
    thought: "Signups: 612 this week against 540 last week.\nThe jump is on Tuesday and Wednesday, right after the pricing page update.",
    text: "Signups rose **13%** this week: 612 against 540.\n\n- Tuesday and Wednesday did most of it, after the pricing page update\n- Team plan trials doubled, from 38 to 77\n- Mobile signups dipped slightly, to 21%\n\nWant a chart of the daily numbers?",
  },
  "Draft a renewal email for Northwind": {
    thought: "Northwind renews on January 4 on the Business plan.\nKeep it short and mention the new audit log they asked about.",
    text: "Here's a draft:\n\nHi Priya,\n\nYour Business plan renews on **January 4**. Nothing changes on your side, and the audit log your team asked for is now live under Settings → Security.\n\nIf you'd like to adjust seats before the renewal, just reply here.\n\nThanks,\nSam",
  },
};
const CHAT_FALLBACK = {
  thought: "The next billing run is on the first of the month.\nIt covers renewals plus any seat changes since the last run.",
  text: "The next billing run is on **January 1**. It charges:\n\n1. Plan renewals due that day\n2. Seats added since December 1, prorated\n3. Usage over the included `API` quota\n\nInvoices go out by email within the hour.",
};

function chatTime() {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function ChatPanelDemo() {
  const [messages, setMessages] = useState<ChatPanelMessage[]>([]);
  const [status, setStatus] = useState<PromptInputStatus>("ready");
  const timers = useRef<number[]>([]);
  const replyId = useRef<string | null>(null);
  const count = useRef(0);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);
  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
  const patch = (id: string, change: Partial<ChatPanelMessage>) => setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...change } : m)));

  const reply = (prompt: string, replaceId?: string) => {
    const { thought, text } = CHAT_REPLIES[prompt] ?? CHAT_FALLBACK;
    const id = replaceId ?? `a${++count.current}`;
    replyId.current = id;
    setStatus("submitted");
    later(500, () => {
      const message: ChatPanelMessage = { id, from: "assistant", text: "", status: "streaming", time: chatTime(), reasoning: { text: thought, status: "thinking" } };
      setMessages((list) => (replaceId ? list.map((m) => (m.id === id ? message : m)) : [...list, message]));
      setStatus("streaming");
    });
    later(2100, () => patch(id, { reasoning: { text: thought, status: "done", duration: 2 } }));
    let at = 0;
    const step = () => {
      at = Math.min(text.length, at + 4 + Math.floor(Math.random() * 6));
      const done = at >= text.length;
      patch(id, { text: text.slice(0, at), status: done ? "done" : "streaming" });
      if (done) setStatus("ready");
      else later(40, step);
    };
    later(2200, step);
  };

  return (
    <div className="h-[600px] w-full">
      <ChatPanel
        className="h-full"
        title="Workspace assistant"
        messages={messages}
        status={status}
        models={CHAT_MODELS}
        defaultModel="swift"
        suggestions={CHAT_SUGGESTIONS}
        emptyDescription="Ask about your customers, billing or signups. Answers use this workspace's data."
        placeholder="Ask anything about your workspace…"
        footnote="Answers can be wrong. Check important numbers."
        onSend={(text, attachments) => {
          const prompt = text || "What's in these files?";
          setMessages((list) => [...list, { id: `u${++count.current}`, from: "user", text: prompt, time: chatTime(), attachments }]);
          reply(prompt);
        }}
        onStop={() => {
          clear();
          const id = replyId.current;
          setMessages((list) =>
            list.map((m) =>
              m.id === id ? { ...m, status: m.status === "streaming" ? "stopped" : m.status, reasoning: m.reasoning && { ...m.reasoning, status: "done" } } : m,
            ),
          );
          setStatus("ready");
        }}
        onRegenerate={(id) => {
          const index = messages.findIndex((m) => m.id === id);
          const asked = messages.slice(0, index).findLast((m) => m.from === "user");
          clear();
          reply(asked?.text ?? "", id);
        }}
        onFeedback={(id, feedback: MessageFeedback) => patch(id, { feedback })}
        onNewChat={() => {
          clear();
          setMessages([]);
          setStatus("ready");
        }}
      />
    </div>
  );
}

/* Records table --------------------------------------------------------------------------------- */

interface Deal {
  id: string;
  name: string;
  company: string;
  stage: "lead" | "qualified" | "proposal" | "won" | "lost";
  owner: string;
  value: number;
  /** ISO date */
  closes: string;
}

const DEALS: Deal[] = [
  { id: "d-101", name: "Annual renewal", company: "Brightwell Studio", stage: "proposal", owner: "Mara Okafor", value: 24000, closes: "2026-12-18" },
  { id: "d-102", name: "Team plan, 40 seats", company: "Quillbase", stage: "qualified", owner: "Tomas Lindqvist", value: 18400, closes: "2027-01-09" },
  { id: "d-103", name: "Pilot for support team", company: "Tidewater Clinic", stage: "lead", owner: "Priya Raman", value: 6000, closes: "2027-02-01" },
  { id: "d-104", name: "Data export add-on", company: "Marlow Analytics", stage: "won", owner: "Mara Okafor", value: 9600, closes: "2026-11-28" },
  { id: "d-105", name: "Enterprise upgrade", company: "Ferncrest Supply", stage: "proposal", owner: "Jonah Weiss", value: 52000, closes: "2026-12-22" },
  { id: "d-106", name: "Second workspace", company: "Northfield Cycles", stage: "won", owner: "Priya Raman", value: 7200, closes: "2026-12-02" },
  { id: "d-107", name: "Agency partnership", company: "Alder & Finch", stage: "lost", owner: "Tomas Lindqvist", value: 15000, closes: "2026-11-20" },
  { id: "d-108", name: "SSO and audit log", company: "Harbour Row Bakery", stage: "qualified", owner: "Jonah Weiss", value: 4800, closes: "2027-01-15" },
  { id: "d-109", name: "Three-year commit", company: "Okafor & Lindqvist", stage: "proposal", owner: "Mara Okafor", value: 61000, closes: "2026-12-30" },
  { id: "d-110", name: "Onboarding package", company: "Quillbase", stage: "won", owner: "Tomas Lindqvist", value: 3500, closes: "2026-12-05" },
  { id: "d-111", name: "Usage overage plan", company: "Marlow Analytics", stage: "lead", owner: "Jonah Weiss", value: 11200, closes: "2027-02-12" },
  { id: "d-112", name: "Regional rollout", company: "Tidewater Clinic", stage: "qualified", owner: "Priya Raman", value: 27500, closes: "2027-01-22" },
  { id: "d-113", name: "API access tier", company: "Northfield Cycles", stage: "lost", owner: "Mara Okafor", value: 8400, closes: "2026-11-14" },
  { id: "d-114", name: "Holiday campaign seats", company: "Brightwell Studio", stage: "won", owner: "Jonah Weiss", value: 5200, closes: "2026-12-08" },
];

const DEAL_STAGES = {
  lead: { label: "Lead", tone: "neutral" },
  qualified: { label: "Qualified", tone: "accent" },
  proposal: { label: "Proposal", tone: "warning" },
  won: { label: "Won", tone: "success" },
  lost: { label: "Lost", tone: "danger" },
} as const;

const closeDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const DEAL_COLUMNS: RecordsTableColumn<Deal>[] = [
  { key: "name", header: "Deal", sortable: true },
  { key: "company", header: "Company", sortable: true, hideBelow: 560 },
  {
    key: "stage",
    header: "Stage",
    width: 128,
    hideBelow: 480,
    text: (deal) => DEAL_STAGES[deal.stage].label,
    cell: (deal) => (
      <Badge tone={DEAL_STAGES[deal.stage].tone} size="sm">
        {DEAL_STAGES[deal.stage].label}
      </Badge>
    ),
    filter: {
      options: (Object.keys(DEAL_STAGES) as Deal["stage"][]).map((stage) => ({ value: stage, label: DEAL_STAGES[stage].label })),
      value: (deal) => deal.stage,
    },
  },
  {
    key: "owner",
    header: "Owner",
    hideBelow: 760,
    filter: {
      options: ["Jonah Weiss", "Mara Okafor", "Priya Raman", "Tomas Lindqvist"].map((name) => ({ value: name, label: name })),
      value: (deal) => deal.owner,
    },
  },
  { key: "closes", header: "Close date", sortable: true, width: 136, hideBelow: 640, cell: (deal) => closeDate.format(new Date(`${deal.closes}T12:00`)) },
  { key: "value", header: "Value", sortable: true, numeric: true, width: 112, cell: (deal) => usd(deal.value) },
];

const DEAL_VIEWS: RecordsTableView[] = [
  { id: "all", label: "All deals" },
  { id: "open", label: "Open", filters: { stage: ["lead", "qualified", "proposal"] }, sort: { key: "closes", direction: "asc" } },
  { id: "won", label: "Won", filters: { stage: ["won"] }, sort: { key: "value", direction: "desc" } },
];

function RecordsTableDemo() {
  const [deals, setDeals] = useState(DEALS);
  const actions: RecordsTableBulkAction[] = [
    {
      id: "won",
      label: "Mark won",
      icon: <Trophy aria-hidden strokeWidth={1.75} />,
      onSelect: (ids) => setDeals((all) => all.map((d) => (ids.includes(d.id) ? { ...d, stage: "won" } : d))),
    },
    {
      id: "archive",
      label: "Archive",
      icon: <Archive aria-hidden strokeWidth={1.75} />,
      tone: "critical",
      onSelect: (ids) => setDeals((all) => all.filter((d) => !ids.includes(d.id))),
    },
  ];

  return (
    <RecordsTable
      title="Deals"
      description="Q4 pipeline"
      action={
        <Button size="sm" variant="secondary" leadingIcon={<Plus aria-hidden strokeWidth={1.75} />}>
          New deal
        </Button>
      }
      rows={deals}
      columns={DEAL_COLUMNS}
      views={DEAL_VIEWS}
      quickFilter="stage"
      searchPlaceholder="Search deals"
      bulkActions={actions}
      itemLabel={{ one: "deal", other: "deals" }}
      exportName="deals"
      pageSize={6}
      minWidth={320}
    />
  );
}

export const blocksDemos: Demo[] = [
  {
    slug: "app-shell",
    name: "App shell",
    category: "blocks",
    origin: "original",
    summary: "Sidebar with search, sections of links and the signed-in person; a breadcrumb header with actions; a content area that scrolls.",
    keywords: ["layout", "sidebar", "navigation", "dashboard shell", "app frame", "breadcrumbs", "responsive drawer", "admin layout"],
    span: "full",
    render: () => <AppShellDemo />,
  },
  {
    slug: "approval-with-history",
    name: "Approval with run history",
    category: "blocks",
    origin: "original",
    summary: "An agent's request for permission next to the steps its run took. The decision is written into the history.",
    keywords: ["agent run", "approval", "run log", "timeline", "audit trail", "human in the loop", "steps"],
    span: "full",
    render: () => <ApprovalDemo />,
  },
  {
    slug: "sales-kpi-row",
    name: "Sales KPI row",
    category: "blocks",
    origin: "original",
    summary: "Four headline numbers, each with a trend line and its change against the last period. Four, two or one across by the row's width.",
    keywords: ["KPIs", "metrics", "stat cards", "dashboard header", "sales numbers", "trends", "revenue"],
    span: "full",
    render: () => <SalesKpiRow title="Sales" description="Last 14 days" headingLevel={3} metrics={KPIS} />,
  },
  {
    slug: "customer-summary",
    name: "Customer summary",
    category: "blocks",
    origin: "original",
    summary: "Customers, repeat rate and average order over the top customers ranked by spend.",
    keywords: ["customers", "top customers", "repeat rate", "average order value", "ecommerce analytics", "ranking"],
    span: "normal",
    render: () => (
      <CustomerSummary
        headingLevel={3}
        description="Last 30 days, vs the 30 before"
        customers={1_284}
        customersDelta={8.2}
        repeatRate={0.38}
        repeatRateDelta={2.4}
        averageOrder={86.4}
        averageOrderDelta={-1.8}
        top={[
          { id: "c1", name: "Harbor & Pine", orders: 42, spend: 48_210 },
          { id: "c2", name: "Okafor Studio", orders: 31, spend: 36_940 },
          { id: "c3", name: "Lumen Bakery", orders: 58, spend: 29_115 },
          { id: "c4", name: "Teodora Ilić", orders: 12, spend: 18_402 },
          { id: "c5", name: "Fieldnote Supply", orders: 19, spend: 15_770 },
          { id: "c6", name: "Marlow & Co.", orders: 9, spend: 9_880 },
        ]}
      />
    ),
  },
  {
    slug: "sales-today",
    name: "Sales today",
    category: "blocks",
    origin: "original",
    summary: "Today's running total and change so far, over hourly sales drawn inside yesterday's.",
    keywords: ["today's sales", "hourly chart", "intraday", "compare to yesterday", "live sales", "revenue"],
    span: "normal",
    render: () => <SalesToday headingLevel={3} today={TODAY} yesterday={YESTERDAY} orders={214} />,
  },
  {
    slug: "profit-and-loss",
    name: "Profit and loss",
    category: "blocks",
    origin: "original",
    summary: "Net sales, costs, profit and margin with trends, over month-by-month net sales against costs.",
    keywords: ["P&L", "finance dashboard", "revenue and costs", "margin", "profit", "monthly chart"],
    span: "full",
    render: () => (
      <ProfitAndLoss
        headingLevel={3}
        months={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]}
        revenue={[142_000, 151_500, 148_200, 163_900, 171_400, 184_300]}
        costs={[104_300, 108_900, 110_200, 114_600, 117_800, 121_500]}
      />
    ),
  },
  {
    slug: "prompt-cache",
    name: "Prompt cache",
    category: "blocks",
    origin: "original",
    summary: "This month's net savings from prompt caching, the requests and input tokens it served, and the reads and writes behind it.",
    keywords: ["LLM costs", "token usage", "prompt caching", "AI spend", "savings", "cache hit rate"],
    span: "normal",
    render: () => (
      <PromptCache
        headingLevel={3}
        period="December, month to date"
        savedOnReads={1_512.2}
        writeCost={227.7}
        previousNet={1_088.4}
        comparison="vs November"
        requests={{ total: 67_900, cached: 48_210 }}
        inputTokens={{ total: 2_210_000_000, cached: 1_904_000_000, written: 214_000_000 }}
        daily={[31, 38, 36, 44, 47, 42, 51, 55, 49, 58]}
      />
    ),
  },
  {
    slug: "error-budget",
    name: "Error budget",
    category: "blocks",
    origin: "original",
    summary: "A 30-day SLO's budget: what's left, what went before today and today, and the burn rate over a few windows.",
    keywords: ["SLO", "SRE", "reliability", "uptime", "burn rate", "error budget", "observability"],
    span: "normal",
    render: () => (
      <ErrorBudget
        headingLevel={3}
        service="Checkout API · availability"
        objective={0.999}
        usedBeforeToday={0.36}
        usedToday={0.06}
        burnRates={[
          { window: "1 hour", rate: 0.8, threshold: 14.4 },
          { window: "6 hours", rate: 2.1, threshold: 6 },
          { window: "3 days", rate: 1.2, threshold: 1 },
        ]}
      />
    ),
  },
  {
    slug: "build-health",
    name: "Build health",
    category: "blocks",
    origin: "original",
    summary: "How often CI goes green on the first try, as a week of daily columns against a target, with re-runs and median run time.",
    keywords: ["CI", "pipeline", "pass rate", "flaky builds", "build times", "devops dashboard"],
    span: "normal",
    render: () => (
      <BuildHealth
        headingLevel={3}
        scope="main · last 7 days"
        target={0.9}
        days={[
          { label: "Thu", rate: 0.93, runs: 48 },
          { label: "Fri", rate: 0.88, runs: 52 },
          { label: "Sat", rate: 0.96, runs: 11 },
          { label: "Sun", rate: 1, runs: 6 },
          { label: "Mon", rate: 0.81, runs: 64 },
          { label: "Tue", rate: 0.86, runs: 58 },
          { label: "Wed", rate: 0.91, runs: 61 },
        ]}
        reruns={38}
        rerunsDelta={-12}
        medianSeconds={402}
        medianDelta={4.3}
      />
    ),
  },
  {
    slug: "data-tests",
    name: "Data tests",
    category: "blocks",
    origin: "original",
    summary: "Last night's data tests: how many failed of how many ran, and each failing test with its model and failed rows.",
    keywords: ["data quality", "dbt tests", "failing tests", "data pipeline", "warehouse checks", "data observability"],
    span: "normal",
    render: () => (
      <DataTests
        headingLevel={3}
        ranAt="Last night, 2:00 AM"
        durationSeconds={1_284}
        total={312}
        visible={4}
        failing={[
          { id: "t1", name: "not_null_orders_customer_id", model: "orders", rows: 17, href: "#t1" },
          { id: "t2", name: "unique_payments_payment_id", model: "payments", rows: 4, href: "#t2" },
          { id: "t3", name: "accepted_values_orders_status", model: "orders", rows: 212, href: "#t3" },
          { id: "t4", name: "freshness_events_loaded_at", model: "raw_events", rows: 1, severity: "warn", href: "#t4" },
          { id: "t5", name: "relationships_refunds_order_id", model: "refunds", rows: 3, href: "#t5" },
          { id: "t6", name: "row_count_sessions_daily", model: "sessions_daily", rows: 1, severity: "warn", href: "#t6" },
        ]}
      />
    ),
  },
  {
    slug: "parts",
    name: "Block parts",
    category: "blocks",
    origin: "original",
    summary: "The pieces every block is built from, for making your own: Panel (a titled card), Delta (a signed change) and Sparkline (a small trend line).",
    keywords: ["card", "panel", "section card", "delta", "trend", "sparkline", "KPI tile", "dashboard card"],
    span: "normal",
    render: () => (
      <Panel level={3} title="Signups" description="Last 14 days" action={<Delta value={8.2} comparison="vs prior 14 days" />}>
        <div className="mt-4 flex items-end justify-between gap-4">
          <p className="text-display-sm font-semibold leading-9 tracking-[-0.02em] text-ink tabular-nums">1,284</p>
          <Sparkline values={SIGNUPS} width={140} height={40} label="Daily signups rose from 72 to 104 over 14 days" />
        </div>
      </Panel>
    ),
  },
  {
    slug: "chat-panel",
    name: "Chat panel",
    category: "blocks",
    origin: "original",
    summary: "A complete AI chat: a header with the model and New chat, suggested prompts when empty, the streaming conversation and the message box, as a sidebar or a full pane.",
    keywords: ["AI chat", "chatbot", "assistant panel", "copilot sidebar", "chat UI", "conversation", "ChatGPT style", "AI sidebar", "chat app"],
    span: "full",
    render: () => <ChatPanelDemo />,
  },
  {
    slug: "sign-in",
    name: "Sign in",
    category: "blocks",
    origin: "ported",
    summary: "A sign-in page with email and password, Remember me, Forgot password, provider buttons and an art panel beside the form.",
    keywords: ["login", "log in", "auth", "authentication", "login form", "sign in page", "SSO"],
    span: "full",
    render: () => <SignInDemo />,
  },
  {
    slug: "sign-up",
    name: "Sign up",
    category: "blocks",
    origin: "ported",
    summary: "A three-step sign-up: the account, the workspace and its URL, then a plan and teammate invites, with a progress rail and a summary.",
    keywords: ["register", "registration", "onboarding", "create account", "signup wizard", "multi-step form", "stepper"],
    span: "full",
    render: () => <SignUpDemo />,
  },
  {
    slug: "appearance-settings",
    name: "Appearance settings",
    category: "blocks",
    origin: "ported",
    summary: "A settings section for logo, brand colour, theme and density, with layout toggles and Save and Reset that follow unsaved changes.",
    keywords: ["settings page", "preferences", "theme picker", "dark mode setting", "branding", "customization", "color picker"],
    span: "full",
    render: () => <AppearanceSettingsDemo />,
  },
  {
    slug: "workspace-sidebar",
    name: "Workspace sidebar",
    category: "blocks",
    origin: "ported",
    summary: "An app sidebar with a workspace switcher, a search that filters every item (press /), folding groups and badges, that collapses to an icon rail.",
    keywords: ["sidebar", "side nav", "navigation", "nav menu", "team switcher", "collapsible sidebar", "tree nav"],
    span: "wide",
    render: () => <WorkspaceSidebarDemo />,
  },
  {
    slug: "planner-calendar",
    name: "Planner calendar",
    category: "blocks",
    origin: "ported",
    summary: "An event calendar with day, week and month views, a now-line, a next-up card, event cards and a to-do sidebar.",
    keywords: ["calendar", "scheduler", "week view", "agenda", "events", "planner", "google calendar", "month view"],
    span: "full",
    render: () => <PlannerCalendarDemo />,
  },
  {
    slug: "records-table",
    name: "Records table",
    category: "blocks",
    origin: "ported",
    summary: "A database-style table section with saved views as tabs, search, column filters, header sort, bulk actions on selected rows and CSV export.",
    keywords: ["records", "CRM table", "admin table", "saved views", "bulk actions", "export CSV", "data table page", "list view"],
    span: "full",
    render: () => <RecordsTableDemo />,
  },
];
