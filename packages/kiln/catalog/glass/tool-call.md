# Tool call

Liquid Glass theme · AI agents · component · ported from beUI (MIT)

One call an AI agent makes to a tool, with its status and timing, and its arguments and result folded underneath.

```tsx
import { ToolCall } from "@kiln/ui/glass";
```

Search words: function call, tool result, tool use, MCP call, terminal output, agent step, collapsible log.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { ToolCall, type ToolCallStatus } from "@kiln/ui/glass";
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
```

## API

### ToolCall

`ToolCall(props: ToolCallProps)`. Defaults: `kind = "tool"`, `status = "done"`, `defaultOpen = false`, `collapseOnComplete = true`, `maxHeight = 240`, `copyable = true`, `argumentsLabel = "Arguments"`, `resultLabel = "Result"`, `copyLabel = "Copy result"`, `retryLabel = "Run again"`, `waitingLabel = "Waiting for the result…"`, `className = ""`.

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
  /** Status words, e.g. `{ done: "Finished" }`. English by default. */
  statusLabels?: Partial<Record<ToolCallStatus, string>>;
  /** The heading over the arguments, e.g. "Input". */
  argumentsLabel?: string;
  /** The heading over the result, e.g. "Output". */
  resultLabel?: string;
  /** Names the Copy button, e.g. "Copy output". */
  copyLabel?: string;
  /** Names the Run again button, e.g. "Retry search". */
  retryLabel?: string;
  /** Shown while a running call has no result yet, e.g. "Waiting for the API…". */
  waitingLabel?: string;
}
```

### Types

```ts
export type ToolCallStatus = "pending" | "running" | "done" | "failed" | "canceled";

export type ToolCallKind = "tool" | "terminal" | "request" | "search" | "file";

export type ToolCallResultFormat = "text" | "json" | "terminal";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/tool-call.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/ai-agents/tool-call` in the playground.
