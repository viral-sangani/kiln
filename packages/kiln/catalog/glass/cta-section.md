# CTA section

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A call to action as a centered closing card, a split layout beside a setup visual, or a dismissible banner.

```tsx
import { CtaSectionSteps, CtaSection } from "@kiln/ui/glass/blocks";
```

Search words: call to action, CTA, conversion section, signup prompt, announcement banner, closing section, dismissible banner.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button, SegmentedControl } from "@kiln/ui/glass";
import { CtaSection, CtaSectionSteps, type CtaSectionVariant } from "@kiln/ui/glass/blocks";
import { useState } from "react";

// ─── CTA section ────────────────────────────────────────────────────────────────────────────────
const CTA_VARIANTS = [
  { value: "centered", label: "Centered" },
  { value: "split", label: "Split" },
  { value: "banner", label: "Banner" },
];

const SETUP_STEPS = ["Create the Larkspur workspace", "Import 214 issues", "Invite 4 teammates"];

export default function CtaSectionDemo() {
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
```

## API

### CtaSectionSteps

A setup card that ticks through its steps once it scrolls into view: an illustration, hidden from assistive tech.

`CtaSectionSteps(props: CtaSectionStepsProps)`. Defaults: `busyLabel = "Setting up"`, `doneLabel = "Ready"`, `play = true`, `className = ""`.

```ts
export interface CtaSectionStepsProps extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** What is being set up, e.g. "Northwind". Its first letter makes the mark. */
  title: string;
  /** The steps, e.g. ["Create workspace", "Import 214 issues", "Invite 4 teammates"]. */
  steps: string[];
  /** Your mark instead of the letter tile, e.g. `<Logo />`. */
  mark?: ReactNode;
  /** The status while steps remain (default "Setting up"). */
  busyLabel?: string;
  /** The status once every step is done (default "Ready"). */
  doneLabel?: string;
  /** Ticks through the steps once it scrolls into view (default true). False shows them all done. */
  play?: boolean;
}
```

### CtaSection

A call to action in three shapes: a centered closing section on a quiet card (Kiln's CTA banner), a split layout
with benefits beside a visual that rises into view, and a one-line banner that closes its gap when dismissed.

`CtaSection(props: CtaSectionProps)`. Defaults: `variant = "centered"`, `dismissible = false`, `defaultOpen = true`, `dismissLabel = "Dismiss"`, `headingLevel = 2`, `className = ""`.

```ts
export interface CtaSectionProps extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** "centered": a closing section on one quiet card. "split": copy and benefits beside a visual. "banner": one line that can be dismissed. */
  variant?: CtaSectionVariant;
  /** A short line above the title, e.g. "Fieldnote for teams". Not shown in the banner. */
  eyebrow?: ReactNode;
  /** e.g. "Start planning in minutes". */
  title: ReactNode;
  /** One sentence, e.g. "Bring your team and ship the first project this week.". */
  description?: ReactNode;
  /** e.g. `{ label: "Start free trial", href: "/signup" }`. */
  primaryAction: CtaSectionAction;
  /** e.g. `{ label: "Talk to sales", href: "/sales" }`. Not shown in the banner. */
  secondaryAction?: CtaSectionAction | null;
  /** Fine print under the buttons, e.g. "No credit card required". Not shown in the banner. */
  note?: ReactNode;
  /** Short benefit lines in the split layout, e.g. ["Import from any tracker", "Cancel anytime"]. */
  points?: ReactNode[];
  /** The split layout's visual, e.g. `<CtaSectionSteps title="Northwind" steps={[…]} />` or a product shot. */
  visual?: ReactNode;
  /** In the banner, a close button that collapses it. */
  dismissible?: boolean;
  /** Whether the banner is shown (controlled). */
  open?: boolean;
  /** Whether the banner starts shown when uncontrolled (default true). */
  defaultOpen?: boolean;
  /** Called with false when the banner is dismissed. */
  onOpenChange?: (open: boolean) => void;
  /** Names the banner's close button (default "Dismiss"). */
  dismissLabel?: string;
  /** Level of the title (default 2). */
  headingLevel?: 2 | 3;
}
```

### Types

```ts
export type CtaSectionVariant = "centered" | "split" | "banner";

export interface CtaSectionAction {
  /** e.g. "Start free trial". */
  label: string;
  /** e.g. "/signup". Without one it is a button. */
  href?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/cta-section.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/cta-section` in the playground.
