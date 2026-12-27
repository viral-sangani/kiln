"use client";

import { ToolCall, type ToolCallStatus } from "@kilnui/react/porcelain";
import { useEffect, useState } from "react";

/* Three calls from a coding agent fixing the holds queue in a library catalogue. The test run fails first; run it again
   to watch the log stream in and the call fold away when it passes. The catalogue record fetch timed out. */
const SEARCH_ARGS = { query: "holds skipped after check-in at another branch", repo: "shelfmark/catalogue", state: "open" };

const SEARCH_RESULT = [
  { number: 1184, title: "Hold skipped when a book is returned to Eastgate", comments: 9, labels: ["bug", "holds"] },
  { number: 1201, title: "Patron at Harbor never notified for a DVD on hold", comments: 3, labels: ["bug", "notices"] },
];

const FAILING_LOG = [
  "$ pnpm test holds",
  " ✓ places a hold at the patron's branch (4 tests) 38ms",
  " ✗ fills a hold when the item is checked in elsewhere",
  "   Expected: { holdFor: 'P-20417', routeTo: 'harbor' }",
  "   Received: { shelve: 'eastgate' }",
  "     at test/holds/queue.test.ts:62:7",
  "",
  " Test files  1 failed (2)",
  "      Tests  1 failed | 11 passed (12)",
].join("\n");

const PASSING_LOG = [
  "$ pnpm test holds",
  " ✓ places a hold at the patron's branch (4 tests) 38ms",
  " ✓ fills a hold when the item is checked in elsewhere (3 tests) 22ms",
  " ✓ skips suspended holds (2 tests) 9ms",
  " ✓ sends the right notice (3 tests) 17ms",
  "",
  " Test files  2 passed (2)",
  "      Tests  12 passed (12)",
];

export default function ToolCallDemo() {
  const [tests, setTests] = useState<{ status: ToolCallStatus; lines: number }>({ status: "failed", lines: 0 });
  // The run prints a line at a time, then passes.
  useEffect(() => {
    if (tests.status !== "running") return;
    const timer = setTimeout(() => setTests((t) => (t.lines < PASSING_LOG.length ? { ...t, lines: t.lines + 1 } : { ...t, status: "done" })), 420);
    return () => clearTimeout(timer);
  }, [tests]);
  const failed = tests.status === "failed";
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <ToolCall name="github.search_issues" title="Search open issues about holds" kind="search" duration={840} args={SEARCH_ARGS} result={SEARCH_RESULT} />
      <ToolCall
        name="shell"
        title="Run the holds tests"
        kind="terminal"
        status={tests.status}
        duration={tests.status === "running" ? undefined : failed ? 2410 : 2980}
        result={failed ? FAILING_LOG : PASSING_LOG.slice(0, tests.lines).join("\n")}
        resultFormat="terminal"
        error={failed ? "Exited with code 1: one test failed." : undefined}
        onRetry={() => setTests({ status: "running", lines: 1 })}
      />
      <ToolCall
        name="web.fetch"
        title="Read the catalogue record"
        kind="request"
        status="failed"
        duration={10000}
        args={{ url: "https://catalogue.example.org/api/records/b2219034.marc" }}
        error="The request timed out after 10 seconds. The catalogue server may be busy."
      />
    </div>
  );
}
