import {
  AnnouncementPill,
  Button,
  ChangelogEntry,
  CopyPromptBox,
  CtaBanner,
  FeatureTabs,
  MetricStrip,
  NewsletterSignup,
  SegmentedControl,
  StatsBand,
  StickySignup,
  TestimonialWall,
  WaitlistForm,
  type WallQuote,
} from "@kiln/ui/porcelain";
import { BookOpen, ChartColumn, Code, Contrast, Keyboard, MessageSquare, MousePointerClick, Palette, SquareTerminal, Type } from "lucide-react";
import { useRef, useState } from "react";
import type { Demo } from "../types";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Newsletter signup ──────────────────────────────────────────────────────────────────────────

/** Past issues for the tray, newest first; the upcoming one lands on top when someone subscribes. */
const NEWSLETTER_ISSUES = {
  name: "Kiln Dispatch",
  upcoming: {
    number: 25,
    date: "Thursday, January 7",
    subject: "Tokens that survive a rebrand",
    stories: [
      { title: "Naming colours by role, not by hue", minutes: 5, icon: <Palette size={16} strokeWidth={1.75} /> },
      { title: "A type scale that reads at 12 px", minutes: 4, icon: <Type size={16} strokeWidth={1.75} /> },
      { title: "Checking contrast in both modes", minutes: 6, icon: <Contrast size={16} strokeWidth={1.75} /> },
    ],
  },
  recent: [
    {
      number: 24,
      date: "Thursday, December 3",
      subject: "Charts that follow your theme",
      stories: [
        { title: "Five data colours, one accent", minutes: 4, icon: <ChartColumn size={16} strokeWidth={1.75} /> },
        { title: "Keyboard paths through a scatter plot", minutes: 6, icon: <Keyboard size={16} strokeWidth={1.75} /> },
        { title: "Writing alt text for a sparkline", minutes: 3, icon: <BookOpen size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 23,
      date: "Thursday, November 5",
      subject: "Press states you can feel",
      stories: [
        { title: "How far a button should sink", minutes: 3, icon: <MousePointerClick size={16} strokeWidth={1.75} /> },
        { title: "Motion that finishes in 300 ms", minutes: 5, icon: <Code size={16} strokeWidth={1.75} /> },
        { title: "When to skip the animation", minutes: 4, icon: <SquareTerminal size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 22,
      date: "Thursday, October 1",
      subject: "Empty states worth reading",
      stories: [
        { title: "One sentence, one next step", minutes: 4, icon: <MessageSquare size={16} strokeWidth={1.75} /> },
        { title: "Illustrations without the clip art", minutes: 5, icon: <Palette size={16} strokeWidth={1.75} /> },
        { title: "Search that admits it found nothing", minutes: 3, icon: <BookOpen size={16} strokeWidth={1.75} /> },
      ],
    },
  ],
};

// ─── Stats band ─────────────────────────────────────────────────────────────────────────────────

/** Where the teams are, as [longitude, latitude]. */
const BAND_CITIES: [number, number][] = [
  [-123.1, 49.3], [-122.7, 45.5], [-104.9, 39.7], [-93.3, 44.9], [-71.1, 42.4], [-73.6, 45.5], [-90.1, 29.9], [-58.4, -34.6],
  [-43.2, -22.9], [-9.1, 38.7], [-2.2, 53.5], [10.8, 59.9], [13.4, 52.5], [14.4, 50.1], [24.9, 60.2], [30.5, 50.4],
  [31.2, 30], [18.4, -33.9], [77.6, 13], [100.5, 13.8], [121.5, 25], [135.5, 34.7], [144.9, -37.8], [174.8, -41.3],
];

/** 90 days of uptime, oldest first, with two short incidents. */
const BAND_UPTIME = Array.from({ length: 90 }, (_, day) => (day === 58 ? 99.2 : day === 66 ? 99.9 : 100));

// ─── Announcement pill ──────────────────────────────────────────────────────────────────────────

const ANNOUNCEMENTS = [
  { tag: "New", line: "Kiln 2.4 brings charts that follow your theme" },
  { tag: "Beta", line: "Kiln Studio: edit your tokens visually" },
  { tag: "Guide", line: "Move from hex codes to tokens in an afternoon" },
];

function AnnouncementPillDemo() {
  const [index, setIndex] = useState(0);
  const current = ANNOUNCEMENTS[index];
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <AnnouncementPill tag={current.tag} onClick={() => setIndex((i) => (i + 1) % ANNOUNCEMENTS.length)}>
        {current.line}
      </AnnouncementPill>
      <AnnouncementPill tag={false} arrow={false}>
        Free for teams of up to five
      </AnnouncementPill>
    </div>
  );
}

// ─── CTA banner ─────────────────────────────────────────────────────────────────────────────────

const CTA_ALIGNS = [
  { value: "start", label: "Start" },
  { value: "center", label: "Center" },
];

function CtaBannerDemo() {
  const [align, setAlign] = useState<"start" | "center">("start");
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Banner alignment" size="sm" options={CTA_ALIGNS} value={align} onValueChange={(next) => setAlign(next as "start" | "center")} />
      <CtaBanner
        align={align}
        eyebrow="Kiln for teams"
        title="Ship your next screen in an afternoon"
        description="Every component in Light and Dark, wired to one set of tokens."
        primary={{ label: "Start free trial", onClick: () => setNote("Workspace created. Your 14-day team trial has started.") }}
        secondary={{ label: "Book a demo", onClick: () => setNote("Thanks. We'll email you a time within one working day.") }}
        note={align === "center" ? "No credit card required" : undefined}
      />
      <p role="status" className="min-h-5 px-1 text-label leading-5 text-ink-muted">
        {note}
      </p>
    </div>
  );
}

// ─── Feature tabs ───────────────────────────────────────────────────────────────────────────────

const SWATCHES = [
  { name: "Panel", fill: "bg-panel" },
  { name: "Inset", fill: "bg-inset" },
  { name: "Tint", fill: "bg-tint" },
  { name: "Signal", fill: "bg-signal" },
  { name: "Viz 2", fill: "bg-viz-2" },
  { name: "Viz 3", fill: "bg-viz-3" },
];

function TokensPreview() {
  return (
    <ul aria-label="Colour tokens" className="grid w-full max-w-[320px] grid-cols-3 gap-3">
      {SWATCHES.map((s) => (
        <li key={s.name} className="flex flex-col gap-1.5">
          <span aria-hidden className={`h-12 rounded-control shadow-resting ${s.fill}`} />
          <span className="text-caption leading-4 text-ink-muted">{s.name}</span>
        </li>
      ))}
    </ul>
  );
}

const SIGNUPS = [
  { month: "Jun", value: 380 },
  { month: "Jul", value: 520 },
  { month: "Aug", value: 460 },
  { month: "Sep", value: 640 },
  { month: "Oct", value: 710 },
  { month: "Nov", value: 880 },
];

function ChartPreview() {
  return (
    <figure className="w-full max-w-[320px] rounded-control bg-panel p-4 shadow-resting">
      <figcaption className="text-label leading-5 text-ink-muted">Signups per month</figcaption>
      <div role="img" aria-label="Signups grew from 380 in June to 880 in November, dipping once in August." className="mt-3 flex h-24 items-end gap-2">
        {SIGNUPS.map((s) => (
          <span key={s.month} className="flex-1 rounded-mini bg-viz-1" style={{ height: `${(s.value / 900) * 100}%` }} />
        ))}
      </div>
      <div aria-hidden className="mt-2 flex gap-2">
        {SIGNUPS.map((s) => (
          <span key={s.month} className="flex-1 text-center text-caption leading-4 text-ink-faint">
            {s.month}
          </span>
        ))}
      </div>
    </figure>
  );
}

function KeyboardPreview() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div aria-hidden className="flex gap-2">
        {["Tab", "←", "→", "Esc"].map((key) => (
          <kbd key={key} className="grid h-10 min-w-10 place-items-center rounded-key bg-panel px-3 font-sans text-label text-ink shadow-button">
            {key}
          </kbd>
        ))}
      </div>
      <p className="max-w-[260px] text-center text-body leading-5 text-ink-muted">Tab in, arrow between items, Esc to close. Every control works from the keyboard.</p>
    </div>
  );
}

