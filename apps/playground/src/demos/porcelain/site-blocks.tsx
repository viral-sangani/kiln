import { AnnouncementPill, AvatarStack, Badge, Button, CopyField, SegmentedControl } from "@kiln/ui/porcelain";
import {
  ContactSection,
  CtaSection,
  CtaSectionSteps,
  HeroSection,
  HeroSectionWindow,
  PageHeader,
  SiteFooter,
  SiteHeader,
  type ContactSectionChannel,
  type ContactSectionOffice,
  type CtaSectionVariant,
  type HeroSectionLogo,
  type HeroSectionVariant,
  type PageHeaderTab,
  type SiteFooterColumn,
  type SiteFooterLink,
  type SiteFooterVariant,
  type SiteHeaderItem,
  type SiteHeaderVariant,
} from "@kiln/ui/porcelain/blocks";
import {
  Archive,
  Bell,
  BellRing,
  BookOpen,
  CalendarDays,
  CalendarRange,
  Clock,
  FileText,
  Inbox,
  LifeBuoy,
  Link2,
  ListChecks,
  Mail,
  Megaphone,
  MessageCircle,
  Newspaper,
  NotebookPen,
  Phone,
  Plug,
  Plus,
  Rss,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";
import { useRef, useState } from "react";
import type { Demo } from "../types";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Site header ────────────────────────────────────────────────────────────────────────────────

const HEADER_ITEMS: SiteHeaderItem[] = [
  {
    value: "product",
    label: "Product",
    links: [
      { label: "Inbox", description: "Every request in one calm list", icon: <Inbox />, href: "/product/inbox" },
      { label: "Planner", description: "Drag the week into shape", icon: <CalendarRange />, href: "/product/planner" },
      { label: "Automations", description: "Hand off the busywork", icon: <Workflow />, href: "/product/automations" },
      { label: "Integrations", description: "Connect the tools you already use", icon: <Plug />, href: "/integrations" },
    ],
    feature: { title: "What's new in 3.2", description: "Recurring tasks and a faster inbox.", href: "/changelog/3-2" },
  },
  {
    value: "resources",
    label: "Resources",
    links: [
      { label: "Guides", description: "Set up a team in an afternoon", icon: <BookOpen />, href: "/guides" },
      { label: "Changelog", description: "Shipped this month", icon: <Newspaper />, href: "/changelog" },
      { label: "Help center", description: "Answers from the support team", icon: <LifeBuoy />, href: "/help" },
      { label: "Templates", description: "Plans other teams start from", icon: <ListChecks />, href: "/templates" },
    ],
  },
  { value: "customers", label: "Customers", href: "/customers" },
  { value: "pricing", label: "Pricing", href: "/pricing" },
];

const HEADER_VARIANTS = [
  { value: "mega", label: "Mega menu" },
  { value: "simple", label: "Simple" },
  { value: "centered", label: "Centered" },
];

function SiteHeaderDemo() {
  const [variant, setVariant] = useState<SiteHeaderVariant>("mega");
  const [section, setSection] = useState("pricing");
  const [opened, setOpened] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Header layout" size="sm" options={HEADER_VARIANTS} value={variant} onValueChange={(next) => setVariant(next as SiteHeaderVariant)} />
      <div ref={scroller} className="relative h-[440px] overflow-y-auto overflow-x-hidden rounded-panel bg-page shadow-[inset_0_0_0_1px_var(--kiln-line)]">
        <SiteHeader
          variant={variant}
          brand={{ name: "Fieldnote", href: "/", mark: <NotebookPen className="size-5" /> }}
          items={HEADER_ITEMS}
          value={section}
          onValueChange={setSection}
          onNavigate={(destination, event) => {
            event.preventDefault();
            setOpened(destination.label);
          }}
          secondaryAction={{ label: "Sign in", href: "/login" }}
          primaryAction={{ label: "Start free trial", href: "/signup" }}
          scrollContainer={scroller}
        />
        <div className="mx-auto grid max-w-[720px] gap-4 px-6 pb-16 pt-14 text-center">
          <p className="m-0 text-label font-medium text-ink-muted">Pricing</p>
          <p className="m-0 text-display-sm font-semibold leading-9 tracking-[-0.02em] text-ink">Plans that grow with your team</p>
          <p className="m-0 text-body-lg leading-6 text-ink-muted">Scroll this frame: the header turns solid once the page moves under it.</p>
          {["Starter", "Team", "Business"].map((plan) => (
            <div key={plan} className="rounded-panel bg-panel p-6 text-left shadow-resting dark:bg-float">
              <p className="m-0 text-title-sm font-medium text-ink">{plan}</p>
              <p className="m-0 mt-1 text-body text-ink-muted">Unlimited notes, shared planners and every integration.</p>
            </div>
          ))}
        </div>
      </div>
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {opened && `Opened ${opened}`}
      </p>
    </div>
  );
}

