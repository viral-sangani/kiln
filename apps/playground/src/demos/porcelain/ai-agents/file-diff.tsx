"use client";

import { Button } from "@kiln/ui/porcelain";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { FileDiff, fileDiffLines, type FileDiffDecision } from "@kiln/ui/porcelain";
import { useEffect } from "react";

/* File diff: an agent's edit to the shipping rules, waiting for review. Accept or reject it, or replay the edit to
   watch it stream in. The unchanged middle of the file is folded. */
const PRICING_DIFF = `--- a/src/lib/pricing.ts
+++ b/src/lib/pricing.ts
@@ -1,24 +1,26 @@
 import { roundCents } from "./money";
 import type { Cart, Plan } from "./types";

 const TAX_RATE = 0.08;
-const FREE_SHIPPING_OVER = 50;
+const FREE_SHIPPING_OVER = 75;
+const SHIPPING_FLAT = 6.5;

 export function subtotal(cart: Cart) {
   return cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
 }

 export function tax(cart: Cart) {
   return roundCents(subtotal(cart) * TAX_RATE);
 }

 export function discount(cart: Cart, plan: Plan) {
   if (plan.tier === "free") return 0;
   return roundCents(subtotal(cart) * plan.discount);
 }

 export function shipping(cart: Cart) {
-  return subtotal(cart) >= FREE_SHIPPING_OVER ? 0 : 5;
+  if (cart.items.length === 0) return 0;
+  return subtotal(cart) >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FLAT;
 }`;

const PRICING_LINES = fileDiffLines(PRICING_DIFF);

export default function FileDiffDemo() {
  const [shown, setShown] = useState(PRICING_LINES.length);
  const [decision, setDecision] = useState<FileDiffDecision>("pending");
  const streaming = shown < PRICING_LINES.length;
  // While replaying, the agent writes a line every 60ms.
  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setShown((n) => n + 1), 60);
    return () => clearTimeout(timer);
  }, [streaming, shown]);
  const replay = () => {
    setDecision("pending");
    setShown(1);
  };
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <FileDiff
        file="src/lib/pricing.ts"
        lines={PRICING_LINES.slice(0, shown)}
        status={streaming ? "streaming" : "complete"}
        decision={decision}
        onDecisionChange={setDecision}
        note="Raises the free shipping threshold to $75 and stops charging shipping on an empty cart."
      />
      <Button size="sm" variant="ghost" leadingIcon={<RotateCcw />} onClick={replay}>
        Replay the edit
      </Button>
    </div>
  );
}
