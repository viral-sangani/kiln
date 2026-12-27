"use client";

import { PaintedLogin } from "@kiln/ui/porcelain/blocks";
import { Sprout } from "lucide-react";

// Stands in for a network call in these examples. A signal lets a cancelled passkey prompt stop waiting.
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new Error("Cancelled"));
      },
      { once: true },
    );
  });

const linkClass =
  "rounded-chip font-medium text-ink underline underline-offset-4 decoration-rail-strong hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal";

// ─── Painted login ──────────────────────────────────────────────────────────────────────────────
export default function PaintedLoginDemo() {
  return (
    <PaintedLogin
      eyebrow="Log in to"
      title="Where your field notes take root"
      backHref="#home"
      brand={
        <>
          <Sprout aria-hidden size={26} strokeWidth={1.75} />
          Fernleaf
        </>
      }
      tagline="Shared notebooks for people who study the outdoors."
      onSubmit={async ({ password }) => {
        await wait(900);
        if (password.length < 8) throw new Error("That email and password don't match. Any password of 8 or more characters works here.");
      }}
      footer={
        <>
          Don't have an account?{" "}
          <a href="#sign-up" className={linkClass}>
            Sign up
          </a>
        </>
      }
    />
  );
}
