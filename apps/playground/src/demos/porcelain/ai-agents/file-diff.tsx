"use client";

import { Button, FileDiff, fileDiffLines, type FileDiffDecision } from "@kilnui/react/porcelain";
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
