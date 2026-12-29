/*!
 * Kiln · Porcelain · Chip input
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/text-entry/chip-input.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: Enter adds what was typed unless a suggestion was picked with the arrow keys; it posts every chip under `name`
 * (nothing while disabled, `required`) and goes back on a form reset; sizes on Input's scale; the remove buttons catch
 * 24 px; native props and a ref on the text field; every word in `labels`.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useId, useRef, useState, type ClipboardEvent, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, X } from "lucide-react";
import { fillLabel } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";

export interface ChipInputSuggestion {
  /** What the chip stores, e.g. an email address. */
  value: string;
  /** The name on the chip and in the menu, e.g. "Maya Ortiz". */
  label?: string;
  /** Muted second line in the menu, e.g. the email or a team. */
  description?: string;
}

export type ChipInputSize = "sm" | "md" | "lg";

/** Every word the field shows or says. `{name}` is filled in. */
export const chipInputLabels = {
  placeholder: "Add an email…",
  remove: "Remove {name}",
  suggestions: "Suggestions",
  invalidEmail: "not a valid email",
  invalid: "not valid",
  added: "Added {name}",
  removed: "Removed {name}",
  duplicate: "{name} is already added",
  selected: "{name} selected. Press Backspace to remove.",
};

export type ChipInputLabels = typeof chipInputLabels;

export interface ChipInputProps extends Omit<ComponentProps<"input">, "value" | "defaultValue" | "size" | "type" | "name" | "form" | "required"> {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** People or tags offered while typing; the text matches their label and value. */
  suggestions?: ChipInputSuggestion[];
  /** Return false to mark a chip invalid (red). Defaults to an email check; pass null to accept any text, for tags. */
  validate?: ((value: string) => boolean) | null;
  /** The one-letter avatar on chips and in the menu (default true). */
  avatars?: boolean;
  label?: ReactNode;
  placeholder?: string;
  /** Helper text under the field. */
  hint?: ReactNode;
  /** Error text under the field. It replaces the hint and turns the edge red. */
  error?: ReactNode;
  disabled?: boolean;
  /** The name every chip posts under, one value each, e.g. "cc". */
  name?: string;
  /** The id of the form it posts with, when it sits outside it. */
  form?: string;
  /** Stops the form from sending while there are no chips. */
  required?: boolean;
  /** 32, 36 or 40 px tall with one row of chips, as Input. Default lg. */
  size?: ChipInputSize;
  /** Replace any word, e.g. for another language. */
  labels?: Partial<ChipInputLabels>;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}

const SIZES: Record<ChipInputSize, { box: string; chip: string; avatar: string; text: string; input: string }> = {
  sm: { box: "min-h-8 gap-1 rounded-control-sm p-1", chip: "h-6 text-caption leading-4", avatar: "size-5", text: "text-label leading-5", input: "h-6" },
  md: { box: "min-h-9 gap-1 rounded-control p-1", chip: "h-7 text-label leading-5", avatar: "size-6", text: "text-body leading-5", input: "h-7" },
  lg: { box: "min-h-10 gap-1.5 rounded-control p-1.5", chip: "h-7 text-label leading-5", avatar: "size-6", text: "text-body leading-5", input: "h-7" },
};