// ─── Site footer ────────────────────────────────────────────────────────────────────────────────

const FOOTER_COLUMNS: SiteFooterColumn[] = [
  { title: "Product", links: [{ label: "Inbox", href: "/product/inbox" }, { label: "Planner", href: "/product/planner" }, { label: "Automations", href: "/product/automations" }, { label: "Pricing", href: "/pricing" }] },
  { title: "Resources", links: [{ label: "Guides", href: "/guides" }, { label: "Changelog", href: "/changelog" }, { label: "Help center", href: "/help" }, { label: "API docs", href: "https://docs.fieldnote.example", external: true }] },
  { title: "Company", links: [{ label: "About", href: "/about" }, { label: "Customers", href: "/customers" }, { label: "Careers", href: "/careers" }, { label: "Contact", href: "/contact" }] },
];
const FOOTER_LEGAL: SiteFooterLink[] = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Cookies", href: "/cookies" },
];
const FOOTER_SOCIALS: SiteFooterLink[] = [
  { label: "GitHub", href: "https://github.example/fieldnote", external: true },
  { label: "LinkedIn", href: "https://linkedin.example/fieldnote", external: true },
  { label: "RSS feed", href: "/changelog.rss", icon: <Rss /> },
];
const FOOTER_VARIANTS = [
  { value: "columns", label: "Columns" },
  { value: "minimal", label: "Minimal" },
  { value: "wordmark", label: "Wordmark" },
];

function SiteFooterDemo() {
  const [variant, setVariant] = useState<SiteFooterVariant>("columns");
  const [opened, setOpened] = useState("");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Footer layout" size="sm" options={FOOTER_VARIANTS} value={variant} onValueChange={(next) => setVariant(next as SiteFooterVariant)} />
      <div className="overflow-hidden rounded-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]">
        <SiteFooter
          variant={variant}
          brand={{ name: "Fieldnote", href: "/", mark: <NotebookPen className="size-5" /> }}
          tagline="Notes, plans and requests for teams that ship."
          columns={FOOTER_COLUMNS}
          legal={FOOTER_LEGAL}
          socials={FOOTER_SOCIALS}
          newsletter={{
            title: "Get the monthly release notes",
            description: "One email a month. Unsubscribe anytime.",
            placeholder: "you@company.com",
            onSubscribe: () => wait(900),
          }}
          status={{ label: "All systems normal", tone: "success", href: "https://status.fieldnote.example" }}
          year={2026}
          onNavigate={(link, event) => {
            event.preventDefault();
            setOpened(link.label);
          }}
          className="border-t-0"
        />
      </div>
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {opened && `Opened ${opened}`}
      </p>
    </div>
  );
}

// ─── Hero section ───────────────────────────────────────────────────────────────────────────────

const HERO_LOGOS: HeroSectionLogo[] = [{ name: "Larkspur" }, { name: "Kestrel" }, { name: "Brightside" }, { name: "Juniper" }, { name: "Orbital" }, { name: "Tidewater" }];
const HERO_VARIANTS = [
  { value: "centered", label: "Centered" },
  { value: "split", label: "Split" },
  { value: "minimal", label: "Minimal" },
];
const INBOX_ROWS = [
  { from: "Maya Ortiz", subject: "Onboarding checklist for the March cohort", tag: "Planning", time: "9:41" },
  { from: "Sam Okafor", subject: "Can we move the design review to Thursday?", tag: "Request", time: "9:12" },
  { from: "Priya Nair", subject: "Notes from the pricing interviews", tag: "Research", time: "Yesterday" },
  { from: "Leo Brandt", subject: "Automation: tag new bugs from support", tag: "Automation", time: "Yesterday" },
];

