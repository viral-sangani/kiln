/* The same scene as Kiln's ring-stats demo, built from the UI Stacks original. */
import { RingStats } from "../components/charts/ring-stats";

export default function RingStatsExample() {
  return (
    <RingStats
      title="Weekly goals"
      description="Dec 7 – 13 · Sales team"
      rings={[
        { label: "Calls", value: 142, goal: 180 },
        { label: "Demos booked", value: 19, goal: 15 },
        { label: "Revenue closed", value: 36400, goal: 50000, format: (v) => `$${Math.round(v / 100) / 10}K` },
      ]}
    />
  );
}
