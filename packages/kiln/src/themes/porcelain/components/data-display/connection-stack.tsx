/*!
 * Kiln · Porcelain · Connection stack
 * Original Kiln work. Connected apps as overlapping cards in the apps' own colours, each with its state and the button that changes it.
 */
"use client";

import { type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { durations, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export interface ConnectionStackItem {
  /** Unique key, and what `value` holds while the app is connected, e.g. "stock". */
  id: string;
  /** The app's name, e.g. "Stock". */
  name: string;
  /** What it may do, or that it is not connected yet, e.g. "Count and reorder". */
  description?: string;
  /** A 20 px glyph or the app's logo. */
  icon?: ReactNode;
  /** The card's colour, any CSS colour, e.g. "oklch(0.84 0.15 85)". It is the same in Light and Dark. */
  color: string;
  /** The text on it: "dark" (default) for a light or bright colour, "light" for a deep one. Keep 4.5:1. */
  ink?: "dark" | "light";
  /** Greys its button out, e.g. while an admin has to approve the app. */
  disabled?: boolean;
}

/** Every word Connection stack writes itself. `{name}` is filled in. */
export const connectionStackLabels = {
  /** The button while the app is off. Screen readers hear the app's name after it. */
  connect: "Connect",
  /** The button while the app is connected. */
  connected: "On",
  /** Read after "On", to say what a press does. */
  disconnect: "disconnect {name}",
};

export type ConnectionStackLabels = typeof connectionStackLabels;

export interface ConnectionStackProps extends Omit<ComponentProps<"ul">, "children" | "defaultValue" | "onChange"> {
  /** The apps, top card first. Three to six read well. */
  items: ConnectionStackItem[];
  /** The ids of the connected apps, when you control them, e.g. ["inbox", "diary"]. */
  value?: string[];
  /** The ids connected at first, uncontrolled. */
  defaultValue?: string[];
  /** Called with the connected ids after a press connects or disconnects one. */
  onValueChange?: (connected: string[]) => void;
  /** Takes over the Connect button, e.g. to open an Access request first. Add the id to `value` once access is given. */
  onConnect?: (id: string) => void;
  /** Replaces the words it writes, e.g. `{ connect: "Verbinden", connected: "An" }`. */
  labels?: Partial<ConnectionStackLabels>;
}

/**
 * The apps an account or an assistant can use, as a stack of coloured cards that overlap like cards in a wallet. Each
 * says what it may do and is connected or disconnected from its own button. A card rises a little under the pointer or
 * while its button has focus.
 */
export function ConnectionStack({ items, value, defaultValue = [], onValueChange, onConnect, labels, className = "", ...rest }: ConnectionStackProps) {
  const text = { ...connectionStackLabels, ...labels };
  const reduce = useReduceMotion();
  const [connected, setConnected] = useControllableState(value, defaultValue, onValueChange);

  const press = (id: string) => {
    if (connected.includes(id)) setConnected(connected.filter((x) => x !== id));
    else if (onConnect) onConnect(id);
    else setConnected([...connected, id]);
  };

  return (
    <ul {...rest} className={`m-0 flex w-full list-none flex-col p-0 ${className}`}>
      {items.map((item, i) => {
        const on = connected.includes(item.id);
        const last = i === items.length - 1;
        return (
          <li
            key={item.id}
            data-state={on ? "connected" : "disconnected"}
            // The text pair that stays put in Dark, because the card's colour does too.
            style={{ backgroundColor: item.color }}
            className={`relative flex items-center gap-2.5 rounded-panel px-3 pt-4 ${item.ink === "light" ? "text-on-spotlight" : "text-spotlight"} forced-colors:border ${i ? "-mt-6" : ""} ${last ? "pb-4" : "pb-10"} ${
              reduce ? "" : "transition-transform duration-300 ease-glide hover:-translate-y-0.5 focus-within:-translate-y-0.5"
            }`}
          >
            {item.icon && (
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-current/10 [&_svg]:size-5">
                {item.icon}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body-lg font-semibold leading-5">{item.name}</span>
              {item.description && <span className="block text-label leading-5 [overflow-wrap:anywhere]">{item.description}</span>}
            </span>
            <button
              type="button"
              aria-label={on ? `${text.connected}, ${fillLabel(text.disconnect, { name: item.name })}` : `${text.connect} ${item.name}`}
              disabled={item.disabled}
              style={{ outlineColor: item.ink === "light" ? "var(--kiln-on-spotlight)" : "var(--kiln-spotlight)" }}
              onClick={() => press(item.id)}
              className={`relative inline-flex h-9 shrink-0 items-center justify-center overflow-hidden whitespace-nowrap rounded-full px-3 text-label font-semibold transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 motion-reduce:active:scale-100 ${
                on ? "bg-current/10 hover:opacity-90" : "bg-on-spotlight text-spotlight hover:opacity-90"
              }`}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  aria-hidden
                  key={on ? "on" : "off"}
                  className="inline-flex items-center gap-1.5 motion-reduce:transform-none!"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -10, transition: { duration: durations.fast } }}
                  transition={reduce ? { duration: durations.fast } : springs.snap}
                >
                  {on && <Check aria-hidden size={14} strokeWidth={2.5} />}
                  {on ? text.connected : text.connect}
                </motion.span>
              </AnimatePresence>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
