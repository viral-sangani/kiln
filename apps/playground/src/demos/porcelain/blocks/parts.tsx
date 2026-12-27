import { Delta, Panel, Sparkline } from "@kiln/ui/porcelain/blocks";

const SIGNUPS = [72, 75, 71, 80, 84, 79, 88, 86, 91, 95, 90, 98, 101, 104];

export default function PartsExample() {
  return (
    <Panel level={3} title="Signups" description="Last 14 days" action={<Delta value={8.2} comparison="vs prior 14 days" />}>
      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="text-display-sm font-semibold leading-9 tracking-[-0.02em] text-ink tabular-nums">1,284</p>
        <Sparkline values={SIGNUPS} width={140} height={40} label="Daily signups rose from 72 to 104 over 14 days" />
      </div>
    </Panel>
  );
}
