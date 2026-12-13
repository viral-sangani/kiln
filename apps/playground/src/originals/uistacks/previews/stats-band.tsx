/* The same scene as Kiln's stats-band demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: the map, trend, uptime and distribution visuals. */
import { StatsBand } from "../components/marketing/stats-band";

// ─── Stats band ─────────────────────────────────────────────────────────────────────────────────
export default function StatsBandExample() {
  return (
    <StatsBand
      eyebrow="Kiln in production"
      title="Built for teams that ship every week"
      description="Figures from the last 90 days across every workspace."
      stats={[
        { value: 3200, suffix: "+", label: "Teams", detail: "In 41 countries, from two-person studios up" },
        {
          value: 1.8,
          decimals: 1,
          suffix: "M",
          label: "Weekly installs",
          detail: "Up from 1.1M in June",
        },
        { value: 99.98, decimals: 2, suffix: "%", label: "Docs uptime", detail: "Two short incidents, both in October" },
        {
          value: 3.1,
          decimals: 1,
          suffix: " KB",
          label: "Median component size",
          detail: "Gzipped, with its styles",
        },
      ]}
    />
  );
}