const spring = springs.snap;
const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;
const EMAILS = /[^\s<>,;"'()]+@[^\s<>,;"'()]+/g;
const icon16 = { size: 16, strokeWidth: 1.5 } as const;

export function ChipInput({
  value,
  defaultValue,
  onValueChange,
  suggestions = [],
  validate,
  avatars = true,
  label,
  placeholder,
  hint,
  error,
  disabled = false,
  name,
  form,
  required,
  size = "lg",
  labels,
  id,
  ref,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  onKeyDown: onKeyDownProp,
  onChange: onChangeProp,
  onPaste: onPasteProp,
  onFocus: onFocusProp,
  onBlur: onBlurProp,
  className = "",
  ...rest
}: ChipInputProps) {
  const fieldSkin = useSkin("field", "control");
  const menuSkin = useSkin("menu", "float");
  const words = { ...chipInputLabels, ...labels };
  const sz = SIZES[size];
  const uid = useId();
  const inputId = id ?? `${uid}-input`;
  const listId = `${uid}-list`;
  const msgId = `${uid}-message`;
  const reduce = !!useReduceMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const refs = useMergedRefs(inputRef, ref);
  const [own, setOwn] = useState<string[]>(defaultValue ?? []);
  const chips = value ?? own;
  const [text, setText] = useState("");
  // A chip picked by Backspace or the arrows; the next Backspace removes it.
  const [selected, setSelected] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  // No suggestion is highlighted until an arrow key picks one, so Enter adds what was typed.
  const [active, setActive] = useState(-1);
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [said, setSaid] = useState("");

  const check = validate === undefined ? (v: string) => EMAIL.test(v) : validate;
  const valid = (v: string) => !check || check(v);
  const key = (v: string) => v.trim().toLowerCase();
  const known = new Map(suggestions.map((s) => [key(s.value), s]));
  const nameOf = (v: string) => known.get(key(v))?.label ?? v;

  const q = key(text);
  const taken = new Set(chips.map(key));
  const matches = q
    ? suggestions.filter((s) => !taken.has(key(s.value)) && (key(s.value).includes(q) || (s.label ? key(s.label).includes(q) : false))).slice(0, 5)
    : [];
  const showMenu = menu && matches.length > 0 && !disabled;
  const hot = active >= 0 && active < matches.length ? active : -1;
  const invalidCount = chips.filter((c) => !valid(c)).length;
  const message = error || hint;

  const commit = (next: string[]) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const add = (raw: string[]) => {
    const next = [...chips];
    const added: string[] = [];
    for (const part of raw) {
      const t = part.trim();
      if (!t) continue;
      // A teammate typed by name or email becomes that teammate.
      const person = suggestions.find((s) => key(s.value) === key(t) || (s.label && key(s.label) === key(t)));
      const v = person?.value ?? t;
      if (next.some((c) => key(c) === key(v))) {
        setFlash(key(v));
        // A second duplicate restarts the flash instead of being cut short by the first timer.
        clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => setFlash(null), 700);
        setSaid(fillLabel(words.duplicate, { name: nameOf(v) }));
        continue;
      }
      next.push(v);
      added.push(v);
    }
    if (added.length) {
      commit(next);
      setSaid(fillLabel(words.added, { name: added.map(nameOf).join(", ") }));
    }
    setText("");
    setSelected(null);
    setActive(-1);
  };

  // A form reset puts the starting chips back and drops the half-typed one.
  useFormReset(inputRef, () => {
    if (value === undefined) setOwn(defaultValue ?? []);
    setText("");
    setSelected(null);
  }, form);

  const remove = (i: number) => {
    const v = chips[i];
    if (v === undefined) return;
    commit(chips.filter((_, j) => j !== i));
    setSaid(fillLabel(words.removed, { name: nameOf(v) }));
    setSelected(null);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDownProp?.(e);
    if (e.defaultPrevented) return;
    // An IME is still composing (Enter picks a candidate, Escape drops it): the keys belong to it.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const el = e.currentTarget;
    const atStart = el.selectionStart === 0 && el.selectionEnd === 0;
    if (showMenu && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const n = matches.length;
      setActive(hot < 0 ? (e.key === "ArrowDown" ? 0 : n - 1) : (hot + (e.key === "ArrowDown" ? 1 : -1) + n) % n);
    } else if (e.key === "Enter" || e.key === "," || e.key === ";") {
      // Return or a comma: the teammate picked with the arrows, else the typed text.
      if (showMenu && hot >= 0) {
        e.preventDefault();
        add([matches[hot].value]);
      } else if (text.trim()) {
        e.preventDefault();
        add([text]);
      } else if (e.key !== "Enter") e.preventDefault();
    } else if (e.key === "Escape") {
      if (showMenu) {
        e.preventDefault();
        setMenu(false);
      } else setSelected(null);
    } else if ((e.key === "Backspace" || e.key === "Delete") && selected !== null) {
      e.preventDefault();
      remove(selected);
    } else if (e.key === "Backspace" && atStart && chips.length) {
      // First Backspace picks the last chip, the second one removes it.
      e.preventDefault();
      setSelected(chips.length - 1);
      setSaid(fillLabel(words.selected, { name: nameOf(chips[chips.length - 1]) }));
    } else if (e.key === "ArrowLeft" && atStart && chips.length) {
      e.preventDefault();
      const i = selected === null ? chips.length - 1 : Math.max(0, selected - 1);
      setSelected(i);
      setSaid(fillLabel(words.selected, { name: nameOf(chips[i]) }));
    } else if (e.key === "ArrowRight" && selected !== null) {
      e.preventDefault();
      const i = selected + 1 < chips.length ? selected + 1 : null;
      setSelected(i);
      if (i !== null) setSaid(fillLabel(words.selected, { name: nameOf(chips[i]) }));
    } else if (selected !== null && e.key.length === 1) setSelected(null);
  };

  // A pasted list ("a@x.com, b@y.com" or "Maya Ortiz <maya@…>; …") turns into chips; one word pastes as usual.
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    onPasteProp?.(e);
    if (e.defaultPrevented) return;
    const data = e.clipboardData.getData("text");
    const parts = check === null ? data.split(/[,;\n\t]+/) : (data.match(EMAILS) ?? data.split(/[\s,;]+/));
    if (parts.filter((p) => p.trim()).length < 2) return;
    e.preventDefault();
    add([...(text.trim() ? [text] : []), ...parts]);
  };

  const red = Boolean(error) || invalidCount > 0;
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 };

  // Disabled dims the field and its label, not the message under it.
  const dim = disabled ? "opacity-50" : "";
  return (
    <div className={`relative flex w-full flex-col ${className}`}>
      {label && (
        <label htmlFor={inputId} className={`mb-1.5 w-fit text-body font-medium leading-5 text-ink ${dim}`}>
          {label}
        </label>
      )}

      <div className={`relative ${dim}`}>
        <div
          {...fieldSkin?.host}
          onMouseDown={(e) => {
            // a press on the padding focuses the text
            if (e.target === e.currentTarget && !disabled) {
              e.preventDefault();
              inputRef.current?.focus();
            }
          }}
          className={`flex w-full flex-wrap items-center bg-panel transition-[box-shadow] ${sz.box} duration-150 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-page ${
            red ? "shadow-[0_0_0_1px_var(--kiln-critical)] has-[input:focus-visible]:ring-critical" : "shadow-control has-[input:focus-visible]:ring-signal"
          } ${disabled ? "cursor-not-allowed" : "cursor-text"}`}
        >
          {fieldSkin?.layer}
          <AnimatePresence initial={false} mode="popLayout">
            {chips.map((c, i) => {
              const name = nameOf(c);
              const bad = !valid(c);
              return (
                <motion.span
                  key={key(c)}
                  layout={!reduce}
                  initial={pop}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={pop}
                  transition={spring}
                  className={`inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full pe-1 transition-shadow duration-150 ${sz.chip} ${avatars ? "ps-0.5" : "ps-2.5"} ${
                    bad ? "bg-critical-wash text-critical-ink" : "bg-tint text-ink"
                  } ${selected === i ? "shadow-[0_0_0_2px_var(--kiln-signal)]" : flash === key(c) ? "shadow-[0_0_0_2px_var(--kiln-rail-strong)]" : ""}`}
                >
                  {avatars && (
                    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-panel text-caption font-medium shadow-hairline ${sz.avatar}`}>
                      {bad ? <CircleAlert {...icon16} /> : name.trim().charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="truncate">{name}</span>
                  {bad && <span className="sr-only">, {check === null ? words.invalid : words.invalidEmail}</span>}
                  {!disabled && (
                    <button
                      type="button"
                      aria-label={fillLabel(words.remove, { name })}
                      onClick={() => remove(i)}
                      // 20 px drawn, 24 px to the pointer.
                      className={`relative grid size-5 shrink-0 place-items-center rounded-full outline-none transition-colors before:absolute before:-inset-0.5 before:rounded-full focus-visible:ring-2 focus-visible:ring-signal ${bad ? "hover:bg-critical/15" : "text-ink-muted hover:bg-ink/10 hover:text-ink"}`}
                    >
                      <X {...icon16} />
                    </button>
                  )}
                </motion.span>
              );
            })}
          </AnimatePresence>

          <input
            {...rest}
            ref={refs}
            id={inputId}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-label={label ? undefined : ariaLabel}
            aria-expanded={showMenu}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showMenu && hot >= 0 ? `${uid}-option-${hot}` : undefined}
            aria-invalid={red || undefined}
            aria-describedby={[describedBy, message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
            disabled={disabled}
            value={text}
            placeholder={placeholder ?? words.placeholder}
            onChange={(e) => {
              onChangeProp?.(e);
              const v = e.target.value;
              // Mobile keyboards can type a comma without a key event.
              if (/[,;]/.test(v)) add(v.split(/[,;]/));
              else {
                setText(v);
                setActive(-1);
                setMenu(true);
              }
              setSelected(null);
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onFocus={(e) => {
              setMenu(true);
              onFocusProp?.(e);
            }}
            onBlur={(e) => {
              setMenu(false);
              setSelected(null);
              if (text.trim()) add([text]);
              onBlurProp?.(e);
            }}
            className={`min-w-[120px] flex-1 bg-transparent px-1.5 text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed ${sz.input} ${sz.text}`}
          />
        </div>

        <AnimatePresence>
          {showMenu && (
            <motion.div
              {...menuSkin?.host}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.12 } }}
              transition={spring}
              // keeps focus in the field while the pointer picks a teammate
              onMouseDown={(e) => e.preventDefault()}
              className="absolute inset-x-0 top-[calc(100%+8px)] z-30 origin-top rounded-menu bg-panel p-2 shadow-floating"
            >
              {menuSkin?.layer}
              <div role="listbox" id={listId} aria-label={words.suggestions} className="flex flex-col gap-0.5">
                {matches.map((s, i) => (
                  <div
                    key={s.value}
                    id={`${uid}-option-${i}`}
                    role="option"
                    aria-selected={i === hot}
                    onClick={() => add([s.value])}
                    // The pointer only hovers: a highlight that Enter would take comes from the arrow keys.
                    className={`flex cursor-pointer items-center gap-2 rounded-[max(0px,calc(var(--kiln-radius-menu)-0.5rem))] px-2 py-1.5 transition-colors hover:bg-ink/5 ${i === hot ? "bg-ink/5" : ""}`}
                  >
                    {avatars && (
                      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-tint text-caption font-medium text-ink">
                        {(s.label ?? s.value).trim().charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body leading-5 text-ink">{s.label ?? s.value}</span>
                      {(s.description ?? (s.label ? s.value : undefined)) && (
                        <span className="block truncate text-label leading-[18px] text-ink-muted">{s.description ?? s.value}</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <FormValue name={name} form={form} value={chips} disabled={disabled} required={required} onMissing={() => inputRef.current?.focus()} />
      {message && (
        <p id={msgId} className={`pt-1.5 text-label leading-5 ${showMenu ? "opacity-0" : ""} ${error ? "text-critical-ink" : "text-ink-muted"}`}>
          {message}
        </p>
      )}
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}
