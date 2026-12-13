/* The same scene as Kiln's kbd demo, built from the UI Stacks original. */
import { Kbd, KbdCombo } from "../components/data-display/kbd";
import { useEffect, useState } from "react";

/** The card most of these demos sit on, the way they would in an app. */
const panel = "w-full rounded-[20px] bg-surface p-4 shadow-[var(--shadow-card)]";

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
        <p className="text-[14px] font-medium leading-5 text-fg">Keyboard shortcuts</p>
        <span className="flex items-center gap-1.5 text-[12px] leading-4 text-fg-muted">
          Open with
          <Kbd variant="soft" size="md" pressed={held.includes("?")}>
            ?
          </Kbd>
        </span>
      </div>
      <ul className="mt-2 divide-y divide-border">
        {SHORTCUTS.map((s) => (
          <li key={s.action} className="flex items-center justify-between gap-3 py-2">
            <span className="text-[14px] leading-5 text-fg">{s.action}</span>
            <KbdCombo keys={s.keys} separator={s.separator} pressed={held} />
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <p className="flex flex-wrap items-center gap-1 text-[12px] leading-4 text-fg-muted">
          Hold <Kbd>⌘</Kbd> or press <Kbd>G</Kbd> to see the keys go down.
        </p>
        {/* Inverse keys sit on dark fills, like this tooltip. */}
        <span className="inline-flex items-center gap-2 rounded-[14px] bg-inverse px-2.5 py-1.5 text-[12px] leading-4 text-inverse-fg shadow-[var(--shadow-overlay)]">
          Search
          <KbdCombo keys={["⌘", "K"]} variant="inverse" pressed={held} />
        </span>
      </div>
    </div>
  );
}
