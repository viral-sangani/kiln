import {
  AnnouncementBar,
  Button,
  CookieConsent,
  Countdown,
  FeedbackWidget,
  Input,
  MorphDialog,
  MorphPopover,
  OnboardingChecklist,
  SegmentedControl,
  Stepper,
  Switch,
  TimelineScrubber,
  UsageMeter,
  type AnnouncementBarMessage,
  type CookieConsentValue,
  type OnboardingChecklistStep,
  type StepperStep,
  type TimelineScrubberEvent,
  type UsageMeterSegment,
} from "@kiln/ui/porcelain";
import { Check, ChevronDown, Link2 } from "lucide-react";
import { useState } from "react";
import type { Demo } from "../types";

/* Morph dialog: changing plan in three views inside one panel. */

const PLANS = [
  { id: "starter", name: "Starter", price: "Free", detail: "1 project, 2 GB of storage" },
  { id: "studio", name: "Studio", price: "$12 a month", detail: "Unlimited projects, 100 GB" },
  { id: "team", name: "Team", price: "$32 a month", detail: "Shared spaces, roles and audit log" },
];

function MorphDialogDemo() {
  const [plan, setPlan] = useState(PLANS[1]!);
  return (
    <MorphDialog trigger={<Button variant="secondary">Change plan</Button>} defaultView="plans">
      {({ view, setView, close }) =>
        view === "plans" ? (
          <div className="grid gap-3">
            <h2 className="pr-10 text-title-sm font-semibold leading-6 text-ink">Choose a plan</h2>
            <div className="grid gap-1.5">
              {PLANS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setPlan(option);
                    setView("confirm");
                  }}
                  className="grid gap-0.5 rounded-control bg-tint px-3.5 py-3 text-left outline-none transition-colors hover:bg-ink/[0.08] focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <span className="flex items-baseline justify-between gap-3 text-body font-medium text-ink">
                    {option.name}
                    <span className="text-label font-normal text-ink-muted">{option.price}</span>
                  </span>
                  <span className="text-label text-ink-muted">{option.detail}</span>
                </button>
              ))}
            </div>
          </div>
        ) : view === "confirm" ? (
          <div className="grid gap-4">
            <div className="grid gap-1">
              <h2 className="pr-10 text-title-sm font-semibold leading-6 text-ink">Switch to {plan.name}?</h2>
              <p className="text-body text-ink-muted">
                You’ll pay {plan.price.toLowerCase()} from your next invoice on 1 January. Your projects stay as they are.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setView("plans")}>
                Back
              </Button>
              <Button onClick={() => setView("done")}>Switch plan</Button>
            </div>
          </div>
        ) : (
          <div className="grid justify-items-center gap-3 py-2 text-center">
            <span className="grid size-11 place-items-center rounded-full bg-positive-wash text-positive-ink">
              <Check aria-hidden size={20} />
            </span>
            <h2 className="text-title-sm font-semibold leading-6 text-ink">You’re on {plan.name}</h2>
            <p className="text-body text-ink-muted">We’ve emailed a receipt to the billing address.</p>
            <Button className="mt-1" onClick={close}>
              Done
            </Button>
          </div>
        )
      }
    </MorphDialog>
  );
}

/* Morph popover: sharing a board from a toolbar button. */

function MorphPopoverDemo() {
  const [anyone, setAnyone] = useState(true);
  const [copied, setCopied] = useState(false);
  return (
    <MorphPopover trigger={<Button variant="secondary" trailingIcon={<ChevronDown />}>Share</Button>} title="Share this board" width={320}>
      <div className="grid gap-3">
        <Input aria-label="Board link" readOnly value="https://boards.example/r/field-notes" leadingIcon={<Link2 />} size="sm" />
        <Switch label="Anyone with the link can view" checked={anyone} onCheckedChange={setAnyone} />
        <Button size="sm" variant={copied ? "secondary" : "primary"} leadingIcon={copied ? <Check /> : undefined} onClick={() => setCopied(true)}>
          {copied ? "Link copied" : "Copy link"}
        </Button>
      </div>
    </MorphPopover>
  );
}

/* Feedback widget: in the corner of a page, sending after a short wait (or failing, to show the error). */

function FeedbackWidgetDemo() {
  const [fail, setFail] = useState(false);
  const send = () => new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error("Offline")) : resolve()), 900));
  return (
    <div className="grid w-full gap-3">
      <Switch label="Fail the next send" checked={fail} onCheckedChange={setFail} />
      <div className="relative h-80 w-full overflow-hidden rounded-panel bg-inset">
        <div className="grid gap-2 p-5" aria-hidden>
          <div className="h-3 w-2/5 rounded-mini bg-rail-strong" />
          <div className="h-2.5 w-4/5 rounded-mini bg-rail" />
          <div className="h-2.5 w-3/5 rounded-mini bg-rail" />
        </div>
        <FeedbackWidget strategy="absolute" onSubmit={send} />
      </div>
    </div>
  );
}

