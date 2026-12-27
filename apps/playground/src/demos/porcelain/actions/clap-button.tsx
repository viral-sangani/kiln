"use client";

import { ClapButton } from "@kilnui/react/porcelain";
import { useState } from "react";

export default function ClapButtonDemo() {
  const [claps, setClaps] = useState(0);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-caption text-ink-muted">From the journal · 6 min read</p>
      <h3 className="text-body-lg font-medium text-ink">Why your rice goes mushy, and the three-finger rule that fixes it</h3>
      <div className="flex items-center gap-3 border-t border-line pt-3">
        {/* Press for one clap, or hold for a stream of them. */}
        <ClapButton defaultCount={1204} claps={claps} onClapsChange={setClaps} maxClaps={50} aria-label="Clap for this article" />
        <p className="text-caption text-ink-muted">{claps === 0 ? "Press, or hold to keep clapping" : `You clapped ${claps} of 50 times`}</p>
      </div>
    </article>
  );
}
