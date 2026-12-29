# Hero section

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A landing page hero with a headline, actions, an install line and a product shot that settles from a tilt.

```tsx
import { HeroSectionWindow, HeroSection } from "@kilnui/react/glass/blocks";
```

Search words: hero, landing page, above the fold, headline, jumbotron, product screenshot, marketing hero, logo cloud.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { AnnouncementPill, Badge, SegmentedControl } from "@kilnui/react/glass";
import {
  HeroSection,
  HeroSectionWindow,
  type HeroSectionLogo,
  type HeroSectionVariant,
} from "@kilnui/react/glass/blocks";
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
```

## API

### HeroSectionWindow

A browser window around your product shot: a bar with three dots and the address, and a rounded, lifted frame. It is
a size container, so the shot inside can use container queries (`@max-[640px]:hidden`) against the window's width.

`HeroSectionWindow(props: HeroSectionWindowProps)`. Defaults: `className = ""`.

```ts
export interface HeroSectionWindowProps extends ComponentProps<"div"> {
  /** The address in the window's bar, e.g. "app.fieldnote.so/inbox". */
  url?: string;
  /** Names the window for screen readers, e.g. "Fieldnote inbox, sample data". Without it the window is presentational. */
  label?: string;
}
```

### HeroSection

A landing page hero in three layouts: copy over a product shot that settles from a tilt and fades out at the bottom,
copy beside the shot, and large type with the actions to the side. Announcement, actions, an install line with copy,
fine print, facts and a customer row are all optional; the parts rise in once, in reading order.

`HeroSection(props: HeroSectionProps)`. Defaults: `variant = "centered"`, `mediaFade = true`, `backdrop = "plain"`, `fullHeight = false`, `animateIn = true`, `headingLevel = 1`, `className = ""`.

```ts
export interface HeroSectionProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** "centered": copy over your media, which settles from a tilt and fades out at the bottom. "split": copy beside the media. "minimal": large type, the actions to the side. */
  variant?: HeroSectionVariant;
  /** A line above the title, e.g. `<AnnouncementPill tag="New" href="/changelog">Recurring tasks are here</AnnouncementPill>`. */
  announcement?: ReactNode;
  /** The headline, e.g. "Plan the week before it plans you". */
  title: ReactNode;
  /** One or two sentences under it. */
  description?: ReactNode;
  /** e.g. `{ label: "Start free trial", href: "/signup" }`. */
  primaryAction?: HeroSectionAction | null;
  /** e.g. `{ label: "Book a demo", href: "/demo" }`. */
  secondaryAction?: HeroSectionAction | null;
  /** An install line with a copy button, e.g. `{ command: "pnpm add @fieldnote/sdk" }`. */
  install?: HeroSectionInstall | null;
  /** Fine print under the actions, e.g. "Free for 14 days. No card needed.". */
  note?: ReactNode;
  /** Small facts in a row under the copy, e.g. ["v3.2", "MIT license", "12 kB"]. */
  meta?: ReactNode[];
  /** Your product shot, e.g. `<HeroSectionWindow url="app.fieldnote.so"><Dashboard /></HeroSectionWindow>`. Not shown in the minimal layout. */
  media?: ReactNode;
  /** In the centered layout, fade the media out toward the bottom edge, like a window that runs off the screen (default true). */
  mediaFade?: boolean;
  /** Customers or partners in a row, e.g. `[{ name: "Northwind", logo: <NorthwindLogo /> }]`. */
  logos?: HeroSectionLogo[];
  /** The line above the logos, e.g. "Teams at these companies plan with Fieldnote". */
  logosLabel?: string;
  /** Behind the hero: plain page (default), a dot grid that fades out, or a soft neutral glow. */
  backdrop?: HeroSectionBackdrop;
  /** At least one screen tall (the small viewport unit, so mobile browser bars never cover it). */
  fullHeight?: boolean;
  /** Plays the entrance once on mount (default true). */
  animateIn?: boolean;
  /** Level of the title (default 1: a page's hero is usually its only h1). */
  headingLevel?: 1 | 2 | 3 | 4;
  /** Replaces the words the hero writes itself, e.g. `{ customers: "Kunden" }`. */
  labels?: Partial<HeroSectionLabels>;
  /** Replaces the install line's copy button words, e.g. `{ copy: "Kopieren" }`. */
  copyLabels?: CopyButtonLabels;
}
```

### Types

```ts
export type HeroSectionVariant = "centered" | "split" | "minimal";

export type HeroSectionBackdrop = "plain" | "dots" | "glow";

export interface HeroSectionAction {
  /** e.g. "Start free trial". */
  label: string;
  /** e.g. "/signup". Without one it is a button. */
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Opens in a new tab and shows an outward arrow. */
  external?: boolean;
}

export interface HeroSectionInstall {
  /** e.g. "pnpm add @fieldnote/sdk". */
  command: string;
  /** Names the copy button, e.g. "Copy install command" (the default). */
  copyLabel?: string;
}

export interface HeroSectionLogo {
  /** e.g. "Northwind". Written beside the mark. */
  name: string;
  /** The customer's logo, e.g. `<NorthwindLogo />`. Without one a letter tile stands in. */
  logo?: ReactNode;
}

/** Every word the hero writes itself, for translation. */
export interface HeroSectionLabels {
  /** Read after an external action: "(opens in a new tab)". */
  opensInNewTab: string;
  /** Names the install line's copy button when `install.copyLabel` is not set: "Copy install command". */
  copyInstall: string;
  /** Names the logos when `logosLabel` is not set: "Customers". */
  customers: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/hero-section. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/hero-section.tsx`.