/** The product shot: a small inbox drawn with Kiln parts, inside the hero's window frame. */
function InboxShot() {
  return (
    <HeroSectionWindow url="app.fieldnote.example/inbox" label="Fieldnote inbox, sample data">
      <div className="grid grid-cols-[180px_minmax(0,1fr)] text-left @max-[640px]:grid-cols-1">
        <div className="grid content-start gap-1 border-r border-line-soft p-3 @max-[640px]:hidden">
          {[
            { label: "Inbox", icon: <Inbox size={16} />, count: 12, on: true },
            { label: "Planner", icon: <CalendarDays size={16} /> },
            { label: "Automations", icon: <Sparkles size={16} /> },
            { label: "Docs", icon: <FileText size={16} /> },
          ].map((row) => (
            <span key={row.label} className={`flex h-8 items-center gap-2 rounded-control-sm px-2 text-label ${row.on ? "bg-inset text-ink" : "text-ink-muted"}`}>
              {row.icon}
              <span className="flex-1">{row.label}</span>
              {row.count && <span className="text-caption tabular-nums text-ink-faint">{row.count}</span>}
            </span>
          ))}
        </div>
        <ul className="m-0 list-none p-0">
          {INBOX_ROWS.map((row) => (
            <li key={row.subject} className="flex items-center gap-3 border-b border-line-soft px-4 py-3 last:border-b-0">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-tint text-caption font-medium text-ink-muted">{row.from.charAt(0)}</span>
              <span className="grid min-w-0 flex-1">
                <span className="text-label font-medium text-ink">{row.from}</span>
                <span className="truncate text-label text-ink-muted">{row.subject}</span>
              </span>
              <Badge size="sm" className="@max-[640px]:hidden">
                {row.tag}
              </Badge>
              <span className="text-caption tabular-nums text-ink-faint">{row.time}</span>
            </li>
          ))}
        </ul>
      </div>
    </HeroSectionWindow>
  );
}

function HeroSectionDemo() {
  const [variant, setVariant] = useState<HeroSectionVariant>("centered");
  const [opened, setOpened] = useState("");
  const go = (label: string) => (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setOpened(label);
  };
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Hero layout" size="sm" options={HERO_VARIANTS} value={variant} onValueChange={(next) => setVariant(next as HeroSectionVariant)} />
      <div className="overflow-hidden rounded-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]">
        <HeroSection
          key={variant}
          variant={variant}
          backdrop={variant === "split" ? "dots" : variant === "centered" ? "glow" : "plain"}
          announcement={
            <AnnouncementPill tag="New" href="/changelog/3-2" onClick={go("What's new in 3.2")}>
              Recurring tasks are here
            </AnnouncementPill>
          }
          title={variant === "minimal" ? "Your week, planned before Monday" : "Plan the week before it plans you"}
          description="Fieldnote gathers requests, notes and deadlines into one inbox, then books time for the work that matters."
          primaryAction={{ label: "Start free trial", href: "/signup", onClick: go("Start free trial") }}
          secondaryAction={{ label: "Book a demo", href: "/demo", onClick: go("Book a demo") }}
          note={variant === "split" ? undefined : "Free for 14 days. No card needed."}
          install={variant === "split" ? { command: "pnpm add @fieldnote/sdk" } : undefined}
          meta={variant === "split" ? ["v3.2", "MIT license", "12 kB gzipped"] : undefined}
          media={variant === "minimal" ? undefined : <InboxShot />}
          logos={variant === "minimal" ? HERO_LOGOS : undefined}
          logosLabel="Teams at these companies plan with Fieldnote"
          headingLevel={2}
        />
      </div>
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {opened && `Opened ${opened}`}
      </p>
    </div>
  );
}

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

