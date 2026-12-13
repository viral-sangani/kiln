import {
  AspectRatio,
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardMedia,
  CardStatus,
  CardTitle,
  Collapsible,
  CollapsibleContent,
  CollapsibleIndicator,
  CollapsibleTrigger,
  ExpandableCard,
  HoverHighlight,
  IconButton,
  Marquee,
  QrCode,
  ResizablePanel,
  ResizablePanels,
  ScrollArea,
  SegmentedControl,
  ShaderBackground,
  Spinner,
  Switch,
  TiltCard,
  type QrCodeVariant,
  type SegmentedControlOption,
  type ShaderBackgroundVariant,
  type SpinnerVariant,
} from "@kiln/ui/porcelain";
import {
  Anchor,
  Archive,
  Bell,
  CreditCard,
  Gem,
  HardDrive,
  Hexagon,
  Inbox,
  Layers,
  Leaf,
  MoreHorizontal,
  Mountain,
  Plug,
  Send,
  Sparkles,
  Sun,
  User,
  Users,
  Waves,
} from "lucide-react";
import { useState } from "react";
import type { Demo } from "../types";

/* Card: a project board where two cards open a quick look with their milestones. */

const MILESTONES = {
  checkout: [
    { name: "Address autocomplete", due: "Dec 18", done: true },
    { name: "Saved payment methods", due: "Jan 9", done: false },
    { name: "One-page review step", due: "Jan 23", done: false },
  ],
  billing: [
    { name: "Move invoices to the new ledger", due: "Dec 20", done: true },
    { name: "Dual-run for one cycle", due: "Jan 31", done: false },
  ],
};

function MilestoneList({ items }: { items: { name: string; due: string; done: boolean }[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((m) => (
        <li key={m.name} className="flex items-center justify-between gap-3 text-body leading-5">
          <span className={m.done ? "text-ink-muted line-through" : "text-ink"}>{m.name}</span>
          <span className="shrink-0 text-label tabular-nums text-ink-muted">{m.due}</span>
        </li>
      ))}
    </ul>
  );
}

function CardDemo() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      <Card details={<MilestoneList items={MILESTONES.checkout} />}>
        <CardMedia className="h-28">
          <div className="flex items-center justify-center bg-linear-to-br from-signal-wash to-ai-wash">
            <CreditCard aria-hidden className="size-8 text-signal-ink" />
          </div>
        </CardMedia>
        <CardHeader>
          <CardTitle>Checkout redesign</CardTitle>
          <CardDescription>Spring release · 3 milestones</CardDescription>
        </CardHeader>
        <CardFooter>
          <Badge tone="success" dot>On track</Badge>
          <CardStatus>Updated 2 min ago</CardStatus>
        </CardFooter>
      </Card>
      <Card details={<MilestoneList items={MILESTONES.billing} />}>
        <CardMedia className="h-28">
          <div className="flex items-center justify-center bg-linear-to-br from-tint to-signal-wash">
            <Layers aria-hidden className="size-8 text-signal-ink" />
          </div>
        </CardMedia>
        <CardHeader>
          <CardTitle>Billing migration</CardTitle>
          <CardDescription>Finance · 2 milestones</CardDescription>
        </CardHeader>
        <CardFooter>
          <Badge tone="warning" dot>At risk</Badge>
          <CardStatus>Updated today</CardStatus>
        </CardFooter>
      </Card>
      <Card variant="outlined">
        <CardHeader>
          <CardTitle>Usage reports</CardTitle>
          <CardDescription>Analytics · paused until Q2</CardDescription>
          <CardAction>
            <IconButton aria-label="More actions for Usage reports" variant="ghost" size="xs">
              <MoreHorizontal />
            </IconButton>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="text-body leading-5 text-ink-muted">Waiting on the new events pipeline before work picks up again.</p>
        </CardContent>
      </Card>
    </div>
  );
}

/* Expandable card: a storage summary that opens into its breakdown. */

const STORAGE = [
  { name: "Design files", size: "18.4 GB" },
  { name: "Recordings", size: "11.2 GB" },
  { name: "Exports", size: "4.6 GB" },
];

