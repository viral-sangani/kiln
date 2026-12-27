"use client";

import { useState } from "react";
import { ToolCall, type ToolCallStatus } from "@kiln/ui/porcelain";
import { useEffect } from "react";

/* Tool call: three calls from a support agent's turn. Run the tests again to watch the log stream in and the call
   fold away when it passes; the failed request can be run again too. */
const ORDER_ARGS = { orderId: "ORD-48213", include: ["items", "shipping"] };

const ORDER_RESULT = { id: "ORD-48213", status: "shipped", carrier: "Parcelway", eta: "2026-12-14", items: 3, total: 128.4 };

const TEST_LOG = [
  "$ pnpm test checkout",
  " ✓ cart totals (12 tests) 84ms",
  " ✓ promo codes (7 tests) 41ms",
  " ✓ shipping rules (9 tests) 63ms",
  "",
  " Test files  3 passed (3)",
  "      Tests  28 passed (28)",
];

const TRACKING_PAGE = "Parcelway tracking · ORD-48213\nIn transit: left the Reno sorting centre at 06:12.\nExpected delivery: Monday 14 December.";

export default function ToolCallDemo() {
  const [tests, setTests] = useState<{ status: ToolCallStatus; lines: number }>({ status: "done", lines: TEST_LOG.length });
  const [tracking, setTracking] = useState<ToolCallStatus>("failed");
  // The test run prints a line at a time, then passes.
  useEffect(() => {
    if (tests.status !== "running") return;
    const timer = setTimeout(() => setTests((t) => (t.lines < TEST_LOG.length ? { ...t, lines: t.lines + 1 } : { ...t, status: "done" })), 450);
    return () => clearTimeout(timer);
  }, [tests]);
  // This time the tracking page answers.
  useEffect(() => {
    if (tracking !== "running") return;
    const timer = setTimeout(() => setTracking("done"), 1600);
    return () => clearTimeout(timer);
  }, [tracking]);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <ToolCall name="orders.lookup" title="Look up order ORD-48213" kind="request" duration={640} args={ORDER_ARGS} result={ORDER_RESULT} />
      <ToolCall
        name="shell"
        title="Run the checkout tests"
        kind="terminal"
        status={tests.status}
        duration={tests.status === "done" ? 3150 : undefined}
        result={TEST_LOG.slice(0, tests.lines).join("\n")}
        resultFormat="terminal"
        onRetry={() => setTests({ status: "running", lines: 1 })}
      />
      <ToolCall
        name="web.fetch"
        title="Read the tracking page"
        kind="search"
        status={tracking}
        duration={tracking === "failed" ? 5000 : tracking === "done" ? 1600 : undefined}
        args={{ url: "https://track.parcelway.example/ORD-48213" }}
        result={tracking === "done" ? TRACKING_PAGE : undefined}
        error="The request timed out after 5s."
        onRetry={() => setTracking("running")}
      />
    </div>
  );
}