function PageHeaderDemo() {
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
          { label: "Fieldnote", href: "/" },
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
            <AvatarStack people={PROJECT_MEMBERS} size={24} max={4} aria-label="Project members" />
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

// ─── CTA section ────────────────────────────────────────────────────────────────────────────────

const CTA_VARIANTS = [
  { value: "centered", label: "Centered" },
  { value: "split", label: "Split" },
  { value: "banner", label: "Banner" },
];
const SETUP_STEPS = ["Create the Larkspur workspace", "Import 214 issues", "Invite 4 teammates"];

function CtaSectionDemo() {
  const [variant, setVariant] = useState<CtaSectionVariant>("centered");
  const [bannerOpen, setBannerOpen] = useState(true);
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl
        className="self-start"
        aria-label="Call to action layout"
        size="sm"
        options={CTA_VARIANTS}
        value={variant}
        onValueChange={(next) => {
          setVariant(next as CtaSectionVariant);
          setBannerOpen(true);
        }}
      />
      {variant === "banner" && !bannerOpen ? (
        <div className="grid min-h-[104px] place-items-center rounded-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]">
          <Button variant="secondary" size="sm" onClick={() => setBannerOpen(true)}>
            Show the banner again
          </Button>
        </div>
      ) : (
        <CtaSection
          key={variant}
          variant={variant}
          eyebrow="Fieldnote for teams"
          title={variant === "banner" ? "Automations are here" : variant === "split" ? "Your team, set up before lunch" : "Start planning in minutes"}
          description={
            variant === "banner"
              ? "Hand off the busywork between teams with no code."
              : variant === "split"
                ? "Import your projects, bring everyone in, and keep working the way you already do."
                : "Set up a workspace, invite your team, and plan the first project this week."
          }
          primaryAction={{ label: variant === "banner" ? "See how it works" : "Start free trial", onClick: () => setNote("Your 14-day trial has started.") }}
          secondaryAction={{ label: "Talk to sales", onClick: () => setNote("Thanks. We'll email you a time within one working day.") }}
          note="No credit card required"
          points={["Import from any tracker in one step", "Single sign-on and audit logs included", "Cancel anytime from settings"]}
          visual={<CtaSectionSteps title="Larkspur" steps={SETUP_STEPS} />}
          dismissible
          open={bannerOpen}
          onOpenChange={setBannerOpen}
        />
      )}
      <p role="status" className="m-0 min-h-5 px-1 text-label leading-5 text-ink-muted">
        {note}
      </p>
    </div>
  );
}

// ─── Contact section ────────────────────────────────────────────────────────────────────────────

const CONTACT_VARIANTS = [
  { value: "form", label: "Form" },
  { value: "channels", label: "Channels" },
  { value: "offices", label: "Offices" },
];
const CONTACT_OFFICES: ContactSectionOffice[] = [
  { city: "Portland", timeZone: "America/Los_Angeles", address: ["410 Alder Street, Floor 3", "Portland, OR 97204"], email: "portland@fieldnote.example" },
  { city: "Toronto", timeZone: "America/Toronto", address: ["88 Queen Street East, Suite 9", "Toronto, ON M5C 1S6"], email: "toronto@fieldnote.example" },
  { city: "Porto", timeZone: "Europe/Lisbon", address: ["Rua das Flores 61, 2º", "4050-266 Porto, Portugal"], email: "porto@fieldnote.example" },
];

function ChatChannel() {
  const [started, setStarted] = useState(false);
  return (
    <>
      <h3>Chat with support</h3>
      <p>Two people from the support team are online now. Chat suits quick questions about setup, billing or a sync that stalls.</p>
      <Button onClick={() => setStarted(true)} disabled={started}>
        {started ? "Chat started" : "Start a chat"}
      </Button>
      <p aria-live="polite">{started ? "Ines joined the chat. Say hello." : ""}</p>
    </>
  );
}

const CONTACT_CHANNELS: ContactSectionChannel[] = [
  { value: "chat", label: "Chat with support", meta: "Replies in about 4 minutes", icon: <MessageCircle />, detail: <ChatChannel /> },
  {
    value: "email",
    label: "Email support",
    meta: "Replies within a business day",
    icon: <Mail />,
    detail: (
      <>
        <h3>Email support</h3>
        <p>Send screenshots, links or the steps that went wrong. A person answers every message within one business day.</p>
        <CopyField value="support@fieldnote.example" label="Copy support email" icon={<Mail />} className="w-full max-w-[360px]" />
      </>
    ),
  },
  {
    value: "sales",
    label: "Talk to sales",
    meta: "Weekdays, 9am to 6pm PT",
    icon: <Phone />,
    detail: (
      <>
        <h3>Talk to sales</h3>
        <p>Plans for a larger team, invoicing or a security review, on a 20 minute call.</p>
        <CopyField value="+1 (503) 555-0148" label="Copy sales phone number" icon={<Phone />} className="w-full max-w-[360px]" />
      </>
    ),
  },
  {
    value: "community",
    label: "Ask the community",
    meta: "3,800 members",
    icon: <Users />,
    detail: (
      <>
        <h3>Ask the community</h3>
        <p>Teams who plan with Fieldnote share templates and answer questions, usually within the hour.</p>
      </>
    ),
  },
];

