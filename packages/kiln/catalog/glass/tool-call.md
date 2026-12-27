# Tool call

Liquid Glass theme · AI agents · component · ported from beUI (MIT)

One call an AI agent makes to a tool, with its status and timing, and its arguments and result folded underneath.

```tsx
import { ToolCall } from "@kilnui/react/glass";
```

Search words: function call, tool result, tool use, MCP call, terminal output, agent step, collapsible log.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ToolCall, type ToolCallStatus } from "@kilnui/react/glass";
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
```

## API

### ToolCall

`ToolCall(props: ToolCallProps)`. Defaults: `kind = "tool"`, `status = "done"`, `defaultOpen = false`, `collapseOnComplete = true`, `maxHeight = 240`, `copyable = true`, `className = ""`.

```ts
export interface ToolCallProps extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** The tool's name as the model calls it, shown in monospace, e.g. "search_docs". */
  name: string;
  /** What the call does, in words, e.g. "Searched the help center". Leave it out to lead with the name. */
  title?: ReactNode;
  /** Picks the icon when `icon` is not set: "terminal" for shell commands, "request" for HTTP calls, "search", "file". */
  kind?: ToolCallKind;
  /** A 16 px icon in place of the kind's, e.g. `<Database />`. */
  icon?: ReactNode;
  /** Where the call is. A finished call ("done", "failed", "canceled") is announced to screen readers. */
  status?: ToolCallStatus;
  /** How long it took, in milliseconds, e.g. 1240 shows "1.2s". While running without it, the row keeps its own clock. */
  duration?: number;
  /** The arguments the model passed. An object shows as formatted JSON, a string as it is, e.g. `{ query: "refunds" }`. */
  args?: unknown;
  /** What came back. A string shows as text or terminal output; anything else as formatted JSON. */
  result?: unknown;
  /** How to show `result`: "text", "json" or "terminal" (a "$ " line is the command). Default: JSON for objects, text for strings. */
  resultFormat?: ToolCallResultFormat;
  /** Why it failed, shown above the result, e.g. "Rate limited. Try again in 30 seconds." */
  error?: string;
  /** Whether the details are open (controlled). */
  open?: boolean;
  /** Whether the details start open (uncontrolled). They also open when the call starts running. */
  defaultOpen?: boolean;
  /** Called when the details open or close, from the header or from a status change. */
  onOpenChange?: (open: boolean) => void;
  /** Fold the details when a running call finishes. A failed call stays open to show its error. */
  collapseOnComplete?: boolean;
  /** Scroll the result past this height, in px, e.g. 240. */
  maxHeight?: number;
  /** Show a Copy button for the result. */
  copyable?: boolean;
  /** Shows a Run again button once the call has finished. */
  onRetry?: () => void;
  /** Replaces the words it writes itself, e.g. `{ done: "Fertig", copy: "Ausgabe kopieren" }`. English by default. */
  labels?: Partial<ToolCallLabels>;
}
```

### Also exported

```ts
const toolCallLabels: ToolCallLabels = {
  pending: "Waiting",
  running: "Running",
  done: "Done",
  failed: "Failed",
  canceled: "Canceled",
  arguments: "Arguments",
  result: "Result",
  copy: "Copy result",
  retry: "Run again",
  waiting: "Waiting for the result…",
}
```

### Types

```ts
export type ToolCallStatus = "pending" | "running" | "done" | "failed" | "canceled";

export type ToolCallKind = "tool" | "terminal" | "request" | "search" | "file";

export type ToolCallResultFormat = "text" | "json" | "terminal";

/** Words a ToolCall writes itself: one per status, and the names of its parts and buttons. */
export interface ToolCallLabels extends Record<ToolCallStatus, string> {
  /** The heading over the arguments. Default "Arguments". */
  arguments: string;
  /** The heading over the result. Default "Result". */
  result: string;
  /** Names the Copy button. Default "Copy result". */
  copy: string;
  /** Names the Run again button. Default "Run again". */
  retry: string;
  /** Shown while a running call has no result yet. Default "Waiting for the result…". */
  waiting: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-agents/tool-call. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/tool-call.tsx`.
