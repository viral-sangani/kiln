import { useEffect, useId, useRef, useState } from "react";
import { Button, SegmentedControl } from "@kiln/ui/porcelain";
import { TextReveal } from "@kiln/ui/porcelain";
import { ScrollReveal, ScrollRevealTitle } from "@kiln/ui/porcelain";
import { TextMorph } from "@kiln/ui/porcelain";
import { TextShimmer } from "@kiln/ui/porcelain";
import { TextScramble } from "@kiln/ui/porcelain";
import { ChromaticText } from "@kiln/ui/porcelain";
import { SlotText } from "@kiln/ui/porcelain";
import { ExpandableText } from "@kiln/ui/porcelain";
import { WaveReveal } from "@kiln/ui/porcelain";
import { Parallax } from "@kiln/ui/porcelain";
import { ScrollProgress } from "@kiln/ui/porcelain";
import { ScrollToButton } from "@kiln/ui/porcelain";
import { ArrowDown, ArrowUp, Check, CreditCard, KeyRound, Layers, Lock, RotateCcw, Rocket, Send, Sparkles, Zap } from "lucide-react";
import type { Demo } from "../types";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";
const scrollBox = "relative h-72 overflow-y-auto rounded-panel bg-panel shadow-resting outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

// ─── Text reveal ────────────────────────────────────────────────────────────────────────────────

function TextRevealDemo() {
  // A new key replays the entrance.
  const [run, setRun] = useState(0);
  return (
    <div className={`${tile} flex flex-col items-start gap-3`}>
      <p className="text-caption font-medium uppercase leading-4 tracking-wide text-ink-muted">Release 2.4</p>
      <TextReveal key={`title-${run}`} as="h2" text={"Ship the release notes\nbefore lunch"} className="max-w-[18ch] text-display-sm font-semibold leading-9 tracking-tight" />
      <TextReveal
        key={`body-${run}`}
        as="p"
        delay={0.35}
        text="Drafts write themselves from merged pull requests, so your team reviews instead of rewriting."
        className="max-w-[44ch] text-body leading-6 text-ink-muted"
      />
      <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} onClick={() => setRun((n) => n + 1)}>
        Replay
      </Button>
    </div>
  );
}

// ─── Scroll reveal ──────────────────────────────────────────────────────────────────────────────

const FEATURES = [
  { title: "Instant previews", body: "Every branch gets its own link in seconds.", icon: <Zap size={18} /> },
  { title: "Layered reviews", body: "Comments sit on the exact pixel they are about.", icon: <Layers size={18} /> },
  { title: "Locked releases", body: "Nothing ships until two people approve it.", icon: <Lock size={18} /> },
];

function ScrollRevealDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} role="region" aria-label="Product tour" tabIndex={0} className={scrollBox}>
      <div className="flex h-56 flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-body leading-5 text-ink-muted">Scroll inside this panel</p>
        <ArrowDown size={18} className="text-ink-faint" aria-hidden />
      </div>
      <div className="flex flex-col gap-4 px-5 pb-8">
        <ScrollRevealTitle root={box} text="Everything your team ships, in one place" titleClassName="text-heading font-semibold leading-8 tracking-tight" />
        <div className="grid gap-3 sm:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <ScrollReveal key={feature.title} root={box} delay={index * 0.08} className="rounded-nested bg-inset p-4">
              <span className="text-ink-muted" aria-hidden>
                {feature.icon}
              </span>
              <h3 className="mt-2 text-body font-medium leading-5 text-ink">{feature.title}</h3>
              <p className="mt-1 text-label leading-5 text-ink-muted">{feature.body}</p>
            </ScrollReveal>
          ))}
        </div>
        <ScrollRevealTitle root={box} as="h3" variant="wipe" text="Ready when you are." titleClassName="text-title font-semibold leading-7" />
      </div>
    </div>
  );
}

// ─── Text morph ─────────────────────────────────────────────────────────────────────────────────

const PUBLISH_LABELS = { draft: "Publish", busy: "Publishing", done: "Published" } as const;

