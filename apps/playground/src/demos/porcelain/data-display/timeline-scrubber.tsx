import { TimelineScrubber, type TimelineScrubberEvent } from "@kilnui/react/porcelain";

/* Timeline scrubber: a product's release history, each card with a small chart of the week after. */
function Bars({ values, tone }: { values: number[]; tone: string }) {
  return (
    <div className="flex h-full items-end gap-1.5 p-4">
      {values.map((value, i) => (
        <span key={i} className={`flex-1 rounded-t-micro ${tone}`} style={{ height: `${value}%` }} />
      ))}
    </div>
  );
}

const RELEASES: TimelineScrubberEvent[] = [
  { id: "alpha", date: "2023-02-14", title: "Private alpha", media: <Bars values={[12, 18, 16, 24, 30, 28, 34]} tone="bg-viz-1" />, meta: "40 testers" },
  { id: "editor", date: "2023-06-02", title: "The new editor", media: <Bars values={[30, 34, 42, 40, 52, 58, 61]} tone="bg-viz-2" />, meta: "2.1k sign-ups" },
  { id: "beta", date: "2023-11-20", title: "Public beta", media: <Bars values={[40, 55, 62, 70, 68, 76, 84]} tone="bg-viz-3" />, meta: "9.8k sign-ups" },
  { id: "teams", date: "2024-03-04", title: "Teams and roles", media: <Bars values={[52, 50, 58, 66, 72, 70, 78]} tone="bg-viz-4" />, meta: "312 teams" },
  { id: "mobile", date: "2024-09-17", title: "Mobile apps", media: <Bars values={[44, 60, 74, 80, 86, 90, 94]} tone="bg-viz-5" />, meta: "4.6★ average" },
  { id: "v2", date: "2025-04-08", title: "Version 2.0", media: <Bars values={[60, 66, 78, 84, 88, 92, 98]} tone="bg-viz-1" />, meta: "1.2M pages" },
];

export default function TimelineScrubberExample() {
  return <TimelineScrubber events={RELEASES} defaultValue="beta" height={440} aria-label="Release history" />;
}
