/*!
 * Kiln · Porcelain · Radio group
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/choice/radio-group.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/radio-cards/radio-cards.tsx @ 8302b52
 * (tiles and the gliding ring). Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: `columns` lays the options out in a grid, and `hideLabel` keeps the label for screen readers only. A "tiles"
 * layout (cards in a grid, the meta under the text), a `glide` ring that springs from card to card, and per-option
 * `icon` and `disabledReason`. It posts, resets and can be required through the shared form helpers, and takes the
 * native props of its root.
 */
"use client";

import { useId, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useGlideRing } from "../../../../core/forms.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useControllableState } from "../../../../core/state.js";
import { FormValue, useFieldsetDisabled, useFormReset } from "../../../../core/form-fields.js";

export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  /** Right side of a card, e.g. a price. Under the text in a tile, in larger type. */
  meta?: ReactNode;
  /** A 16 px glyph before the label in cards and tiles, e.g. `<Truck />`. */
  icon?: ReactNode;
  disabled?: boolean;
  /** Shown in place of the description while the option is disabled, e.g. "Not available for PO boxes". */
  disabledReason?: ReactNode;
}

export interface RadioGroupProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children"> {
  /** The choices, in order. */
  options: RadioOption[];
  /** Controlled value. */
  value?: string;
  /** Starting value when uncontrolled; a form reset goes back to it. */
  defaultValue?: string;
  /** Called with the chosen option's value. */
  onValueChange?: (value: string) => void;
  /** The question above the options. */
  label?: ReactNode;
  description?: ReactNode;
  /** Error message under the options. Setting it turns the radios red. */
  error?: ReactNode;
  /** Mark the group without a message. `error` wins over this. */
  validation?: "none" | "error";
  size?: "md" | "sm";
  /** List: a radio with its text. Cards: one bordered card per option. Tiles: cards in a grid, the radio in the corner
   *  and the meta (a price) under the text, lined up across a row; for plans and shipping speeds. */
  layout?: "list" | "cards" | "tiles";
  /** One selection ring springs from card to card as the choice moves. On by default for tiles; cards and tiles only. */
  glide?: boolean;
  orientation?: "vertical" | "horizontal";
  /** Up to this many columns, in a grid that wraps, e.g. 3 for theme previews. A narrow container gets fewer, so a
   *  column is never narrower than 9rem (cards) or 7rem (list). */
  columns?: number;
  /** Keep the label and description for screen readers only, when the context already says what the choice is. */
  hideLabel?: boolean;
  /** Posts the chosen value under this name. */
  name?: string;
  /** The id of the form to post with, when the group sits outside it. */
  form?: string;
  /** Stops the form from being sent until something is chosen. */
  required?: boolean;
  /** Turns every option off; a disabled group posts nothing. */
  disabled?: boolean;
  /** Class for the root, which holds the label, the options and the message. */
  className?: string;
}

const spring = springs.snap;
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