function TextMorphDemo() {
  const [step, setStep] = useState<keyof typeof PUBLISH_LABELS>("draft");
  useEffect(() => {
    if (step !== "busy") return;
    const id = window.setTimeout(() => setStep("done"), 1400);
    return () => window.clearTimeout(id);
  }, [step]);
  return (
    <div className={`${tile} flex flex-col gap-4`}>
      <div>
        <p className="text-body font-medium leading-5 text-ink">Pricing page refresh</p>
        <p className="text-label leading-5 text-ink-muted">
          Status: <TextMorph text={step === "draft" ? "Draft" : step === "busy" ? "Going live" : "Live"} className="font-medium text-ink" />
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" leadingIcon={step === "done" ? <Check /> : <Send />} disabled={step === "busy"} onClick={() => setStep(step === "done" ? "draft" : "busy")}>
          <TextMorph text={step === "done" ? "Unpublish" : PUBLISH_LABELS[step]} />
        </Button>
      </div>
    </div>
  );
}

// ─── Text shimmer ───────────────────────────────────────────────────────────────────────────────

const SUMMARY_STEPS = ["Reading 12 files", "Drafting the summary", "Checking links"];

function TextShimmerDemo() {
  const [step, setStep] = useState(0);
  const done = step >= SUMMARY_STEPS.length;
  useEffect(() => {
    if (done) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), 1800);
    return () => window.clearTimeout(id);
  }, [step, done]);
  return (
    <div className={`${tile} flex flex-col gap-4`}>
      <div className="flex items-center gap-2">
        <Sparkles size={16} className={done ? "text-positive" : "text-ai"} aria-hidden />
        <TextShimmer text={done ? "Summary ready" : SUMMARY_STEPS[step]!} active={!done} className="text-body font-medium leading-5" />
      </div>
      <p className="text-label leading-5 text-ink-muted">{done ? "3 sections, 214 words." : "This usually takes a few seconds."}</p>
      <Button size="sm" variant="secondary" leadingIcon={<RotateCcw />} disabled={!done} onClick={() => setStep(0)}>
        Summarize again
      </Button>
    </div>
  );
}

// ─── Text scramble ──────────────────────────────────────────────────────────────────────────────

const INVITE_CODES = ["KILN-7Q4M-2XRT", "KILN-H8ZD-5NWA", "KILN-3PCV-9LKE"];
const NAV_ITEMS = ["Work", "About", "Journal", "Contact"];

