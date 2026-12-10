import { Button, Confetti, ContentResolve, type ResolveOrder } from "@kiln/ui/porcelain";
import { PartyPopper, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import type { Demo } from "../types";

// ─── Confetti ───────────────────────────────────────────────────────────────────────────────────

function ConfettiDemo() {
  // Each counter fires its confetti when it goes up, so nothing falls until a button is pressed.
  const [burst, setBurst] = useState(0);
  const [cannons, setCannons] = useState(0);
  return (
    // `contained` keeps the pieces inside this positioned box instead of over the whole page.
    <div className="relative flex min-h-56 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-panel bg-inset p-6 text-center">
      <div>
        <p className="text-lead font-medium leading-6 text-ink">Invoice INV-2048 is paid</p>
        <p className="mt-1 text-body leading-5 text-ink-muted">$2,400.00 received from Larkfield Studio.</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Confetti fire={burst} contained>
          <Button leadingIcon={<PartyPopper />} onClick={() => setBurst((n) => n + 1)}>
            Celebrate
          </Button>
        </Confetti>
        <Button variant="secondary" onClick={() => setCannons((n) => n + 1)}>
          Fire cannons
        </Button>
      </div>
      <Confetti fire={cannons} mode="cannons" contained />
    </div>
  );
}

// ─── Content resolve ────────────────────────────────────────────────────────────────────────────

const SUMMARIES = [
  {
    title: "Revenue up 12% on last week",
    body: "Card payments drove most of the lift, led by the new annual plan. Refunds held steady at 0.8% of orders.",
    tags: ["Payments", "Annual plan", "Refunds"],
  },
  {
    title: "Signups are back above target",
    body: "Trial starts rose to 1,140 after the pricing page change. Most new teams came from the docs and search.",
    tags: ["Signups", "Pricing", "Search"],
  },
  {
    title: "Support load fell by a fifth",
    body: "Median first reply is down to 38 minutes. Billing questions dropped most after the invoice redesign.",
    tags: ["Support", "Billing", "Invoices"],
  },
];

// Each regenerate reveals the next summary in the next order, so all three can be compared.
const ORDERS: { order: ResolveOrder; text: string }[] = [
  { order: "flow", text: "in reading order" },
  { order: "random", text: "in a random order" },
  { order: "together", text: "all at once" },
];

function ContentResolveDemo() {
  const [round, setRound] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("Summary is up to date.");
  const summary = SUMMARIES[round % SUMMARIES.length];
  const order = ORDERS[round % ORDERS.length];

  // A pretend model call: the new summary is "written" for a moment, then resolves in.
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => {
      setLoading(false);
      setStatus(`Revealing ${order.text}…`);
    }, 1600);
    return () => clearTimeout(t);
  }, [loading, order.text]);

  const regenerate = () => {
    setRound((r) => r + 1);
    setLoading(true);
    setStatus("Writing a new summary…");
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <ContentResolve loading={loading} order={order.order} onResolved={() => setStatus("Summary is up to date.")}>
        <article className="rounded-panel bg-panel p-5 shadow-resting">
          <p className="text-caption leading-4 text-ink-muted">Weekly summary · Nov 30 – Dec 6</p>
          <h3 className="mt-1 text-title-sm font-medium leading-6 tracking-[-0.01em] text-ink">{summary.title}</h3>
          <p className="mt-2 text-body leading-5 text-ink-muted">{summary.body}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {summary.tags.map((tag) => (
              <span key={tag} className="rounded-chip bg-tint px-2.5 py-0.5 text-caption font-medium leading-4 text-ink-muted">
                {tag}
              </span>
            ))}
          </div>
        </article>
      </ContentResolve>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" leadingIcon={<RefreshCw />} loading={loading} onClick={regenerate}>
          Regenerate
        </Button>
        <p className="text-label leading-5 text-ink-muted">{status}</p>
      </div>
    </div>
  );
}

export const effectsDemos: Demo[] = [
  {
    slug: "confetti",
    name: "Confetti",
    category: "effects",
    origin: "ported",
    summary: "A burst from a button or two cannons from the corners, kept inside its box; a quiet sparkle under reduced motion.",
    keywords: ["celebration", "confetti", "success animation", "party", "delight", "fireworks"],
    render: () => <ConfettiDemo />,
  },
  {
    slug: "content-resolve",
    name: "Content resolve",
    category: "effects",
    origin: "ported",
    summary: "Shows content as skeleton bars in their real places while it is made, then wipes each piece in under a soft light.",
    keywords: ["loading reveal", "skeleton", "AI generating", "shimmer", "content placeholder", "streaming reveal"],
    render: () => <ContentResolveDemo />,
  },
];
