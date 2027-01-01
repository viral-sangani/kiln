/*!
 * Kiln · Porcelain · Action log
 * Original Kiln work. What an assistant did on someone's behalf, each with a way back. Agent activity shows a run while it happens; this is
 * the record afterwards.
 */
"use client";

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Check, ChevronRight, Undo2 } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useControllableState } from "../../../../core/state.js";

export interface ActionLogItem {
  /** Unique key, e.g. "reorder-peat". */
  id: string;
  /** What was done, in the past tense, e.g. "Reordered 40 bags of peat". */
  title: string;
  /** When or where, e.g. "9:12 AM" or "Diary · 9:12 AM". */
  detail?: string;
  /** An 18 px glyph on a round badge, e.g. `<Mail />`. */
  icon?: ReactNode;
  /** The badge's colour, any CSS colour, e.g. the app's. Plain ink by default. */
  color?: string;
  /** The glyph on `color`: "dark" (default) for a bright colour, "light" for a deep one. */
  ink?: "dark" | "light";
  /** Offers Undo. Leave it off for what can't be taken back. */
  undoable?: boolean;
  /** Opens the details: the row becomes a button with a chevron. */
  onSelect?: () => void;
}

/** Every word Action log writes itself. `{title}` is filled in. */
export const actionLogLabels = {
  undo: "Undo",
  undone: "Undone",
  /** Read out after Undo. */
  announce: "Undone: {title}",
  /** Shown when there is nothing in the log. */
  empty: "Nothing yet today",
};

export type ActionLogLabels = typeof actionLogLabels;

export interface ActionLogProps extends Omit<ComponentProps<"div">, "children"> {
  /** What was done, newest first. */
  items: ActionLogItem[];
  /** The ids that were undone, when you control them. */
  undone?: string[];
  /** The ids undone at first, uncontrolled. */
  defaultUndone?: string[];
  /** Called with every undone id after a press on Undo. */
  onUndoneChange?: (undone: string[]) => void;
  /** Called with the id to take back, e.g. (id) => api.revert(id). */
  onUndo?: (id: string) => void;
  /** Names the list for screen readers, e.g. "Done today". */
  "aria-label"?: string;
  /** Replaces its words, e.g. `{ undo: "Rückgängig", undone: "Zurückgenommen" }`. */
  labels?: Partial<ActionLogLabels>;
}

const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-inset";

/**
 * A grouped list of finished actions, each with its app's badge, its time, and Undo while it can still be taken back.
 * An undone row stays, struck through, so the record is never rewritten.
 */
export function ActionLog({ items, undone, defaultUndone = [], onUndoneChange, onUndo, labels, className = "", "aria-label": name, ...rest }: ActionLogProps) {
  const text = { ...actionLogLabels, ...labels };
  const [gone, setGone] = useControllableState(undone, defaultUndone, onUndoneChange);
  // The pressed Undo leaves the page: focus goes to the word that takes its place, and a live region says what happened.
  const [last, setLast] = useState<string | null>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const moveFocus = useRef(false);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    mark.current?.focus({ preventScroll: true });
  }, [gone]);

  const undo = (item: ActionLogItem) => {
    moveFocus.current = true;
    setLast(item.id);
    setGone([...gone, item.id]);
    onUndo?.(item.id);
  };
  const lastItem = last && gone.includes(last) ? items.find((item) => item.id === last) : undefined;

  return (
    <div {...rest} className={`w-full rounded-panel bg-inset p-1.5 text-ink ${className}`}>
      {items.length === 0 ? (
        <p className="px-4 py-8 text-center text-body leading-5 text-ink-muted">{text.empty}</p>
      ) : (
        <ul aria-label={name} className="m-0 list-none p-0">
          {items.map((item) => {
            const off = gone.includes(item.id);
            const title = <span className={`block text-body font-medium leading-5 ${off ? "text-ink-muted line-through" : ""}`}>{item.title}</span>;
            return (
              <li
                key={item.id}
                data-state={off ? "undone" : "done"}
                className={`relative flex items-center gap-2 rounded-nested px-2 py-2 ${item.onSelect ? "transition-colors duration-150 hover:bg-ink/[0.04]" : ""}`}
              >
                <span
                  aria-hidden
                  className={`grid size-10 shrink-0 place-items-center rounded-full transition-opacity duration-200 [&_svg]:size-[18px] ${item.color ? (item.ink === "light" ? "text-on-spotlight" : "text-spotlight") : "bg-contrast text-on-contrast"} ${off ? "opacity-40" : ""}`}
                  style={{ backgroundColor: item.color }}
                >
                  {item.icon ?? <Check strokeWidth={2} />}
                </span>
                <span className="min-w-0 flex-1">
                  {item.onSelect ? (
                    // The whole row opens it; Undo sits above this on its own.
                    <button type="button" onClick={item.onSelect} className={`block w-full rounded-control-xs text-start after:absolute after:inset-0 after:rounded-nested ${ring}`}>
                      {title}
                    </button>
                  ) : (
                    title
                  )}
                  {item.detail && <span className="block text-label leading-5 text-ink-muted">{item.detail}</span>}
                </span>
                {off ? (
                  <span ref={item.id === last ? mark : undefined} tabIndex={-1} className={`shrink-0 rounded-full px-2.5 py-1 text-label font-medium leading-5 text-ink-muted ${ring}`}>
                    {text.undone}
                  </span>
                ) : item.undoable ? (
                  <button
                    type="button"
                    aria-label={`${text.undo} ${item.title}`}
                    onClick={() => undo(item)}
                    className={`relative z-10 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-panel px-3 text-label font-medium text-ink shadow-hairline transition-[background-color,scale] duration-150 hover:bg-tint active:scale-[0.97] motion-reduce:active:scale-100 dark:bg-float ${ring}`}
                  >
                    <Undo2 aria-hidden size={14} strokeWidth={2} className="@max-xs:hidden" />
                    {text.undo}
                  </button>
                ) : (
                  item.onSelect && <ChevronRight aria-hidden size={18} strokeWidth={1.75} className="me-1 shrink-0 text-ink-faint rtl:-scale-x-100" />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <span role="status" className="sr-only">
        {lastItem ? fillLabel(text.announce, { title: lastItem.title }) : ""}
      </span>
    </div>
  );
}
