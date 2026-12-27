"use client";

import { ResendButton } from "@kilnui/react/porcelain";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function ResendButtonDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3 text-center">
      <div>
        <p className="text-body font-medium leading-5 text-ink">Check your email</p>
        <p className="text-caption text-ink-muted">Enter the 6-digit code we sent to ines.duarte@example.com to sign in to your recipes.</p>
      </div>
      {/* Starts in its cooldown, as right after the first code went out. */}
      <ResendButton seconds={20} onResend={() => wait(800)} />
    </div>
  );
}
