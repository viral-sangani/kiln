"use client";

import { AnnouncementPill, Badge, SegmentedControl } from "@kilnui/react/porcelain";
import {
  HeroSection,
  HeroSectionWindow,
  type HeroSectionLogo,
  type HeroSectionVariant,
} from "@kilnui/react/porcelain/blocks";
import { CalendarDays, FileText, Inbox, Sparkles } from "lucide-react";
import { useState } from "react";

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
    <HeroSectionWindow url="fieldnote.example" label="Fieldnote inbox, sample data">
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
                <span className="text-label text-ink-muted [overflow-wrap:anywhere]">{row.subject}</span>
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

export default function HeroSectionDemo() {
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
