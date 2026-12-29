import { RingStats } from "@kilnui/react/porcelain";

// Ring stats: is the Tyne and Wear Metro meeting this period's targets? Engineering work is already done.
export default function PeriodTargets() {
  return (
    <RingStats
      className="max-w-md"
      size={172}
      title="Tyne and Wear Metro"
      description="Period 9 targets · Nov 8 – Dec 5"
      rings={[
        { label: "Trains run", value: 9804, goal: 9900 },
        { label: "On time", value: 88.6, goal: 92, format: (v) => `${v.toFixed(1)}%` },
        { label: "Track jobs done", value: 14, goal: 12 },
      ]}
    />
  );
}
