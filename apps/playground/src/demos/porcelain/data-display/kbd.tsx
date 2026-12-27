"use client";

import { Kbd, KbdCombo } from "@kilnui/react/porcelain";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-panel bg-panel p-4 shadow-resting";

// ─── Kbd ────────────────────────────────────────────────────────────────────────────────────────
const SHORTCUTS: { action: string; keys: string[]; separator?: string }[] = [
  { action: "Search everything", keys: ["⌘", "K"] },
  { action: "New invoice", keys: ["C"] },
  { action: "Go to inbox", keys: ["G", "I"], separator: "then" },
  { action: "Send the invoice", keys: ["⌘", "↵"] },
  { action: "Close the panel", keys: ["⎋"] },
];

const KEY_GLYPHS: Record<string, string> = { Meta: "⌘", Control: "⌃", Alt: "⌥", Shift: "⇧", Enter: "↵", Escape: "⎋", Backspace: "⌫", Tab: "⇥" };

const keyLabel = (key: string) => KEY_GLYPHS[key] ?? (key.length === 1 ? key.toUpperCase() : key);

export default function KbdDemo() {
  // The keys held down right now, as the labels the chips show.
  const [held, setHeld] = useState<string[]>([]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = keyLabel(e.key);
      setHeld((now) => (now.includes(k) ? now : [...now, k]));
    };
    const up = (e: KeyboardEvent) => {
      // macOS sends no keyup for other keys while ⌘ is down, so letting go of ⌘ releases everything.
      if (e.key === "Meta") return setHeld([]);
      const k = keyLabel(e.key);
      setHeld((now) => now.filter((x) => x !== k));
    };
    const release = () => setHeld([]);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, []);

  return (
    <div className={panel}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-body font-medium leading-5 text-ink">Keyboard shortcuts</p>
        <span className="flex items-center gap-1.5 text-caption leading-4 text-ink-muted">
          Open with
          <Kbd variant="soft" size="md" pressed={held.includes("?")}>
            ?
          </Kbd>
        </span>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {SHORTCUTS.map((s) => (
          <li key={s.action} className="flex items-center justify-between gap-3 py-2">
            <span className="text-body leading-5 text-ink">{s.action}</span>
            <KbdCombo keys={s.keys} separator={s.separator} pressed={held} />
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <p className="flex flex-wrap items-center gap-1 text-caption leading-4 text-ink-muted">
          Hold <Kbd>⌘</Kbd> or press <Kbd>G</Kbd> to see the keys go down.
        </p>
        {/* Inverse keys sit on dark fills, like this tooltip. */}
        <span className="inline-flex items-center gap-2 rounded-control bg-contrast px-2.5 py-1.5 text-caption leading-4 text-on-contrast shadow-floating">
          Search
          <KbdCombo keys={["⌘", "K"]} variant="inverse" pressed={held} />
        </span>
      </div>
    </div>
  );
}