// ─── Sticky signup ──────────────────────────────────────────────────────────────────────────────

const STUDIO_FEATURES = [
  { title: "Edit tokens live", text: "Drag a colour and watch every component pick it up." },
  { title: "Light and Dark side by side", text: "Check both themes before anything ships." },
  { title: "Contrast as you go", text: "Each pairing is scored against WCAG while you edit." },
  { title: "Export to CSS", text: "One file of custom properties, ready for your build." },
  { title: "Share a link", text: "Reviewers comment on the exact token they mean." },
];

function StickySignupDemo() {
  const page = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [round, setRound] = useState(0);
  const replay = () => {
    page.current?.scrollTo({ top: 0 });
    setRound((r) => r + 1);
  };
  return (
    // The pill sits on this box (position "absolute"), and watches the page inside it scroll (`root`).
    <div className="relative h-[340px] w-full overflow-hidden rounded-panel bg-page shadow-resting">
      <div
        ref={page}
        role="region"
        aria-label="Sample landing page"
        tabIndex={0}
        className="h-full overflow-y-auto rounded-panel outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
      >
        <div ref={hero} className="px-6 pt-8 pb-6">
          <p className="text-label font-medium leading-5 text-ink-muted">Kiln Studio · early access</p>
          <h3 className="mt-1 text-heading font-medium leading-8 tracking-[-0.02em] text-ink">Your design tokens, edited visually</h3>
          <p className="mt-2 max-w-[460px] text-body leading-5 text-ink-muted">Scroll this page. The signup pill slides up once this block has left the top, and tucks away again near the footer.</p>
        </div>
        <div className="flex flex-col gap-3 px-6 pb-6">
          {STUDIO_FEATURES.map((f) => (
            <section key={f.title} className="rounded-control bg-panel p-4 shadow-resting">
              <h4 className="text-body-lg font-medium leading-5 text-ink">{f.title}</h4>
              <p className="mt-1 text-body leading-5 text-ink-muted">{f.text}</p>
            </section>
          ))}
        </div>
        <footer ref={footer} className="flex items-center justify-between gap-3 border-t border-line px-6 py-5">
          <p className="text-label leading-5 text-ink-muted">© 2026 Kiln Studio</p>
          <Button size="sm" variant="secondary" onClick={replay}>
            Replay demo
          </Button>
        </footer>
      </div>
      <StickySignup
        key={round}
        position="absolute"
        root={page}
        showAfter={hero}
        hideNear={footer}
        title="Get early access to Kiln Studio"
        description="One email, the day your seat opens."
        onJoin={() => wait(900)}
      />
    </div>
  );
}