/* Cookie consent: a bar at the foot of a preview page; the choice shows above it. */

function CookieConsentDemo() {
  const [choice, setChoice] = useState<CookieConsentValue | null>(null);
  const [settings, setSettings] = useState(false);
  const allowed = choice ? Object.entries(choice).filter(([, on]) => on).map(([id]) => id) : [];
  return (
    <div className="grid w-full gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={() => setSettings(true)}>
          Cookie settings
        </Button>
        <Button size="sm" variant="ghost" disabled={!choice} onClick={() => setChoice(null)}>
          Ask again
        </Button>
        <span className="text-label text-ink-muted">{choice ? `Allowed: ${allowed.join(", ")}` : "No choice yet"}</span>
      </div>
      <div className="relative h-[34rem] w-full overflow-hidden rounded-panel bg-inset">
        <CookieConsent
          strategy="absolute"
          value={choice}
          onValueChange={(next) => setChoice(next)}
          preferencesOpen={settings}
          onPreferencesOpenChange={setSettings}
          policy={{ label: "Cookie policy", onClick: () => setSettings(true) }}
        />
      </div>
    </div>
  );
}

/* Onboarding checklist: setting up a new workspace. One action fails once, to show the error. */

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
let calendarTries = 0;

const SETUP_STEPS: OnboardingChecklistStep[] = [
  { id: "workspace", title: "Create your workspace" },
  {
    id: "invite",
    title: "Invite your team",
    description: "Teammates see the projects you share with them and can comment straight away.",
    actionLabel: "Send invites",
    onAction: () => wait(900),
  },
  {
    id: "calendar",
    title: "Connect a calendar",
    description: "Deadlines and reviews show up next to your meetings.",
    actionLabel: "Connect calendar",
    onAction: async () => {
      await wait(900);
      calendarTries += 1;
      if (calendarTries % 2 === 1) throw new Error("The calendar didn’t answer in time. Try again.");
    },
  },
  { id: "theme", title: "Pick a colour theme", description: "Light, dark or the system’s. Check it off when you’re happy." },
  {
    id: "publish",
    title: "Publish your first page",
    description: "A page goes live at your workspace address and can be unpublished any time.",
    actionLabel: "Publish page",
    onAction: () => wait(700),
  },
];

/* Announcement bar: two campaign messages, one counting down. */

const SALE_ENDS = Date.now() + (2 * 24 * 60 + 5 * 60 + 42) * 60_000;
const ANNOUNCEMENTS: AnnouncementBarMessage[] = [
  { id: "workflows", message: "Workflows are now in public beta.", action: { label: "Try it", onClick: () => {} } },
  { id: "winter-sale", message: "Winter sale: 30% off annual plans.", countdown: { to: SALE_ENDS, label: "Ends in" }, action: { label: "See plans", onClick: () => {} } },
];

const BAR_VARIANTS = [
  { value: "subtle", label: "Subtle" },
  { value: "contrast", label: "Contrast" },
  { value: "accent", label: "Accent" },
];

function AnnouncementBarDemo() {
  const [variant, setVariant] = useState("subtle");
  const [open, setOpen] = useState(true);
  return (
    <div className="grid w-full gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl aria-label="Band colour" size="sm" options={BAR_VARIANTS} value={variant} onValueChange={setVariant} />
        <Button size="sm" variant="ghost" disabled={open} onClick={() => setOpen(true)}>
          Show again
        </Button>
      </div>
      <div className="w-full overflow-hidden rounded-panel bg-panel shadow-resting dark:bg-float">
        <AnnouncementBar messages={ANNOUNCEMENTS} variant={variant as "subtle" | "contrast" | "accent"} controls open={open} onOpenChange={setOpen} />
        <div className="grid gap-2 p-5" aria-hidden>
          <div className="h-3 w-1/3 rounded-mini bg-rail-strong" />
          <div className="h-2.5 w-3/4 rounded-mini bg-rail" />
        </div>
      </div>
    </div>
  );
}

/* Countdown: a launch in large type, a pill, and one inside a sentence that finishes while you watch. */

const LAUNCH = Date.now() + ((3 * 24 + 7) * 60 + 18) * 60_000;
const DOORS = Date.now() + (54 * 60 + 30) * 1000;

