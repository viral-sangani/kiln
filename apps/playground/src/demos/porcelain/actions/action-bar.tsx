"use client";

import { ActionBar } from "@kilnui/react/porcelain";
import { Lock, LockOpen, Pause, Play, Truck } from "lucide-react";
import { useState } from "react";

/* Two bars from a plant shop's phone app: the apps its assistant can reach, and a delivery that is on the road. */
export default function ActionBarDemo() {
  const [locked, setLocked] = useState(false);
  const [paused, setPaused] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ActionBar
        title={locked ? "Every app is locked" : "4 apps open"}
        description={locked ? undefined : "They lock at 8 PM"}
        action={{ label: locked ? "Unlock" : "Lock all", icon: locked ? <LockOpen /> : <Lock />, onClick: () => setLocked(!locked) }}
      />
      <ActionBar
        icon={<Truck />}
        title={paused ? "Updates paused" : "Van is 12 minutes away"}
        description="Order 1184, two ficus trees"
        action={{ label: paused ? "Resume" : "Pause", icon: paused ? <Play /> : <Pause />, onClick: () => setPaused(!paused) }}
      />
    </div>
  );
}