// ─── Testimonial wall ───────────────────────────────────────────────────────────────────────────

// Invented people at invented companies.
const QUOTES: WallQuote[] = [
  { quote: "We replaced three in-house button sets with Kiln in a week. Nobody has asked for the old ones back.", name: "Marisol Quennell", role: "Head of design", company: "Paper Heron" },
  { quote: "Dark mode used to be a quarter-long project for us. With Kiln's tokens it took one afternoon.", name: "Tobiah Lindqvist-Okoro", role: "Frontend engineer", company: "Otterbyte" },
  { quote: "The charts read our data colours out of the box, so the dashboard finally matches the rest of the app.", name: "Ingrid Valcourt", role: "Product designer", company: "Saltglass" },
  { quote: "Reduced motion is handled in every component. That alone took weeks off our accessibility audit.", name: "Hana Rietveld-Sato", role: "Accessibility lead", company: "Kitewing" },
  { quote: "Designers name a token and engineers use the same word. Reviews got shorter overnight.", name: "Ottilie Brannagh", role: "Design systems lead", company: "Mossgrove Labs" },
  { quote: "I shipped our whole launch site on Kiln's blocks two days early, which never happens.", name: "Ruben Achterhof", role: "Founder", company: "Tinlantern" },
  { quote: "Keyboard support is not an afterthought here. Arrow keys, Home and End just work.", name: "Lior Castellane", role: "Staff engineer", company: "Bramblecode" },
  { quote: "Upgrading from 1.x took a single pull request and one coffee.", name: "Devan Ashworth-Pike", role: "CTO", company: "Quillnote" },
  { quote: "The playground is our living spec. Product managers link to it from every ticket.", name: "Amara Thistlewood", role: "Engineering manager", company: "Copperleaf Freight" },
];

