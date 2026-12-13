/* The same scene as Kiln's metric-strip demo, built from the UI Stacks original. */
import { MetricStrip } from "../components/marketing/metric-strip";

export default function MetricStripExample() {
  return (
    <MetricStrip
      aria-label="Kiln in numbers"
      metrics={[
        { value: 74, label: "Components", delta: { text: "+12 since v2.0", trend: "up" } },
        { value: 1.8, decimals: 1, suffix: "M", label: "Weekly installs", delta: { text: "+9.4% vs last month", trend: "up" } },
        { value: 3200, suffix: "+", label: "Teams shipping with Kiln", delta: { text: "+140 this month", trend: "up" } },
        { value: 38, suffix: " KB", label: "CSS, gzipped", delta: { text: "Same as v2.3", trend: "neutral" } },
      ]}
    />
  );
}
