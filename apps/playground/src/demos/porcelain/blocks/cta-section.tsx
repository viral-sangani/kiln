"use client";

import { Button, SegmentedControl } from "@kiln/ui/porcelain";
import { CtaSection, CtaSectionSteps, type CtaSectionVariant } from "@kiln/ui/porcelain/blocks";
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