// ─── Demos ──────────────────────────────────────────────────────────────────────────────────────

export const marketingDemos: Demo[] = [
  {
    slug: "announcement-pill",
    name: "Announcement pill",
    category: "marketing",
    origin: "ported",
    summary: "A small tagged line above a hero; click it and the next announcement rolls in as the pill resizes.",
    keywords: ["announcement", "hero badge", "what's new", "release pill", "eyebrow", "launch"],
    render: () => <AnnouncementPillDemo />,
  },
  {
    slug: "changelog-entry",
    name: "Changelog entry",
    category: "marketing",
    origin: "ported",
    summary: "One release with its version, date, tagged changes and longer notes behind Read more.",
    keywords: ["changelog", "release notes", "what's new", "version history", "updates"],
    render: () => (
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
    ),
  },
  {
    slug: "cta-banner",
    name: "CTA banner",
    category: "marketing",
    origin: "ported",
    summary: "The closing call to action of a page, on a card with a soft light travelling around its edge, aligned to the start or centred.",
    keywords: ["call to action", "CTA", "signup section", "footer CTA", "conversion", "banner", "centered CTA", "closing section"],
    span: "wide",
    render: () => <CtaBannerDemo />,
  },
  {
    slug: "feature-tabs",
    name: "Feature tabs",
    category: "marketing",
    origin: "ported",
    summary: "A list of features beside a large preview that moves on by itself until someone picks a tab.",
    keywords: ["features section", "product tour", "feature showcase", "tabs with preview", "landing page"],
    span: "full",
    render: () => (
      <FeatureTabs
        aria-label="Kiln features"
        panelHeight={260}
        items={[
          {
            id: "tokens",
            title: "Design tokens",
            icon: <Palette aria-hidden />,
            description: "One set of colour, radius and type tokens styles every component.",
            preview: <TokensPreview />,
          },
          {
            id: "charts",
            title: "Charts",
            icon: <ChartColumn aria-hidden />,
            description: "Bars, donuts and rings that use your data colours and animate in once.",
            preview: <ChartPreview />,
          },
          {
            id: "keyboard",
            title: "Keyboard first",
            icon: <Keyboard aria-hidden />,
            description: "Arrow keys, Home, End and Esc work the way people expect.",
            preview: <KeyboardPreview />,
          },
        ]}
      />
    ),
  },
  {
    slug: "metric-strip",
    name: "Metric strip",
    category: "marketing",
    origin: "ported",
    summary: "A row of big numbers that count up once in view, each with a label and a change line.",
    keywords: ["stats", "numbers", "social proof", "metrics row", "count up", "landing page"],
    span: "wide",
    render: () => (
      <MetricStrip
        aria-label="Kiln in numbers"
        metrics={[
          { value: 74, label: "Components", delta: { text: "+12 since v2.0", trend: "up" } },
          { value: 1.8, decimals: 1, suffix: "M", label: "Weekly installs", delta: { text: "+9.4% vs last month", trend: "up" } },
          { value: 3200, suffix: "+", label: "Teams shipping with Kiln", delta: { text: "+140 this month", trend: "up" } },
          { value: 38, suffix: " KB", label: "CSS, gzipped", delta: { text: "Same as v2.3", trend: "neutral" } },
        ]}
      />
    ),
  },
  {
    slug: "copy-prompt-box",
    name: "Copy prompt box",
    category: "marketing",
    origin: "ported",
    summary: "A ready-made prompt for AI assistants with a one-click copy and a short Copied state.",
    keywords: ["prompt", "AI prompt", "copy text", "instructions box", "LLM setup"],
    render: () => (
      <CopyPromptBox
        prompt="Add Kiln to this project with the Porcelain theme: install @kiln/ui, import @kiln/ui/porcelain/styles.css right after Tailwind in the root stylesheet, then run pnpm exec kiln search to find components and style new screens with Kiln's tokens such as bg-panel and text-ink instead of hex colours."
        assistants={[
          { name: "Chat assistants", icon: <MessageSquare size={14} strokeWidth={1.5} aria-hidden /> },
          { name: "Code editors", icon: <Code size={14} strokeWidth={1.5} aria-hidden /> },
          { name: "Terminal agents", icon: <SquareTerminal size={14} strokeWidth={1.5} aria-hidden /> },
        ]}
      />
    ),
  },
  {
    slug: "newsletter-signup",
    name: "Newsletter signup",
    category: "marketing",
    origin: "ported",
    summary: "An email capture card that checks the address, shows a sending state and settles into Check your inbox, optionally under a stack of past issues.",
    keywords: ["newsletter", "email capture", "subscribe", "mailing list", "signup form", "issue stack", "past issues"],
    render: () => (
      <NewsletterSignup
        title="Get the Kiln changelog by email"
        description="New components, fixes and upgrade notes, once a month."
        onSubscribe={() => wait(900)}
        issues={NEWSLETTER_ISSUES}
      />
    ),
  },
  {
    slug: "stats-band",
    name: "Stats band",
    category: "marketing",
    origin: "ported",
    summary: "A wide band of big numbers beside a heading, counting up in turn as a hairline draws across, each with an optional small chart.",
    keywords: ["stats section", "numbers band", "social proof", "metrics", "landing page", "about section", "sparkline", "uptime bars", "world map"],
    span: "full",
    render: () => (
      <StatsBand
        eyebrow="Kiln in production"
        title="Built for teams that ship every week"
        description="Figures from the last 90 days across every workspace."
        stats={[
          { value: 3200, suffix: "+", label: "Teams", detail: "In 41 countries, from two-person studios up", visual: { kind: "map", points: BAND_CITIES } },
          {
            value: 1.8,
            decimals: 1,
            suffix: "M",
            label: "Weekly installs",
            detail: "Up from 1.1M in June",
            visual: { kind: "trend", values: [1.1, 1.15, 1.12, 1.24, 1.31, 1.29, 1.42, 1.5, 1.58, 1.63, 1.71, 1.8] },
          },
          { value: 99.98, decimals: 2, suffix: "%", label: "Docs uptime", detail: "Two short incidents, both in October", visual: { kind: "uptime", days: BAND_UPTIME } },
          {
            value: 3.1,
            decimals: 1,
            suffix: " KB",
            label: "Median component size",
            detail: "Gzipped, with its styles",
            visual: { kind: "distribution", bins: [3, 9, 14, 11, 8, 6, 4, 3, 2, 2, 1, 1], max: 12, marker: 3.1 },
          },
        ]}
      />
    ),
  },
  {
    slug: "sticky-signup",
    name: "Sticky signup",
    category: "marketing",
    origin: "ported",
    summary: "A floating email pill that slides up once the hero has scrolled away and tucks back near the footer.",
    keywords: ["sticky CTA", "floating signup", "email capture", "scroll-triggered", "bottom bar"],
    span: "wide",
    render: () => <StickySignupDemo />,
  },
  {
    slug: "testimonial-wall",
    name: "Testimonial wall",
    category: "marketing",
    origin: "ported",
    summary: "Columns of short quotes drifting at their own pace, held while pointed at, with a pause button.",
    keywords: ["testimonials", "reviews", "social proof", "quotes", "marquee", "customer love"],
    span: "full",
    render: () => <TestimonialWall aria-label="What teams say about Kiln" quotes={QUOTES} height={380} />,
  },
  {
    slug: "waitlist-form",
    name: "Waitlist form",
    category: "marketing",
    origin: "ported",
    summary: "A waitlist card that shows the place in line after joining, with a personal share link to copy.",
    keywords: ["waitlist", "early access", "beta signup", "referral", "share link", "position in line"],
    render: () => (
      <WaitlistForm
        title="Get early access to Kiln Studio"
        description="We open the visual token editor to small groups each week. Leave your email and we'll write when your turn comes."
        count={2417}
        people={["Odile Brandt", "Kenji Varga", "Sela Moreau"]}
        shareUrl="https://kiln.example/studio"
        joinedNote="Every friend who joins with your link moves you up five places."
        onJoin={() => wait(900)}
      />
    ),
  },
];