function ContactSectionDemo() {
  const [variant, setVariant] = useState("form");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Contact layout" size="sm" options={CONTACT_VARIANTS} value={variant} onValueChange={setVariant} />
      <div className="overflow-hidden rounded-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]">
        {variant === "form" ? (
          <ContactSection
            variant="form"
            title="Talk to our team"
            description="Questions about plans, a sync you can't pin down, or a feature you wish existed. A person reads every message."
            details={[
              { icon: <Clock />, label: "Replies within one business day" },
              { icon: <Mail />, label: "hello@fieldnote.example", copyValue: "hello@fieldnote.example", copyLabel: "Copy email address" },
            ]}
            topics={["Sales", "Support", "Partnerships", "Press"]}
            onSubmit={() => wait(1100)}
            note="We reply within one business day."
            successMessage={(message) => `Your message is with our ${message.topic.toLowerCase()} team. We'll reply to ${message.email} within one business day.`}
          />
        ) : variant === "channels" ? (
          <ContactSection variant="channels" title="Get help your way" description="Pick whatever suits the question. Every channel reaches the same small team." channels={CONTACT_CHANNELS} />
        ) : (
          <ContactSection variant="offices" title="Visit us" description="We work across three time zones, so someone is usually awake. Drop by, just let us know first." offices={CONTACT_OFFICES} />
        )}
      </div>
    </div>
  );
}

export const siteBlocksDemos: Demo[] = [
  {
    slug: "site-header",
    name: "Site header",
    category: "blocks",
    origin: "ported",
    summary: "A website header that sticks and turns solid on scroll, with mega menu panels and a menu sheet on narrow screens.",
    keywords: ["navbar", "top navigation", "mega menu", "marketing header", "website nav", "hamburger menu", "sticky header", "navigation menu"],
    span: "full",
    render: () => <SiteHeaderDemo />,
  },
  {
    slug: "site-footer",
    name: "Site footer",
    category: "blocks",
    origin: "ported",
    summary: "A website footer with link columns, a newsletter signup, legal and social links and a system status.",
    keywords: ["footer", "page footer", "sitemap links", "newsletter footer", "marketing footer", "copyright", "status link"],
    span: "full",
    render: () => <SiteFooterDemo />,
  },
  {
    slug: "hero-section",
    name: "Hero section",
    category: "blocks",
    origin: "ported",
    summary: "A landing page hero with a headline, actions, an install line and a product shot that settles from a tilt.",
    keywords: ["hero", "landing page", "above the fold", "headline", "jumbotron", "product screenshot", "marketing hero", "logo cloud"],
    span: "full",
    render: () => <HeroSectionDemo />,
  },
  {
    slug: "page-header",
    name: "Page header",
    category: "blocks",
    origin: "ported",
    summary: "The top of an app page with breadcrumbs, title, status, actions and tabs that condenses as the body scrolls.",
    keywords: ["page title", "app header", "project header", "toolbar", "sticky page header", "section tabs", "breadcrumb header", "overflow menu"],
    span: "full",
    render: () => <PageHeaderDemo />,
  },
  {
    slug: "cta-section",
    name: "CTA section",
    category: "blocks",
    origin: "ported",
    summary: "A call to action as a centered closing card, a split layout beside a setup visual, or a dismissible banner.",
    keywords: ["call to action", "CTA", "conversion section", "signup prompt", "announcement banner", "closing section", "dismissible banner"],
    span: "full",
    render: () => <CtaSectionDemo />,
  },
  {
    slug: "contact-section",
    name: "Contact section",
    category: "blocks",
    origin: "ported",
    summary: "A contact form that turns into a confirmation, ways to reach support, or office cards with live local time.",
    keywords: ["contact form", "contact us", "support channels", "get in touch", "office locations", "help center", "sales enquiry"],
    span: "full",
    render: () => <ContactSectionDemo />,
  },
];