function ExpandableCardDemo() {
  return (
    <ExpandableCard title="Storage" description="34.2 of 50 GB used" icon={<HardDrive />} width={320} expandedWidth={380}>
      <ul className="flex flex-col gap-2">
        {STORAGE.map((item) => (
          <li key={item.name} className="flex items-center justify-between text-body leading-5">
            <span className="text-ink">{item.name}</span>
            <span className="tabular-nums text-ink-muted">{item.size}</span>
          </li>
        ))}
      </ul>
    </ExpandableCard>
  );
}

/* Aspect ratio: one frame that glides between common ratios. */

const RATIOS: SegmentedControlOption[] = [
  { value: "1", label: "1:1" },
  { value: "1.333", label: "4:3" },
  { value: "1.778", label: "16:9" },
  { value: "2.333", label: "21:9" },
];

function AspectRatioDemo() {
  const [ratio, setRatio] = useState("1.778");
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <SegmentedControl aria-label="Frame ratio" size="sm" options={RATIOS} value={ratio} onValueChange={setRatio} />
      <AspectRatio ratio={Number(ratio)} shape="panel" className="w-full">
        <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hills under a low sun" className="size-full">
          <rect width="320" height="180" className="fill-signal-wash" />
          <circle cx="230" cy="70" r="26" className="fill-viz-4" />
          <path d="M0 130 C60 95 110 100 170 125 S270 110 320 120 V180 H0 Z" className="fill-viz-3" opacity="0.55" />
          <path d="M0 150 C80 125 150 135 220 150 S300 140 320 145 V180 H0 Z" className="fill-signal" opacity="0.7" />
        </svg>
      </AspectRatio>
    </div>
  );
}

/* Collapsible: advanced options tucked under a toggle. */

function CollapsibleDemo() {
  return (
    <Collapsible className="w-full max-w-sm rounded-panel bg-panel p-2 shadow-resting">
      <CollapsibleTrigger className="w-full justify-between">
        Advanced options
        <CollapsibleIndicator />
      </CollapsibleTrigger>
      <CollapsibleContent contentClassName="flex flex-col gap-4 px-3 pb-3 pt-1">
        <Switch label="Cache build dependencies" description="Reuses packages between runs." defaultChecked side="left" />
        <Switch label="Run tests in parallel" description="Splits the suite across four workers." side="left" />
      </CollapsibleContent>
    </Collapsible>
  );
}

/* Resizable panels: a mail layout with folders, a list and a reading pane that can collapse. */

const FOLDERS = [
  { name: "Inbox", icon: <Inbox />, count: 12 },
  { name: "Sent", icon: <Send /> },
  { name: "Archive", icon: <Archive /> },
];

const MESSAGES = [
  { from: "Maya Okafor", subject: "Venue shortlist for the offsite", time: "9:41" },
  { from: "Build bot", subject: "Nightly build passed on main", time: "8:02" },
  { from: "Jonas Pereira", subject: "Notes from the pricing review", time: "Yesterday" },
];

function ResizablePanelsDemo() {
  return (
    <div className="h-72 w-full overflow-hidden rounded-panel bg-panel shadow-resting">
      <ResizablePanels label="Mail layout">
        <ResizablePanel id="folders" label="Folders" defaultSize={22} minSize={140} collapsible className="bg-inset">
          <ul className="flex flex-col gap-0.5 p-2">
            {FOLDERS.map((f) => (
              <li key={f.name} className="flex items-center gap-2 rounded-control px-2 py-1.5 text-body text-ink [&_svg]:size-4 [&_svg]:text-ink-muted">
                {f.icon}
                <span className="flex-1 truncate">{f.name}</span>
                {f.count ? <span className="text-label tabular-nums text-ink-muted">{f.count}</span> : null}
              </li>
            ))}
          </ul>
        </ResizablePanel>
        <ResizablePanel id="list" label="Messages" defaultSize={38} minSize={200}>
          <ul className="flex flex-col divide-y divide-line-soft">
            {MESSAGES.map((m) => (
              <li key={m.subject} className="flex flex-col gap-0.5 px-3 py-2.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-body font-medium text-ink">{m.from}</span>
                  <span className="shrink-0 text-caption text-ink-muted">{m.time}</span>
                </span>
                <span className="truncate text-label text-ink-muted">{m.subject}</span>
              </li>
            ))}
          </ul>
        </ResizablePanel>
        <ResizablePanel id="reader" label="Reading pane" defaultSize={40} minSize={220} collapsible>
          <article className="flex flex-col gap-2 p-4">
            <h3 className="text-title-sm font-medium text-ink">Venue shortlist for the offsite</h3>
            <p className="text-body leading-5 text-ink-muted">
              Three places can take all of us in March. The lake house has the best rooms; the city loft is easiest to reach.
            </p>
          </article>
        </ResizablePanel>
      </ResizablePanels>
    </div>
  );
}

