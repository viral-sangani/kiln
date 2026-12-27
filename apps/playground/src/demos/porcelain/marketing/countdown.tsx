"use client";

import { Countdown } from "@kilnui/react/porcelain";
import { useEffect, useState } from "react";

/* Countdown: when Saturday's orders close, a compact pill for the next tray, and one inside a sentence. */
const MINUTE = 60_000;

export default function CountdownDemo() {
  // The targets are set once the page is in the browser, so the server and the first render agree; until then the
  // countdowns hold their place.
  const [orders, setOrders] = useState<number>(NaN);
  const [tray, setTray] = useState<number>(NaN);
  const [buns, setBuns] = useState<number>(NaN);
  useEffect(() => {
    const now = Date.now();
    setOrders(now + ((1 * 24 + 7) * 60 + 18) * MINUTE);
    setTray(now + 14 * MINUTE + 30_000);
    setBuns(now + 12_000);
  }, []);
  return (
    <div className="grid w-full justify-items-center gap-5">
      <Countdown target={orders} units={["days", "hours", "minutes"]} label="Saturday orders close in" />
      <Countdown target={tray} variant="compact" units={["minutes", "seconds"]} label="Next tray out of the oven in" completeLabel="Out of the oven" />
      <p className="m-0 text-center text-body text-ink-muted">
        The cinnamon knots come out in <Countdown target={buns} variant="inline" units={["minutes", "seconds"]} completeLabel="a moment ago" label="Cinnamon knots out in" />.{" "}
        <button type="button" className="rounded-micro text-ink underline decoration-ink-faint underline-offset-[3px] outline-none hover:decoration-current focus-visible:ring-2 focus-visible:ring-signal" onClick={() => setBuns(Date.now() + 12_000)}>
          Bake another tray
        </button>
      </p>
    </div>
  );
}
