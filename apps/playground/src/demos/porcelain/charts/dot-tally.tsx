"use client";

import { Button, DotTally } from "@kilnui/react/porcelain";
import { Plus } from "lucide-react";
import { useState } from "react";

/* Jobs done today out of 28 planned, one dot each. Add one to see it land in the accent. */
const PLANNED = 28;

export default function DotTallyDemo() {
  const [done, setDone] = useState(17);
  return (
    <div className="w-full max-w-xs rounded-panel bg-panel p-5 text-ink shadow-resting">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-label text-ink-muted">Done today</p>
          <p className="text-[3.5rem] font-semibold leading-none tracking-[-0.05em] tabular-nums">{done}</p>
        </div>
        <DotTally className="pt-1" value={done} total={PLANNED} label="Jobs done today" size="lg" />
      </div>
      <div className="mt-5 flex items-center justify-between">
        <p className="text-label text-ink-muted">{PLANNED - done} to go</p>
        <Button size="sm" variant="secondary" leadingIcon={<Plus />} disabled={done === PLANNED} onClick={() => setDone(done + 1)}>
          Finish one
        </Button>
      </div>
    </div>
  );
}