/* Scroll area: a long activity feed in a short box, with soft edges and a thin overlay scrollbar. */

const ACTIVITY = [
  "Priya merged “Faster image uploads”",
  "Deploy 482 went out to production",
  "Leo commented on “Onboarding checklist”",
  "Nightly backup finished in 4 min",
  "Ana invited two people to Design",
  "Release notes for 3.8 were published",
  "Sam closed 6 stale issues",
  "Billing switched to the new ledger",
  "Deploy 481 was rolled back",
  "Marta renamed the “Growth” project",
];

function ScrollAreaDemo() {
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel py-2 shadow-resting">
      <ScrollArea label="Recent activity" maxHeight={220}>
        <ol className="flex flex-col px-4">
          {ACTIVITY.map((line) => (
            <li key={line} className="border-b border-line-soft py-2.5 text-body leading-5 text-ink last:border-0">
              {line}
            </li>
          ))}
        </ol>
      </ScrollArea>
    </div>
  );
}

/* Spinner: every style, each with its own label. */

const SPINNERS: SpinnerVariant[] = ["ring", "dots", "bars", "dot-matrix", "dither", "glyphs", "morph", "comet", "scramble", "metaballs", "newton", "helix"];

function SpinnerDemo() {
  return (
    <div className="flex w-full flex-col gap-5">
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {SPINNERS.map((variant) => (
          <li key={variant} className="flex flex-col items-center gap-2 rounded-nested bg-inset px-2 py-3">
            <span className="grid h-10 place-items-center">
              <Spinner variant={variant} size="lg" tone="neutral" label={`Loading, ${variant} style`} />
            </span>
            <span className="text-caption text-ink-muted">{variant}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 text-body text-ink-muted">
        <Spinner size="sm" tone="accent" label="" />
        Syncing 24 files…
      </div>
    </div>
  );
}

/* Tilt card: an event pass that leans toward the pointer. */

function TiltCardDemo() {
  return (
    <TiltCard className="w-full max-w-xs p-5">
      <div className="flex items-center justify-between">
        <Badge tone="accent">Speaker</Badge>
        <Sparkles aria-hidden className="size-5 text-ai" />
      </div>
      <p className="mt-6 text-caption uppercase tracking-wide text-ink-muted">Field Notes Summit · Lisbon</p>
      <p className="mt-1 text-title font-medium text-ink">Ana Ribeiro</p>
      <p className="text-body text-ink-muted">Pass 0427 · Hall B</p>
    </TiltCard>
  );
}

/* Marquee: a strip of customer logos that scrolls on its own and pauses on hover, focus or the button. */

const CUSTOMERS = [
  { name: "Lumen Labs", icon: <Sun /> },
  { name: "Fernway", icon: <Leaf /> },
  { name: "Quartzline", icon: <Gem /> },
  { name: "Harbor & Co", icon: <Anchor /> },
  { name: "Hexwork", icon: <Hexagon /> },
  { name: "Tidewater", icon: <Waves /> },
  { name: "Summit Ridge", icon: <Mountain /> },
];

function MarqueeDemo() {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-center text-label text-ink-muted">Trusted by teams at</p>
      <Marquee label="Customer logos" duration={28}>
        {CUSTOMERS.map((c) => (
          <span key={c.name} className="flex items-center gap-2 text-body-lg font-medium text-ink-muted [&_svg]:size-5">
            {c.icon}
            {c.name}
          </span>
        ))}
      </Marquee>
    </div>
  );
}

/* Hover highlight: a settings menu whose pill glides to the pointed or focused item. */

const SETTINGS = [
  { id: "profile", label: "Profile", icon: <User /> },
  { id: "notifications", label: "Notifications", icon: <Bell /> },
  { id: "billing", label: "Billing", icon: <CreditCard /> },
  { id: "team", label: "Team members", icon: <Users /> },
  { id: "integrations", label: "Integrations", icon: <Plug /> },
];

function HoverHighlightDemo() {
  const [current, setCurrent] = useState("profile");
  return (
    <nav aria-label="Settings" className="w-full max-w-60 rounded-panel bg-panel p-1.5 shadow-resting">
      <HoverHighlight as="ul" insetX={0} className="flex flex-col gap-0.5">
        {SETTINGS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={current === item.id ? "page" : undefined}
              onClick={() => setCurrent(item.id)}
              className="flex min-h-9 w-full items-center gap-2.5 rounded-control px-3 text-left text-body text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-signal aria-[current=page]:font-medium aria-[current=page]:text-ink [&_svg]:size-4"
            >
              {item.icon}
              {item.label}
            </button>
          </li>
        ))}
      </HoverHighlight>
    </nav>
  );
}