function CountdownDemo() {
  const [soon, setSoon] = useState(() => Date.now() + 12_000);
  return (
    <div className="grid w-full justify-items-center gap-5">
      <Countdown target={LAUNCH} label="Time until launch" />
      <Countdown target={DOORS} variant="compact" units={["minutes", "seconds"]} label="Doors open in" completeLabel="Doors open" />
      <p className="m-0 text-center text-body text-ink-muted">
        Early-bird pricing ends in <Countdown target={soon} variant="inline" units={["minutes", "seconds"]} completeLabel="just now" label="Early-bird ends in" />.{" "}
        <button type="button" className="rounded-micro text-ink underline decoration-ink-faint underline-offset-[3px] outline-none hover:decoration-current focus-visible:ring-2 focus-visible:ring-signal" onClick={() => setSoon(Date.now() + 12_000)}>
          Restart
        </button>
      </p>
    </div>
  );
}

/* Usage meter: workspace storage under, near and over its limit. */

const STORAGE: Record<string, UsageMeterSegment[]> = {
  under: [
    { id: "media", label: "Photos and video", value: 31.4 },
    { id: "docs", label: "Documents", value: 12.2 },
    { id: "backups", label: "Backups", value: 9.8 },
    { id: "other", label: "Other", value: 3.1 },
  ],
  near: [
    { id: "media", label: "Photos and video", value: 52.6 },
    { id: "docs", label: "Documents", value: 15.4 },
    { id: "backups", label: "Backups", value: 18.9 },
    { id: "other", label: "Other", value: 5.3 },
  ],
  over: [
    { id: "media", label: "Photos and video", value: 61.2 },
    { id: "docs", label: "Documents", value: 17.8 },
    { id: "backups", label: "Backups", value: 24.5 },
    { id: "other", label: "Other", value: 6.4 },
  ],
};

const SCENARIOS = [
  { value: "under", label: "Under" },
  { value: "near", label: "Near" },
  { value: "over", label: "Over" },
];

function UsageMeterDemo() {
  const [scenario, setScenario] = useState("under");
  return (
    <div className="grid w-full gap-5">
      <SegmentedControl aria-label="Usage" size="sm" options={SCENARIOS} value={scenario} onValueChange={setScenario} />
      <UsageMeter label="Workspace storage" segments={STORAGE[scenario]!} limit={100} unit="GB" />
    </div>
  );
}

/* Stepper: a four-step checkout, with Back and Next; finished steps can be revisited. */

const CHECKOUT: StepperStep[] = [
  { id: "basket", label: "Basket", description: "3 items" },
  { id: "delivery", label: "Delivery", description: "Address and timing" },
  { id: "payment", label: "Payment", description: "Card or invoice" },
  { id: "review", label: "Review", description: "Check and place order" },
];

function StepperDemo() {
  const [step, setStep] = useState(1);
  return (
    <div className="grid w-full gap-6">
      <Stepper steps={CHECKOUT} value={step} onValueChange={setStep} navigable label="Checkout" />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
          Back
        </Button>
        <Button disabled={step === CHECKOUT.length} onClick={() => setStep(step + 1)}>
          {step >= CHECKOUT.length - 1 ? "Place order" : "Next"}
        </Button>
      </div>
    </div>
  );
}

/* Timeline scrubber: a product's release history, each card with a small chart of the week after. */

function Bars({ values, tone }: { values: number[]; tone: string }) {
  return (
    <div className="flex h-full items-end gap-1.5 p-4">
      {values.map((value, i) => (
        <span key={i} className={`flex-1 rounded-t-micro ${tone}`} style={{ height: `${value}%` }} />
      ))}
    </div>
  );
}

const RELEASES: TimelineScrubberEvent[] = [
  { id: "alpha", date: "2023-02-14", title: "Private alpha", media: <Bars values={[12, 18, 16, 24, 30, 28, 34]} tone="bg-viz-1" />, meta: "40 testers" },
  { id: "editor", date: "2023-06-02", title: "The new editor", media: <Bars values={[30, 34, 42, 40, 52, 58, 61]} tone="bg-viz-2" />, meta: "2.1k sign-ups" },
  { id: "beta", date: "2023-11-20", title: "Public beta", media: <Bars values={[40, 55, 62, 70, 68, 76, 84]} tone="bg-viz-3" />, meta: "9.8k sign-ups" },
  { id: "teams", date: "2024-03-04", title: "Teams and roles", media: <Bars values={[52, 50, 58, 66, 72, 70, 78]} tone="bg-viz-4" />, meta: "312 teams" },
  { id: "mobile", date: "2024-09-17", title: "Mobile apps", media: <Bars values={[44, 60, 74, 80, 86, 90, 94]} tone="bg-viz-5" />, meta: "4.6★ average" },
  { id: "v2", date: "2025-04-08", title: "Version 2.0", media: <Bars values={[60, 66, 78, 84, 88, 92, 98]} tone="bg-viz-1" />, meta: "1.2M pages" },
];