function TextScrambleDemo() {
  const [index, setIndex] = useState(0);
  return (
    <div className={`${tile} flex flex-col gap-5`}>
      <nav aria-label="Studio" className="flex flex-wrap gap-1">
        {NAV_ITEMS.map((item) => (
          <button
            key={item}
            type="button"
            className="inline-flex h-8 items-center rounded-control-sm px-3 text-label font-medium text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
          >
            <TextScramble text={item} playOnHover />
          </button>
        ))}
      </nav>
      <div className="flex flex-col gap-2">
        <p className="text-label leading-5 text-ink-muted">Your invite code</p>
        <div className="flex flex-wrap items-center gap-3">
          <TextScramble text={INVITE_CODES[index]!} className="font-mono text-title-sm font-medium leading-7 tracking-wide text-ink" />
          <Button size="xs" variant="secondary" leadingIcon={<KeyRound />} onClick={() => setIndex((i) => (i + 1) % INVITE_CODES.length)}>
            New code
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Chromatic text ─────────────────────────────────────────────────────────────────────────────

function ChromaticTextDemo() {
  const [run, setRun] = useState(0);
  return (
    <div className={`${tile} flex flex-col items-start gap-4`}>
      <h2 className="m-0 text-display-sm font-semibold leading-9 tracking-tight">
        <ChromaticText key={run} prefix="Built for" words={["designers", "engineers", "writers", "everyone"]} />
      </h2>
      <p className="max-w-[44ch] text-body leading-6 text-ink-muted">One workspace for the people who make the product, from the first sketch to the release.</p>
      <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} onClick={() => setRun((n) => n + 1)}>
        Replay
      </Button>
    </div>
  );
}

// ─── Slot text ──────────────────────────────────────────────────────────────────────────────────

const PRICES = { monthly: 24, yearly: 19 };
const LAUNCH_STATES = ["Ready", "Launching", "Live"];
const formatPrice = (n: number) => `$${n}`;

function SlotTextDemo() {
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const [launch, setLaunch] = useState(0);
  const [visitors, setVisitors] = useState(12_480);
  return (
    <div className={`${tile} flex flex-col gap-5`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-label leading-5 text-ink-muted">Team plan</p>
          <p className="flex items-baseline gap-1 text-ink">
            <SlotText value={PRICES[period]} format={formatPrice} announce className="text-display font-semibold" />
            <span className="text-body leading-5 text-ink-muted">per seat / month</span>
          </p>
        </div>
        <SegmentedControl
          size="sm"
          aria-label="Billing period"
          value={period}
          onValueChange={(v) => setPeriod(v as "monthly" | "yearly")}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly" },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-4">
        <p className="text-body leading-6 text-ink-muted">
          Visitors today: <SlotText value={visitors} className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="secondary" onClick={() => setVisitors((v) => v + 137)}>
          Refresh
        </Button>
        <p className="text-body leading-6 text-ink-muted">
          Status: <SlotText value={LAUNCH_STATES[launch]!} effect="cascade" className="font-medium text-ink" />
        </p>
        <Button size="xs" variant="ghost" leadingIcon={<Rocket />} onClick={() => setLaunch((l) => (l + 1) % LAUNCH_STATES.length)}>
          Next step
        </Button>
      </div>
    </div>
  );
}

// ─── Expandable text ────────────────────────────────────────────────────────────────────────────

function ExpandableTextDemo() {
  return (
    <div className={tile}>
      <h3 className="mb-2 text-body font-medium leading-5 text-ink">About this template</h3>
      <ExpandableText lines={3}>
        <p>
          A planning board for small product teams: a backlog that sorts itself by impact, a cycle view that shows what is due this week, and a release
          lane that turns finished cards into notes for customers.
        </p>
        <p>
          It comes with eight starter automations, such as moving a card to Review when its pull request opens, and posting to your team channel when a
          release ships. Every automation can be paused or edited from the board&apos;s settings.
        </p>
        <p>Works with the tools you already use, and imports from spreadsheets in one step.</p>
      </ExpandableText>
    </div>
  );
}

// ─── Wave reveal ────────────────────────────────────────────────────────────────────────────────

function WaveRevealDemo() {
  const [paid, setPaid] = useState(false);
  return (
    <WaveReveal
      revealed={paid}
      className="w-full rounded-panel bg-panel shadow-resting"
      revealedContent={
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-positive-wash text-positive-ink" aria-hidden>
            <Check size={20} />
          </span>
          <div>
            <p className="text-lead font-medium leading-6 text-ink">Payment received</p>
            <p className="mt-1 text-body leading-5 text-ink-muted">$48.00 to Larkspur Studio. A receipt is on its way.</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setPaid(false)}>
            Done
          </Button>
        </div>
      }
    >
      <div className="flex min-h-64 flex-col justify-between gap-4 p-6">
        <div>
          <p className="text-label leading-5 text-ink-muted">Order summary</p>
          <div className="mt-3 flex items-center justify-between text-body leading-5 text-ink">
            <span>Brand workshop, 2 seats</span>
            <span className="tabular-nums">$48.00</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-label leading-5 text-ink-muted">
            <span>Card ending 4242</span>
            <span>Visa</span>
          </div>
        </div>
        <Button leadingIcon={<CreditCard />} onClick={() => setPaid(true)} className="self-stretch">
          Pay $48.00
        </Button>
      </div>
    </WaveReveal>
  );
}

// ─── Parallax ───────────────────────────────────────────────────────────────────────────────────

function ParallaxDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} role="region" aria-label="Parallax preview" tabIndex={0} className={scrollBox}>
      <div className="h-24" />
      <div className="relative mx-5 h-64 overflow-hidden rounded-nested bg-inset">
        <Parallax container={box} speed={-0.4} className="absolute inset-x-6 top-10 h-28 rounded-nested bg-signal-wash" aria-hidden />
        <Parallax container={box} speed={0.35} className="absolute right-8 top-28 size-20 rounded-full bg-ai-wash" aria-hidden />
        <div className="relative flex h-full flex-col justify-end gap-1 p-5">
          <p className="text-title font-semibold leading-7 text-ink">Depth without a 3D engine</p>
          <p className="text-body leading-5 text-ink-muted">The shapes behind this text drift at their own pace.</p>
        </div>
      </div>
      <div className="h-48" />
    </div>
  );
}