/* QR code: an invite code that can replay its build in any style. */

const QR_STYLES: SegmentedControlOption[] = [
  { value: "swarm", label: "Swarm" },
  { value: "ripple", label: "Ripple" },
  { value: "scan", label: "Scan" },
  { value: "smoke", label: "Smoke" },
];

function QrCodeDemo() {
  const [variant, setVariant] = useState<QrCodeVariant>("swarm");
  const [shown, setShown] = useState(true);
  return (
    <div className="flex flex-col items-center gap-3">
      <QrCode
        value="https://example.com/invite/7Q2K"
        label="QR code to join the Design workspace"
        variant={variant}
        size={176}
        shown={shown}
        onSettled={(done) => {
          if (!done) setShown(true);
        }}
      />
      <SegmentedControl aria-label="Build style" size="sm" options={QR_STYLES} value={variant} onValueChange={(v) => setVariant(v as QrCodeVariant)} />
      <Button size="sm" variant="secondary" onClick={() => setShown(false)}>
        Replay
      </Button>
    </div>
  );
}

/* Shader background: a hero band over a slow token-coloured shader. */

const SHADER_STYLES: SegmentedControlOption[] = [
  { value: "mesh", label: "Mesh" },
  { value: "waves", label: "Waves" },
  { value: "dots", label: "Dots" },
];

function ShaderBackgroundDemo() {
  const [variant, setVariant] = useState<ShaderBackgroundVariant>("mesh");
  return (
    <div className="flex w-full flex-col gap-3">
      <ShaderBackground variant={variant} className="rounded-panel-lg shadow-resting">
        <div className="flex flex-col items-start gap-3 px-6 py-10 sm:px-10">
          <Badge tone="accent">New in 3.8</Badge>
          <h3 className="max-w-md text-display font-semibold leading-tight tracking-[-0.02em] text-ink">Ship every release with confidence</h3>
          <p className="max-w-md text-body-lg text-ink-muted">Preview builds, staged rollouts and one-click rollback, in one place.</p>
          <div className="flex gap-2">
            <Button>Start free</Button>
            <Button variant="secondary">See pricing</Button>
          </div>
        </div>
      </ShaderBackground>
      <SegmentedControl aria-label="Background style" size="sm" className="self-center" options={SHADER_STYLES} value={variant} onValueChange={(v) => setVariant(v as ShaderBackgroundVariant)} />
    </div>
  );
}