export function RadioGroup({
  options,
  value,
  defaultValue,
  onValueChange,
  label,
  description,
  error,
  validation = "none",
  size = "md",
  layout = "list",
  glide,
  orientation = "vertical",
  columns,
  hideLabel = false,
  name,
  form,
  required,
  disabled: disabledProp = false,
  className = "",
  ref,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...rest
}: RadioGroupProps) {
  const id = useId();
  const [current, setCurrent, setOwn] = useControllableState<string | undefined>(value, defaultValue, onValueChange as ((v: string | undefined) => void) | undefined);
  const root = useRef<HTMLDivElement>(null);
  const disabled = useFieldsetDisabled(root) || disabledProp;
  const setRoot = useMergedRefs(root, ref);
  useFormReset(root, () => setOwn(defaultValue), form);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReduceMotion();

  const invalid = Boolean(error) || validation === "error";
  const tiles = layout === "tiles";
  const cards = layout === "cards" || tiles;
  const md = size === "md";
  const enabled = options.flatMap((o, i) => (disabled || o.disabled ? [] : [i]));
  const checkedIndex = options.findIndex((o) => o.value === current);
  // roving tabindex: only the checked radio (or the first enabled one) is in the tab order
  const tabStop = enabled.includes(checkedIndex) ? checkedIndex : enabled[0];
  // One ring over the checked card that springs to the next one (Arc's Radio cards).
  const gliding = cards && (glide ?? tiles);
  const groupRef = useRef<HTMLDivElement>(null);
  const ringStyle = useGlideRing(groupRef, checkedIndex, reduce, gliding);

  const select = (i: number) => setCurrent(options[i].value);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const at = enabled.indexOf(i);
    const n = enabled.length;
    const target =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? enabled[(at + 1) % n]
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? enabled[(at - 1 + n) % n]
          : e.key === "Home"
            ? enabled[0]
            : e.key === "End"
              ? enabled[n - 1]
              : undefined;
    if (e.key === "Enter") e.preventDefault(); // radios don't check on Enter
    if (target === undefined) return;
    e.preventDefault();
    items.current[target]?.focus();
    select(target);
  };

  // Up to `columns` tracks, each at least its share of the row and never narrower than 9rem (cards) or 7rem (list),
  // so a narrow container drops to fewer columns instead of squeezing them.
  // Tiles without `columns` fill the row with as many 11rem columns as fit.
  const grid =
    columns && columns > 1
      ? { gridTemplateColumns: `repeat(auto-fill, minmax(max(${cards ? 9 : 7}rem, calc((100% - ${(columns - 1) * (cards ? 0.75 : 1.5)}rem) / ${columns})), 1fr))` }
      : tiles
        ? { gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 11rem), 1fr))" }
        : undefined;
  const gap = grid
    ? cards
      ? "gap-3"
      : "gap-x-6 gap-y-3"
    : cards
      ? orientation === "horizontal"
        ? "gap-3"
        : "gap-2"
      : orientation === "horizontal"
        ? "gap-x-6 gap-y-3"
        : "gap-3";

  return (
    <div ref={setRoot} {...rest} className={`relative flex flex-col gap-3 ${className}`}>
      {(label || description) && (
        <div className={`flex flex-col gap-0.5 ${hideLabel ? "sr-only" : ""}`}>
          {label && (
            <p id={`${id}-label`} className={`font-medium text-ink ${md ? "text-body leading-5" : "text-label leading-5"}`}>
              {label}
            </p>
          )}
          {description && (
            <p id={`${id}-description`} className="text-label leading-5 text-ink-muted">
              {description}
            </p>
          )}
        </div>
      )}

      <div
        role="radiogroup"
        aria-label={label ? undefined : ariaLabel}
        aria-labelledby={label ? `${id}-label` : labelledBy}
        aria-describedby={[describedBy, description && `${id}-description`, error && `${id}-error`].filter(Boolean).join(" ") || undefined}
        aria-orientation={orientation}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        aria-disabled={disabled || undefined}
        ref={groupRef}
        className={`${grid ? "grid" : `flex ${orientation === "horizontal" ? "flex-row flex-wrap" : "flex-col"}`} ${gap} ${gliding ? "relative" : ""}`}
        style={grid}
      >
        {gliding && <motion.span aria-hidden style={ringStyle} className="pointer-events-none absolute left-0 top-0 z-[1] rounded-menu shadow-[inset_0_0_0_1.5px_var(--kiln-signal)]" />}
        {options.map((o, i) => {
          const on = i === checkedIndex;
          const off = disabled || o.disabled;
          // inside cards the message carries the error and the cards keep their look
          const red = invalid && !cards;
          const description = off && o.disabledReason ? o.disabledReason : o.description;
          // Disabled dims everything but the description: that is where the reason stands.
          const dim = off ? "opacity-50" : "";
          return (
            <button
              key={o.value}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-labelledby={`${id}-${i}-label`}
              aria-describedby={[description && `${id}-${i}-description`, o.meta && `${id}-${i}-meta`].filter(Boolean).join(" ") || undefined}
              tabIndex={i === tabStop ? 0 : -1}
              disabled={off}
              onClick={() => select(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              data-glide-item={gliding ? "" : undefined}
              className={`group text-start disabled:cursor-not-allowed ${
                cards
                  ? `${tiles ? "grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1" : "flex items-center gap-3"} rounded-menu transition-[background-color,box-shadow] duration-150 ${md ? "p-4" : "p-3"} ${orientation === "horizontal" ? "min-w-0 flex-1" : "w-full"} ${
                      on
                        ? `bg-signal-wash ${gliding ? "shadow-[inset_0_0_0_1px_var(--kiln-line)]" : "shadow-[inset_0_0_0_1px_var(--kiln-signal)]"}`
                        : "bg-panel shadow-[inset_0_0_0_1px_var(--kiln-line)] enabled:hover:bg-inset"
                    } ${FOCUS}`
                  : "flex items-start gap-2 outline-none"
              }`}
            >
              <span className={`flex h-5 shrink-0 items-center ${tiles ? "col-start-2 row-start-1" : ""} ${dim}`}>
                <span
                  aria-hidden
                  className={`grid aspect-square shrink-0 place-items-center rounded-full transition-[background-color,box-shadow] duration-150 ${md ? "size-[18px]" : "size-4"} ${
                    on
                      ? `${red ? "bg-critical" : "bg-signal"}`
                      : `bg-panel ${red ? "shadow-[inset_0_0_0_1px_var(--kiln-critical)]" : "shadow-[inset_0_0_0_1px_var(--kiln-ink-faint)]"} ${off ? "" : "group-hover:bg-inset"}`
                  } ${
                    cards
                      ? ""
                      : `group-focus-visible:ring-2 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-page ${
                          red ? "group-focus-visible:ring-critical" : "group-focus-visible:ring-signal"
                        }`
                  }`}
                >
                  <AnimatePresence initial={false}>
                    {on && (
                      // An SVG circle stays perfectly round at any zoom (a 6 px box could round to an oval when scaled).
                      <motion.svg
                        key="dot"
                        viewBox="0 0 6 6"
                        className="size-1.5 overflow-visible text-white"
                        initial={reduce ? { opacity: 0 } : { scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduce ? { opacity: 0 } : { scale: 0 }}
                        transition={spring}
                      >
                        <circle cx="3" cy="3" r="3" fill="currentColor" />
                      </motion.svg>
                    )}
                  </AnimatePresence>
                </span>
              </span>

              <span className={`flex min-w-0 flex-1 flex-col gap-0.5 ${tiles ? "col-start-1 row-start-1" : ""}`}>
                <span id={`${id}-${i}-label`} className={`text-ink ${cards ? "font-medium" : ""} ${md ? "text-body leading-5" : "text-label leading-5"} ${o.icon && cards ? "flex items-center gap-2" : ""} ${dim}`}>
                  {o.icon && cards && <span className={`flex shrink-0 [&_svg]:size-4 ${on ? "text-ink" : "text-ink-muted"}`}>{o.icon}</span>}
                  {o.label}
                </span>
                {description && (
                  <span id={`${id}-${i}-description`} className={`text-ink-muted ${md ? "text-label leading-5" : "text-caption leading-4"}`}>
                    {description}
                  </span>
                )}
              </span>

              {o.meta && (
                <span
                  id={`${id}-${i}-meta`}
                  className={`shrink-0 font-medium tabular-nums text-ink ${dim} ${
                    tiles ? `col-span-2 row-start-2 mt-2 ${md ? "text-title-sm leading-6" : "text-body-lg leading-[22px]"}` : md ? "text-body leading-5" : "text-label leading-5"
                  }`}
                >
                  {o.meta}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence initial={false}>
        {error && (
          <motion.div
            key="error"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={spring}
            className="-mt-3 overflow-hidden"
          >
            <p id={`${id}-error`} className="flex items-center gap-1.5 pt-2 text-label leading-5 text-critical-ink">
              <CircleAlert size={16} strokeWidth={1.5} className="shrink-0" />
              {error}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <FormValue name={name} value={current ?? null} form={form} disabled={disabled} required={required} onMissing={() => tabStop !== undefined && items.current[tabStop]?.focus()} />
    </div>
  );
}
