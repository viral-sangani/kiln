"use client";

import { Button, StickySignup } from "@kilnui/react/porcelain";
import { useRef, useState } from "react";

/** Stands in for your server: waits a moment as a real request would. Nothing is sent anywhere. */
const join = () => new Promise<void>((resolve) => setTimeout(resolve, 900));

// A page from the bakery's site, long enough to scroll.
const BREADS = [
  { title: "White sourdough", text: "Two days from starter to oven. A dark crust and an open, chewy crumb." },
  { title: "Dark rye", text: "Stoneground rye and caraway, dense enough to slice thin. Keeps for a week." },
  { title: "Spelt and seeds", text: "Sunflower, pumpkin and linseed, rolled in oats before it bakes." },
  { title: "Cinnamon knots", text: "Saturdays only, until the tray is empty. Usually by ten." },
  { title: "Hot cross buns", text: "From Ash Wednesday to Easter Monday, with our own mixed peel." },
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
        aria-label="Sample bakery page"
        tabIndex={0}
        className="h-full overflow-y-auto rounded-panel outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
      >
        <div ref={hero} className="px-6 pt-8 pb-6">
          <p className="text-label font-medium leading-5 text-ink-muted">The bakery on Mill Lane</p>
          <h3 className="mt-1 text-heading font-medium leading-8 tracking-[-0.02em] text-ink">Bread from the village oven</h3>
          <p className="mt-2 max-w-[460px] text-body leading-5 text-ink-muted">Scroll this page. The signup pill slides up once this block has left the top, and tucks away again near the footer.</p>
        </div>
        <div className="flex flex-col gap-3 px-6 pb-6">
          {BREADS.map((f) => (
            <section key={f.title} className="rounded-control bg-panel p-4 shadow-resting">
              <h4 className="text-body-lg font-medium leading-5 text-ink">{f.title}</h4>
              <p className="mt-1 text-body leading-5 text-ink-muted">{f.text}</p>
            </section>
          ))}
        </div>
        <footer ref={footer} className="flex items-center justify-between gap-3 border-t border-line px-6 py-5">
          <p className="text-label leading-5 text-ink-muted">Mill Lane Bakery, open Tuesday to Saturday</p>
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
        title="Hear when holiday orders open"
        description="One email, the day the order form goes up."
        onJoin={join}
      />
    </div>
  );
}
