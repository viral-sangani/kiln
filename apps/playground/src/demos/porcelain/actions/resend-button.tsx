"use client";

import { ResendButton } from "@kiln/ui/porcelain";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Resend button ──────────────────────────────────────────────────────────────────────────────
export default function ResendButtonDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3 text-center">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Check your email</p>
        <p className="text-caption text-ink-muted">We sent a 6-digit code to maya@example.com.</p>
      </div>
      {/* Starts in its cooldown, as right after the first code went out. */}
      <ResendButton seconds={20} onResend={() => wait(800)} />
    </div>
  );
}
