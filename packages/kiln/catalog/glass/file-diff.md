# File diff

Liquid Glass theme · AI agents · component · ported from beUI (MIT)

An agent's change to one file as a unified diff, with line numbers, folded unchanged lines and accept or reject.

```tsx
import { FileDiff, fileDiffLines } from "@kilnui/react/glass";
```

Search words: code diff, unified diff, code review, patch, changes, git diff, accept changes, edit preview.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, FileDiff, fileDiffLines, type FileDiffDecision } from "@kilnui/react/glass";
import { RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

/* A coding agent's fix to a library catalogue's holds queue, waiting for review: replay it to watch the edit stream in.
   Below it, a 300-line change to the loan rules scrolls inside its own box instead of stretching the page. */
const QUEUE_DIFF = `--- a/src/holds/queue.ts
+++ b/src/holds/queue.ts
@@ -12,22 +12,25 @@
 import type { Hold, Item, Branch } from "../types";
 import { notifyPatron } from "../notices";

 export function nextHold(item: Item, holds: Hold[]): Hold | undefined {
-  return holds
-    .filter((hold) => hold.pickupBranch === item.homeBranch)
-    .sort((a, b) => a.placedAt - b.placedAt)[0];
+  // Any branch can fill a hold: the item travels to the patron's pickup branch.
+  return holds
+    .filter((hold) => hold.status === "waiting" && !hold.suspendedUntil)
+    .sort((a, b) => a.placedAt - b.placedAt)[0];
 }

 export function checkIn(item: Item, at: Branch, holds: Hold[]) {
   const hold = nextHold(item, holds);
   if (!hold) return { shelve: at.id };
-  return { holdFor: hold.patronId, shelve: at.id };
+  const inTransit = hold.pickupBranch !== at.id;
+  notifyPatron(hold.patronId, inTransit ? "on-its-way" : "ready");
+  return { holdFor: hold.patronId, routeTo: hold.pickupBranch, inTransit };
 }`;

const QUEUE_LINES = fileDiffLines(QUEUE_DIFF);

const BRANCHES = ["central", "eastgate", "harbor", "millbrook", "northfield", "old-town", "riverside", "southport", "westwood", "oak-hill", "lakeview", "elm-park", "bridgeton", "fairmont", "kingsley", "marlow", "pinecrest", "queensway", "redcliffe", "stonebridge", "thornbury", "upton", "valley", "whitmore", "yarrow"];
const FORMATS = ["book", "large-print", "audiobook", "dvd", "magazine", "board-game"];
const rule = (branch: string, format: string, renewals: number) => `  { "branch": "${branch}", "format": "${format}", "loanDays": ${format === "dvd" || format === "magazine" ? 7 : 21}, "renewals": ${renewals} },`;
const ROWS = BRANCHES.flatMap((b) => FORMATS.map((f) => [b, f] as const));
const RULES_DIFF = [
  "--- a/config/loan-rules.json",
  "+++ b/config/loan-rules.json",
  `@@ -1,${ROWS.length + 2} +1,${ROWS.length + 2} @@`,
  " [",
  ...ROWS.flatMap(([b, f]) => [`-${rule(b, f, 2)}`, `+${rule(b, f, 3)}`]),
  " ]",
].join("\n");

export default function FileDiffDemo() {
  const [shown, setShown] = useState(QUEUE_LINES.length);
  const [decision, setDecision] = useState<FileDiffDecision>("pending");
  const streaming = shown < QUEUE_LINES.length;
  // While replaying, the agent writes a line every 60ms.
  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setShown((n) => n + 1), 60);
    return () => clearTimeout(timer);
  }, [streaming, shown]);
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <FileDiff
        file="src/holds/queue.ts"
        lines={QUEUE_LINES.slice(0, shown)}
        status={streaming ? "streaming" : "complete"}
        decision={decision}
        onDecisionChange={setDecision}
        note="Lets any branch fill a hold and routes the item to the patron's pickup branch, so returns to another branch no longer skip the queue."
      />
      <Button
        size="sm"
        variant="ghost"
        leadingIcon={<RotateCcw />}
        onClick={() => {
          setDecision("pending");
          setShown(1);
        }}
      >
        Replay the edit
      </Button>
      <FileDiff file="config/loan-rules.json" diff={RULES_DIFF} maxHeight={280} note="Every branch allows three renewals from January, as the board decided." />
    </div>
  );
}
```

## API

### FileDiff

`FileDiff(props: FileDiffProps)`. Defaults: `status = "complete"`, `context = 3`, `defaultOpen = true`, `copyable = true`, `maxHeight = 360`, `className = ""`.

```ts
export interface FileDiffProps extends Omit<ComponentProps<"div">, "children"> {
  /** The file's path, e.g. "src/lib/billing.ts". */
  file: string;
  /** The diff line by line. Leave it out and pass `diff` instead. */
  lines?: FileDiffLine[];
  /** A unified diff, e.g. the output of `git diff`; its hunk headers set the line numbers. Used when `lines` is not set. */
  diff?: string;
  /** Colours the code. Default: worked out from the file's extension, e.g. "ts" for billing.ts. */
  language?: CodeLanguage;
  /** "streaming" while the agent is still writing the edit: new lines fade in and the view follows them. */
  status?: FileDiffStatus;
  /** Unchanged lines kept around each change; longer unchanged runs fold behind a button. */
  context?: number;
  /** Whether the diff is open (controlled). */
  open?: boolean;
  /** Whether the diff starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the header opens or closes the diff. */
  onOpenChange?: (open: boolean) => void;
  /** The review decision (controlled). Setting it, or any decision handler, shows the Accept and Reject buttons. */
  decision?: FileDiffDecision;
  /** The starting review decision (uncontrolled), e.g. "pending". */
  defaultDecision?: FileDiffDecision;
  /** Called with "accepted" or "rejected" when someone decides. */
  onDecisionChange?: (decision: FileDiffDecision) => void;
  /** Called when Accept is pressed. */
  onAccept?: () => void;
  /** Called when Reject is pressed. */
  onReject?: () => void;
  /** Show a Copy button for the diff, as unified diff text. */
  copyable?: boolean;
  /** Scroll the lines past this height, in px, e.g. 360. */
  maxHeight?: number;
  /** Replaces the words it writes itself, e.g. `{ accept: "Apply", rejected: "Discarded" }`. `{count}` and `{file}` are filled in. */
  labels?: Partial<FileDiffLabels>;
  /** Extra content under the header, e.g. the agent's note on the change. */
  note?: ReactNode;
}
```

### Also exported

```ts
/**
 * Lines from a unified diff (`git diff`, `diff -u`): file headers are skipped, each `@@ -a,b +c,d @@` header sets the
 * line numbers, and `\ No newline at end of file` is dropped. Text with no hunk header is read from line 1.
 */
function fileDiffLines(diff: string): FileDiffLine[]

/** Every word a FileDiff shows or announces. `{count}` and `{file}` are filled in. */
const fileDiffLabels // 26 keys
```

### Types

```ts
export type FileDiffLineType = "added" | "removed" | "context";

export type FileDiffStatus = "streaming" | "complete";

export type FileDiffDecision = "pending" | "accepted" | "rejected";

export interface FileDiffLine {
  /** A stable key, so streamed lines keep their place. Defaults to the line's position. */
  id?: string;
  /** Added (+), removed (−) or unchanged. */
  type?: FileDiffLineType;
  /** The line's number in the old file. Counted on from the line before when left out. */
  oldLine?: number;
  /** The line's number in the new file. Counted on from the line before when left out. */
  newLine?: number;
  /** The code, without the + or − marker, e.g. "  return total;". */
  content: string;
}

export type FileDiffLabels = typeof fileDiffLabels;
```

Live demo: https://kiln.sidemaxx.ing/glass/ai-agents/file-diff. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/ai-agents/file-diff.tsx`.