export const containersDemos: Demo[] = [
  {
    slug: "card",
    name: "Card",
    category: "data-display",
    origin: "ported",
    summary: "A panel for one item, made of media, header, content and footer parts, that can lift as one target or open a quick look that grows out of it.",
    keywords: ["card", "tile", "panel", "quick look", "preview card", "shadcn card", "project card", "clickable card"],
    span: "wide",
    render: () => <CardDemo />,
  },
  {
    slug: "expandable-card",
    name: "Expandable card",
    category: "data-display",
    origin: "ported",
    summary: "A compact summary card that springs open in width and height to show its details, and closes on Escape.",
    keywords: ["expanding card", "disclosure card", "summary card", "details card", "morphing card", "widget"],
    render: () => <ExpandableCardDemo />,
  },
  {
    slug: "aspect-ratio",
    name: "Aspect ratio",
    category: "data-display",
    origin: "ported",
    summary: "A frame that holds its content to a width-to-height ratio and glides when the ratio changes.",
    keywords: ["aspect ratio", "ratio box", "media frame", "16:9", "image container", "responsive embed"],
    render: () => <AspectRatioDemo />,
  },
  {
    slug: "collapsible",
    name: "Collapsible",
    category: "navigation",
    origin: "ported",
    summary: "One trigger that shows and hides a section with a smooth height animation, for advanced options or extra detail.",
    keywords: ["collapsible", "disclosure", "show more", "toggle section", "expand", "details summary"],
    render: () => <CollapsibleDemo />,
  },
  {
    slug: "resizable-panels",
    name: "Resizable panels",
    category: "navigation",
    origin: "ported",
    summary: "Side-by-side panes with draggable, keyboard-operable dividers, minimum widths and panes that snap closed.",
    keywords: ["split pane", "resizable", "splitter", "panel group", "divider", "react-resizable-panels", "sidebar resize"],
    span: "full",
    render: () => <ResizablePanelsDemo />,
  },
  {
    slug: "scroll-area",
    name: "Scroll area",
    category: "data-display",
    origin: "ported",
    summary: "A scrolling box with soft faded edges and a thin overlay scrollbar that appears while you scroll.",
    keywords: ["scroll area", "scrollbar", "overflow", "scroll container", "fade edges", "custom scrollbar"],
    render: () => <ScrollAreaDemo />,
  },
  {
    slug: "spinner",
    name: "Spinner",
    category: "feedback",
    origin: "ported",
    summary: "A loading indicator in twelve styles, from a plain ring to braille glyphs and orbiting dots, announced as a status.",
    keywords: ["spinner", "loader", "loading indicator", "busy", "activity indicator", "progress circle"],
    span: "wide",
    render: () => <SpinnerDemo />,
  },
  {
    slug: "tilt-card",
    name: "Tilt card",
    category: "effects",
    origin: "ported",
    summary: "A card that leans toward the pointer in 3D with a soft glare, staying flat for touch and reduced motion.",
    keywords: ["tilt", "3D card", "parallax card", "hover tilt", "glare", "ticket card"],
    render: () => <TiltCardDemo />,
  },
  {
    slug: "marquee",
    name: "Marquee",
    category: "effects",
    origin: "ported",
    summary: "An endless scrolling strip of logos or items that pauses on hover, on focus or with its pause button.",
    keywords: ["marquee", "logo cloud", "ticker", "infinite scroll", "carousel strip", "logo wall", "scrolling banner"],
    span: "wide",
    render: () => <MarqueeDemo />,
  },
  {
    slug: "hover-highlight",
    name: "Hover highlight",
    category: "effects",
    origin: "ported",
    summary: "A soft pill that glides between the items of a list or nav to follow the pointer and keyboard focus.",
    keywords: ["hover background", "shared layout", "sliding highlight", "magic hover", "nav hover", "animated menu"],
    render: () => <HoverHighlightDemo />,
  },
  {
    slug: "qr-code",
    name: "QR code",
    category: "data-display",
    origin: "ported",
    summary: "A scannable QR code drawn on a canvas that can build itself piece by piece in one of four styles.",
    keywords: ["QR code", "qrcode", "barcode", "scan to join", "invite code", "share link"],
    render: () => <QrCodeDemo />,
  },
  {
    slug: "shader-background",
    name: "Shader background",
    category: "effects",
    origin: "original",
    summary: "A quiet animated WebGL background of drifting colour, ribbons or dots, coloured from the theme for hero sections.",
    keywords: ["shader", "WebGL background", "mesh gradient", "animated gradient", "hero background", "aurora"],
    span: "wide",
    render: () => <ShaderBackgroundDemo />,
  },
];