export const guidanceDemos: Demo[] = [
  {
    slug: "morph-dialog",
    name: "Morph dialog",
    category: "overlays",
    origin: "ported",
    summary: "A modal whose content moves between views inside one panel that springs to each view's height, and can unfold from its centre.",
    keywords: ["multi-step modal", "wizard dialog", "morphing modal", "view transition", "unfold", "sheet", "flow in a dialog"],
    render: () => <MorphDialogDemo />,
  },
  {
    slug: "morph-popover",
    name: "Morph popover",
    category: "overlays",
    origin: "ported",
    summary: "A popover whose full-size panel is revealed from the corner nearest its trigger and retraces the same clip when it closes.",
    keywords: ["popover", "share menu", "flyout", "dropdown panel", "reveal", "clip path", "popup"],
    render: () => <MorphPopoverDemo />,
  },
  {
    slug: "feedback-widget",
    name: "Feedback widget",
    category: "feedback",
    origin: "ported",
    summary: "A corner button that grows into a short feedback form, shows sending on its button, and thanks the person with a burst before closing.",
    keywords: ["feedback form", "send feedback", "bug report", "suggestion box", "floating button", "intercom", "canny"],
    span: "wide",
    render: () => <FeedbackWidgetDemo />,
  },
  {
    slug: "cookie-consent",
    name: "Cookie consent",
    category: "feedback",
    origin: "ported",
    summary: "A cookie banner that opens into a preferences panel and folds into a small button that reopens it, with refusing as easy as accepting.",
    keywords: ["cookie banner", "gdpr", "consent manager", "privacy preferences", "cmp", "onetrust", "tracking consent"],
    span: "wide",
    render: () => <CookieConsentDemo />,
  },
  {
    slug: "onboarding-checklist",
    name: "Onboarding checklist",
    category: "feedback",
    origin: "ported",
    summary: "A getting-started checklist with a progress ring, steps that strike through and fold into a completed group, and step actions that can fail.",
    keywords: ["setup checklist", "getting started", "todo list", "progress tracker", "first run", "product tour", "activation"],
    render: () => <OnboardingChecklist title="Set up your workspace" steps={SETUP_STEPS} defaultCompleted={["workspace"]} />,
  },
  {
    slug: "announcement-bar",
    name: "Announcement bar",
    category: "marketing",
    origin: "ported",
    summary: "A slim band across the top of a page that rotates short announcements, with a call to action, an optional countdown and a dismissal it can remember.",
    keywords: ["top banner", "promo bar", "site-wide notice", "hello bar", "sale banner", "notification bar", "ticker"],
    span: "wide",
    render: () => <AnnouncementBarDemo />,
  },
  {
    slug: "countdown",
    name: "Countdown",
    category: "marketing",
    origin: "ported",
    summary: "A countdown to a date with rolling digits, in large type, as a compact pill, or inline in a sentence, that says when it reaches zero.",
    keywords: ["countdown timer", "launch timer", "time remaining", "sale ends", "clock", "deadline", "flip clock"],
    span: "wide",
    render: () => <CountdownDemo />,
  },
  {
    slug: "usage-meter",
    name: "Usage meter",
    category: "data-display",
    origin: "ported",
    summary: "A meter for a plan allowance such as storage or seats, split by category, with the space left, a limit marker and a struck-through overage.",
    keywords: ["quota", "storage bar", "plan usage", "stacked progress", "capacity", "limit", "billing usage"],
    render: () => <UsageMeterDemo />,
  },
  {
    slug: "stepper",
    name: "Stepper",
    category: "navigation",
    origin: "ported",
    summary: "Numbered steps joined by a line that fills as you go, for a checkout or setup flow, with finished steps you can go back to.",
    keywords: ["steps", "progress steps", "wizard", "multi-step form", "checkout progress", "step indicator", "breadcrumb steps"],
    span: "wide",
    render: () => <StepperDemo />,
  },
  {
    slug: "timeline-scrubber",
    name: "Timeline scrubber",
    category: "data-display",
    origin: "ported",
    summary: "A horizontal timeline of event cards around a fixed playhead that you drag, flick, swipe or step through with the arrow keys.",
    keywords: ["timeline", "history", "release history", "scrubber", "carousel timeline", "milestones", "changelog"],
    span: "full",
    render: () => <TimelineScrubber events={RELEASES} defaultValue="beta" height={440} aria-label="Release history" />,
  },
];
