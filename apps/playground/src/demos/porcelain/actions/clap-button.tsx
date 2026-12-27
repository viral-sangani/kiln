"use client";

import { ClapButton } from "@kiln/ui/porcelain";
import { useState } from "react";

// ─── Clap button ────────────────────────────────────────────────────────────────────────────────
export default function ClapButtonDemo() {
  const [claps, setClaps] = useState(0);
  return (
    <div className="flex flex-col items-center gap-3">
      {/* Press for one clap, or hold for a stream of them. */}
      <ClapButton
        defaultCount={1204}
        claps={claps}
        onClapsChange={setClaps}
        maxClaps={50}
        describeCount={(count, mine) => `${count} claps, ${mine} from you`}
        aria-label="Clap for this story"
      />
      <p className="text-caption text-ink-muted">{claps === 0 ? "Press, or hold to keep clapping" : `You clapped ${claps} of 50 times`}</p>
    </div>
  );
}
