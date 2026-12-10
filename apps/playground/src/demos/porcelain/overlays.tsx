import { Button, IconButton, Popover, Tooltip } from "@kiln/ui/porcelain";
import { AlarmClock, Bold, Italic, Strikethrough, Undo2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Demo } from "../types";

/* Popover: snooze an inbox thread. Picking a time closes the panel through its `close` API. */

const SNOOZE_TIMES = [
  { id: "later", label: "Later today", when: "6:00 PM" },
  { id: "tomorrow", label: "Tomorrow", when: "9:00 AM" },
  { id: "weekend", label: "This weekend", when: "Sat 9:00 AM" },
  { id: "next-week", label: "Next week", when: "Mon 9:00 AM" },
];

function PopoverDemo() {
  const [snoozed, setSnoozed] = useState<(typeof SNOOZE_TIMES)[number] | null>(null);
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <div className="flex items-center gap-3 rounded-control bg-inset p-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-medium text-ink">Contract renewal for Q1</p>
          <p className="truncate text-label text-ink-muted">Priya Raman · 3 messages</p>
        </div>
        {/* In the body, so a tile that clips its overflow can't cut the panel off. */}
        <Popover
          trigger={
            <Button size="sm" variant="secondary" leadingIcon={<AlarmClock />}>
              Snooze
            </Button>
          }
          title="Snooze this thread"
          description="It leaves your inbox and comes back at the time you pick."
          showClose
          align="end"
          width={300}
          portal
        >
          {({ close }) => (
            <ul className="-mx-2 flex flex-col gap-0.5">
              {SNOOZE_TIMES.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSnoozed(t);
                      close();
                    }}
                    className="flex h-9 w-full items-center justify-between gap-3 rounded-control-sm px-2 text-left text-body text-ink outline-none transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-signal"
                  >
                    <span>{t.label}</span>
                    <span className="text-label tabular-nums text-ink-muted">{t.when}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Popover>
      </div>
      <div className="flex min-h-7 items-center justify-between gap-3 px-1">
        <p aria-live="polite" className="text-label text-ink-muted">
          {snoozed ? `Snoozed until ${snoozed.label.toLowerCase()}, ${snoozed.when}.` : "In your inbox"}
        </p>
        {snoozed && (
          <Button size="xs" variant="ghost" onClick={() => setSnoozed(null)}>
            Undo
          </Button>
        )}
      </div>
    </div>
  );
}

/* Tooltip: a formatting toolbar. One-line tips name each button and its shortcut; Undo gets the larger card. */

type Mark = "bold" | "italic" | "strike";

const MARKS: { id: Mark; label: string; keys: string[]; icon: ReactNode }[] = [
  { id: "bold", label: "Bold", keys: ["⌘", "B"], icon: <Bold /> },
  { id: "italic", label: "Italic", keys: ["⌘", "I"], icon: <Italic /> },
  { id: "strike", label: "Strikethrough", keys: ["⌘", "⇧", "X"], icon: <Strikethrough /> },
];

function TooltipDemo() {
  const [marks, setMarks] = useState<Mark[]>(["italic"]);
  const [history, setHistory] = useState<Mark[][]>([]);
  const toggle = (m: Mark) => {
    setHistory([...history, marks]);
    setMarks(marks.includes(m) ? marks.filter((x) => x !== m) : [...marks, m]);
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setMarks(last);
    setHistory(history.slice(0, -1));
  };
  const style = `${marks.includes("bold") ? "font-semibold" : ""} ${marks.includes("italic") ? "italic" : ""} ${marks.includes("strike") ? "line-through" : ""}`;
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-5">
      <div role="group" aria-label="Text formatting" className="flex items-center gap-1 rounded-control bg-panel p-1 shadow-resting">
        {MARKS.map((m) => (
          <Tooltip key={m.id} content={m.label} shortcut={m.keys}>
            <IconButton
              aria-label={m.label}
              aria-pressed={marks.includes(m.id)}
              variant={marks.includes(m.id) ? "soft" : "ghost"}
              shape="square"
              size="sm"
              onClick={() => toggle(m.id)}
            >
              {m.icon}
            </IconButton>
          </Tooltip>
        ))}
        <span aria-hidden className="mx-1 h-5 w-px bg-line" />
        <Tooltip size="md" placement="bottom" title="Undo" content="Puts back your last formatting change." shortcut={["⌘", "Z"]}>
          <IconButton aria-label="Undo" shape="square" size="sm" disabled={history.length === 0} onClick={undo}>
            <Undo2 />
          </IconButton>
        </Tooltip>
      </div>
      <p className={`text-center text-lead text-ink ${style}`}>Ship the pricing page before the March review.</p>
    </div>
  );
}

export const overlaysDemos: Demo[] = [
  {
    slug: "popover",
    name: "Popover",
    category: "overlays",
    origin: "ported",
    summary: "A small panel anchored to a button, for a quick choice or a short form, that hands focus back when it closes.",
    keywords: ["popover", "dropdown panel", "floating panel", "menu", "quick form", "flyout"],
    render: () => <PopoverDemo />,
  },
  {
    slug: "tooltip",
    name: "Tooltip",
    category: "overlays",
    origin: "ported",
    summary: "A short hint with an optional shortcut that appears on hover or keyboard focus.",
    keywords: ["tooltip", "hint", "hover text", "help text", "shortcut hint"],
    render: () => <TooltipDemo />,
  },
];