// ─── Scroll progress ────────────────────────────────────────────────────────────────────────────

const ARTICLE = [
  "Release notes are the one document every customer reads. They are also the one most teams write last, in a hurry, from memory.",
  "We started drafting ours from merged pull requests instead. Each one already says what changed and why; the draft only has to group them and drop the internal ones.",
  "The first week saved us about two hours. The second week, the notes got better, because the review was about wording rather than recall.",
  "Three habits made it stick: titles written for customers, one label per change, and a reviewer who was not on the project.",
  "None of this needs a tool. A shared template and fifteen minutes on Friday will take you most of the way.",
];

function ScrollProgressDemo() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full">
      <ScrollProgress container={box} fixed={false} className="rounded-t-panel" />
      <div ref={box} role="region" aria-label="Article" tabIndex={0} className={scrollBox}>
        <div className="sticky top-0 flex items-center justify-between gap-3 bg-panel px-5 py-3 shadow-[0_1px_0_var(--kiln-line-soft)]">
          <p className="truncate text-body font-medium leading-5 text-ink">Writing release notes in fifteen minutes</p>
          <ScrollProgress variant="circle" container={box} size={24} />
        </div>
        <div className="flex flex-col gap-4 px-5 py-4 text-body leading-6 text-ink-muted">
          {ARTICLE.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Scroll-to button ───────────────────────────────────────────────────────────────────────────

const SECTIONS = [
  { id: "setup", title: "Set up", body: "Install the CLI, then run the setup once per machine. It links the command and the agent skill." },
  { id: "themes", title: "Themes", body: "A project uses one theme. Switching themes mostly means changing the import path." },
  { id: "pricing", title: "Pricing", body: "Free for personal projects. Teams pay per seat, billed monthly or yearly." },
];

function ScrollToButtonDemo() {
  const box = useRef<HTMLDivElement>(null);
  const pricing = useRef<HTMLElement>(null);
  const id = useId();
  return (
    <div ref={box} role="region" aria-label="Guide" tabIndex={0} className={scrollBox}>
      <div className="flex flex-col gap-3 p-5">
        <p className="text-title font-semibold leading-7 text-ink">Getting started</p>
        <p className="text-body leading-6 text-ink-muted">Everything you need for your first project, in three short sections.</p>
        <ScrollToButton to={pricing} container={box} size="sm" variant="secondary" trailingIcon={<ArrowDown />} className="self-start">
          Jump to pricing
        </ScrollToButton>
      </div>
      {SECTIONS.map((section) => (
        <section
          key={section.id}
          ref={section.id === "pricing" ? pricing : undefined}
          aria-labelledby={`${id}-${section.id}`}
          className="mx-5 mb-4 min-h-40 rounded-nested bg-inset p-4 outline-none focus-visible:ring-2 focus-visible:ring-signal"
        >
          <h3 id={`${id}-${section.id}`} className="text-body font-medium leading-5 text-ink">
            {section.title}
          </h3>
          <p className="mt-1 text-label leading-5 text-ink-muted">{section.body}</p>
        </section>
      ))}
      <div className="px-5 pb-5">
        <ScrollToButton to={0} container={box} focusTarget={false} size="sm" variant="ghost" leadingIcon={<ArrowUp />}>
          Back to top
        </ScrollToButton>
      </div>
    </div>
  );
}

export const textEffectsDemos: Demo[] = [
  {
    slug: "text-reveal",
    name: "Text reveal",
    category: "effects",
    origin: "ported",
    summary: "A headline or sentence that rises into place word by word or letter by letter, sharpening out of a soft blur as it appears.",
    keywords: ["text animation", "split text", "word reveal", "blur in", "hero headline", "staggered text", "animated heading"],
    span: "wide",
    render: () => <TextRevealDemo />,
  },
  {
    slug: "scroll-reveal",
    name: "Scroll reveal",
    category: "effects",
    origin: "ported",
    summary: "Fades and lifts content into place as it scrolls into view, with section titles that blur in, rise, open their letter spacing or wipe in.",
    keywords: ["reveal on scroll", "animate on scroll", "AOS", "in view", "fade in", "scroll animation", "intersection observer", "section title"],
    span: "wide",
    render: () => <ScrollRevealDemo />,
  },
  {
    slug: "text-morph",
    name: "Text morph",
    category: "effects",
    origin: "ported",
    summary: "A short word or label that morphs into the next one in place, keeping the letters they share and gliding to its new width.",
    keywords: ["morphing text", "animated label", "text transition", "status text", "magic move", "letter animation"],
    render: () => <TextMorphDemo />,
  },
  {
    slug: "text-shimmer",
    name: "Text shimmer",
    category: "effects",
    origin: "ported",
    summary: "A soft light sweeping across a status line such as Generating summary while work goes on, settling to solid text when it is done.",
    keywords: ["shimmer text", "loading text", "shiny text", "thinking", "AI status", "gradient sweep", "skeleton text"],
    render: () => <TextShimmerDemo />,
  },
  {
    slug: "text-scramble",
    name: "Text scramble",
    category: "effects",
    origin: "ported",
    summary: "Text that scrambles through random characters and resolves letter by letter when it changes, mounts or is pointed at.",
    keywords: ["scramble text", "decrypt effect", "hacker text", "glitch text", "shuffle letters", "matrix text"],
    render: () => <TextScrambleDemo />,
  },
  {
    slug: "chromatic-text",
    name: "Chromatic text",
    category: "effects",
    origin: "ported",
    summary: "A headline whose last word is revealed by a moving edge of colour, cycling through several words in the same place.",
    keywords: ["rotating words", "gradient text", "rainbow text", "word rotator", "typewriter alternative", "hero headline", "color sweep"],
    span: "wide",
    render: () => <ChromaticTextDemo />,
  },
  {
    slug: "slot-text",
    name: "Slot text",
    category: "effects",
    origin: "ported",
    summary: "Text and numbers that spin into a new value on slot-machine reels, or roll over letter by letter, landing left to right.",
    keywords: ["slot machine", "odometer", "flip text", "rolling text", "price change", "text cascade", "reel"],
    span: "wide",
    render: () => <SlotTextDemo />,
  },
  {
    slug: "expandable-text",
    name: "Expandable text",
    category: "data-display",
    origin: "ported",
    summary: "Long text clamped to a few lines with a soft fade, and a Read more toggle that opens it smoothly to its full height.",
    keywords: ["read more", "show more", "line clamp", "truncate text", "collapsible text", "see more", "clamp"],
    render: () => <ExpandableTextDemo />,
  },
  {
    slug: "wave-reveal",
    name: "Wave reveal",
    category: "effects",
    origin: "ported",
    summary: "Two screens in one box, such as a checkout and its confirmation, where a coloured wave from the pressed button carries in the second.",
    keywords: ["screen transition", "success animation", "ripple transition", "page transition", "payment confirmation", "reveal effect"],
    render: () => <WaveRevealDemo />,
  },
  {
    slug: "parallax",
    name: "Parallax",
    category: "effects",
    origin: "ported",
    summary: "Content that drifts at its own pace as the page scrolls, for depth in a hero or between sections.",
    keywords: ["parallax scroll", "scroll effect", "depth", "drift", "layered background", "scroll-linked animation"],
    render: () => <ParallaxDemo />,
  },
  {
    slug: "scroll-progress",
    name: "Scroll progress",
    category: "effects",
    origin: "ported",
    summary: "How far the reader is through the page or an article, as a thin accent bar along the top or a small ring.",
    keywords: ["reading progress", "progress bar", "scroll indicator", "scroll bar", "read time", "article progress"],
    render: () => <ScrollProgressDemo />,
  },
  {
    slug: "scroll-to-button",
    name: "Scroll-to button",
    category: "navigation",
    origin: "ported",
    summary: "A button that glides the page or a panel to a section, such as Jump to pricing, and moves keyboard focus there.",
    keywords: ["smooth scroll", "anchor link", "jump to section", "scroll into view", "skip link", "in-page navigation"],
    render: () => <ScrollToButtonDemo />,
  },
];
