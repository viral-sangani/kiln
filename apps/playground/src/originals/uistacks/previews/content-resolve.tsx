/* The same scene as Kiln's content-resolve demo, built from the UI Stacks original. */
import { Button } from "../components/actions/button";
import { ContentResolve, type ResolveOrder } from "../components/effects/content-resolve";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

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

export default function ContentResolveDemo() {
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
        <article className="rounded-[20px] bg-surface p-5 shadow-[var(--shadow-card)]">
          <p className="text-[12px] leading-4 text-fg-muted">Weekly summary · Nov 30 – Dec 6</p>
          <h3 className="mt-1 text-[18px] font-medium leading-6 tracking-[-0.01em] text-fg">{summary.title}</h3>
          <p className="mt-2 text-[14px] leading-5 text-fg-muted">{summary.body}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {summary.tags.map((tag) => (
              <span key={tag} className="rounded-[8px] bg-muted px-2.5 py-0.5 text-[12px] font-medium leading-4 text-fg-muted">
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
        <p className="text-[13px] leading-5 text-fg-muted">{status}</p>
      </div>
    </div>
  );
}
