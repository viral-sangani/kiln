"use client";

import { Button, StickySignup } from "@kiln/ui/porcelain";
import { useRef, useState } from "react";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Sticky signup ──────────────────────────────────────────────────────────────────────────────
const STUDIO_FEATURES = [
  { title: "Edit tokens live", text: "Drag a colour and watch every component pick it up." },
  { title: "Light and Dark side by side", text: "Check both themes before anything ships." },
  { title: "Contrast as you go", text: "Each pairing is scored against WCAG while you edit." },
  { title: "Export to CSS", text: "One file of custom properties, ready for your build." },
  { title: "Share a link", text: "Reviewers comment on the exact token they mean." },
];

export default function StickySignupDemo() {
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
