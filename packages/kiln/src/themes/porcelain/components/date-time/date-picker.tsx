/*!
 * Kiln · Porcelain · Date picker
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/date-picker/date-picker.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Kiln's API (value and open pairs, label, hint and
 * error like Input, a clear button, `name` for forms, Intl formatting); the panel is placed by Floating UI and mounts
 * where useLayerHost says, so it is no longer clipped inside a dialog (Arc issue #31); Escape is cancelled so a dialog
 * around it stays open; the trigger is named by its label and value; shared motion tokens and reduced-motion hook.
 */
"use client";

import { SkinFrame, useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FloatingFocusManager, FloatingPortal } from "@floating-ui/react";
import { CalendarDays, ChevronDown, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { usePickerLayer, type PickerLayer } from "../../../../core/date-time.js";
import { formatDate, toISODate } from "../../../../core/dates.js";
import { useControllableState } from "../../../../core/state.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import { Calendar, calendarLabels, type CalendarLabels, type CalendarWeekday } from "./calendar.js";
import { fillLabel } from "../../../../core/controls.js";

export type DatePickerSize = "sm" | "md" | "lg" | "xl";

export interface DatePickerFieldProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
  /** The anchored panel from `usePickerLayer` (core/date-time.ts), which this field lines up. */
  layer: PickerLayer;
  /** Whether the panel is open: the chevron turns and the trigger reports it. */
  open: boolean;
  /** Called when the trigger is pressed. */
  onToggle: () => void;
  /** Keys on the trigger, e.g. ArrowDown to open. */
  onTriggerKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
  /** Ref to the trigger button, which gets focus back when the panel closes. */
  triggerRef: Ref<HTMLButtonElement>;
  /** The id of the open panel, for `aria-controls`. */
  panelId: string;
  /** What the panel is, for `aria-haspopup`: a "dialog" (a calendar) or a "listbox" (a list of times). Default "dialog". */
  popup?: "dialog" | "listbox";
  /** The glyph at the start, e.g. `<CalendarDays />`; sized for you. */
  icon: ReactNode;
  /** The value as text, e.g. "Mar 9, 2026"; empty shows the placeholder. */
  text: string;
  /** Shown while there is no value, e.g. "Pick a date". */
  placeholder: string;
  label?: ReactNode;
  /** Helper text under the field. An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the edge red and is announced. */
  error?: ReactNode;
  /** 32, 36, 40 or 48 px tall, matching Input. */
  size?: DatePickerSize;
  disabled?: boolean;
  /** Read out after the label when there is no value. Default "none". */
  emptyLabel?: string;
  /** Called by the clear button, which shows while there is a value. Leave it out for no clear button. */
  onClear?: () => void;
  /** Names the clear button, e.g. "Clear date". */
  clearLabel?: string;
  /** The trigger's id, which the label points at. */
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  /** The panel and any hidden form inputs. */
  children?: ReactNode;
  /**
   * Fields typed in place of the value, such as hour and minute boxes. The field then holds them, and the trigger
   * becomes a small button at its end named by `triggerLabel`.
   */
  control?: ReactNode;
  /** The id the label points at when there is a `control`, e.g. its first box. */
  labelFor?: string;
  /** Names the trigger when there is a `control`, e.g. "Show times". */
  triggerLabel?: string;
}

const SIZES: Record<DatePickerSize, { field: string; text: string; label: string; message: string }> = {
  sm: { field: "h-8 rounded-control-sm", text: "text-label leading-5", label: "text-label leading-5", message: "text-caption leading-4" },
  md: { field: "h-9 rounded-control", text: "text-body leading-5", label: "text-body leading-5", message: "text-label leading-5" },
  lg: { field: "h-10 rounded-control", text: "text-body-lg leading-[22px]", label: "text-body leading-5", message: "text-label leading-5" },
  xl: { field: "h-12 rounded-control", text: "text-lead leading-6", label: "text-body leading-5", message: "text-label leading-5" },
};

/**
 * The field the date and time pickers open from: a label, a field-style trigger with a glyph, the value and a chevron,
 * an optional clear button, and a hint or error underneath, the way Input lays them out.
 */
export function DatePickerField({
  layer,
  open,
  onToggle,
  onTriggerKeyDown,
  triggerRef,
  panelId,
  popup = "dialog",
  icon,
  text,
  placeholder,
  label,
  hint,
  error,
  size = "md",
  disabled = false,
  emptyLabel = "none",
  onClear,
  clearLabel = "Clear",
  id,
  "aria-label": ariaLabel,
  children,
  control,
  labelFor,
  triggerLabel,
  className = "",
  ...rest
}: DatePickerFieldProps) {
  const fieldSkin = useSkin("field", "control");
  const uid = useId();
  const triggerId = id ?? `${uid}-trigger`;
  const labelId = `${uid}-label`;
  const valueId = `${uid}-value`;
  const msgId = `${uid}-message`;
  const reduce = useReduceMotion();
  const s = SIZES[size];
  const message = error || hint;
  const showClear = Boolean(onClear && text && !disabled);

  return (
    <div {...rest} className={`flex w-full min-w-0 flex-col ${className}`}>
      {label && (
        <label id={labelId} htmlFor={control ? labelFor : triggerId} className={`mb-1.5 w-fit font-medium text-ink ${s.label}`}>
          {label}
        </label>
      )}
      <div
        {...fieldSkin?.host}
        ref={layer.setAnchor}
        {...layer.getReferenceProps()}
        className={`relative flex w-full items-center bg-panel transition-[background-color,box-shadow] duration-150 ${s.field} ${
          error ? "shadow-[0_0_0_1px_var(--kiln-critical)]" : "shadow-control"
        } ${disabled ? "cursor-not-allowed opacity-50" : open ? "bg-inset" : "hover:bg-inset"}`}
      >
        {fieldSkin?.layer}
        {control ? (
          <div
            role="group"
            aria-labelledby={label ? labelId : undefined}
            aria-label={label ? undefined : (ariaLabel ?? placeholder)}
            className={`flex h-full w-full min-w-0 items-center gap-1 rounded-[inherit] ps-3 pe-1 ${s.text} ${
              error ? "has-[input:focus-visible]:ring-critical" : "has-[input:focus-visible]:ring-signal"
            } has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-offset-2 has-[input:focus-visible]:ring-offset-page`}
          >
            <span aria-hidden className="me-1 flex shrink-0 text-ink-muted [&_svg]:size-4">
              {icon}
            </span>
            {control}
            <span aria-hidden className="min-w-1 flex-1" />
            <button
              ref={triggerRef}
              id={triggerId}
              type="button"
              disabled={disabled}
              aria-haspopup={popup}
              aria-expanded={open}
              aria-controls={open ? panelId : undefined}
              aria-label={triggerLabel}
              onClick={onToggle}
              onKeyDown={onTriggerKeyDown}
              className="grid size-7 shrink-0 place-items-center rounded-full text-ink-muted outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal disabled:cursor-not-allowed"
            >
              <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : springs.glide} className="flex">
                <ChevronDown size={16} strokeWidth={1.75} />
              </motion.span>
            </button>
          </div>
        ) : (
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          disabled={disabled}
          aria-haspopup={popup}
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
          aria-label={label ? undefined : `${ariaLabel ?? placeholder}, ${text || emptyLabel}`}
          aria-describedby={[rest["aria-describedby"], message ? msgId : undefined].filter(Boolean).join(" ") || undefined}
          onClick={onToggle}
          onKeyDown={onTriggerKeyDown}
          className={`flex h-full w-full min-w-0 items-center gap-2 rounded-[inherit] ps-3 pe-2.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed ${
            error ? "focus-visible:ring-critical" : "focus-visible:ring-signal"
          } ${s.text}`}
        >
          <span aria-hidden className="flex shrink-0 text-ink-muted [&_svg]:size-4">
            {icon}
          </span>
          <span id={valueId} className="sr-only">
            {text || placeholder}
          </span>
          <span aria-hidden className="relative grid min-w-0 flex-1 overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={text || "\u0000"}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, transition: reduce ? { duration: 0 } : { duration: durations.base, ease: easings.out } }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, transition: { duration: durations.instant } }}
                className={`truncate whitespace-nowrap tabular-nums ${text ? "text-ink" : "text-ink-faint"}`}
              >
                {text || placeholder}
              </motion.span>
            </AnimatePresence>
          </span>
          {/* Room for the clear button, which sits over the trigger (a button can't hold another). */}
          {showClear && <span aria-hidden className="w-6 shrink-0" />}
          <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={reduce ? { duration: 0 } : springs.glide} className="flex shrink-0 text-ink-muted">
            <ChevronDown size={16} strokeWidth={1.75} />
          </motion.span>
        </button>
        )}
        <AnimatePresence initial={false}>
          {showClear && !control && (
            <motion.button
              key="clear"
              type="button"
              aria-label={clearLabel}
              onClick={onClear}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6 }}
              transition={springs.snap}
              className="absolute end-8 top-1/2 -mt-3 grid size-6 place-items-center rounded-full text-ink-faint outline-none transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              <X size={16} strokeWidth={1.5} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="message"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0 }}
            transition={springs.snap}
            className="overflow-hidden"
          >
            <p id={msgId} className={`pt-1.5 ${open && layer.placement.startsWith("bottom") ? "opacity-0" : ""} ${s.message} ${error ? "text-critical-ink" : "text-ink-muted"}`}>
              {message}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Announces an error when it appears. */}
      <span className="sr-only" role="status" aria-live="polite">
        {error || null}
      </span>
      {/* Hidden form inputs sit just under the field, so the browser's "fill this in" points at it. */}
      <div className="relative">{children}</div>
    </div>
  );
}

/** Classes and motion for the floating panel every picker opens, so they look and move alike. */
export function datePickerPanelMotion(reduce: boolean, placement: string) {
  const up = placement.startsWith("top");
  return {
    initial: reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: up ? 4 : -4 },
    animate: { opacity: 1, scale: 1, y: 0, transition: reduce ? { duration: 0 } : { ...springs.snap, opacity: { duration: durations.fast } } },
    exit: reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.97, y: up ? 3 : -3, transition: { duration: 0.12 } },
    style: { transformOrigin: `${placement.endsWith("end") ? "right" : "left"} ${up ? "bottom" : "top"}` },
  };
}

export interface DatePickerProps extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange" | "id" | "aria-label" | "placeholder"> {
  /** The picked day (local midnight), or null for none. */
  value?: Date | null;
  /** Starting day when uncontrolled; a form reset goes back to it. */
  defaultValue?: Date | null;
  /** Called with the day someone picks, or null when they clear it. */
  onValueChange?: (value: Date | null) => void;
  /** Whether the calendar is open, for controlled use. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  label?: ReactNode;
  /** Helper text under the field, e.g. "We deliver Monday to Friday." An error takes its place. */
  hint?: ReactNode;
  /** Error message under the field. Setting it turns the edge red. */
  error?: ReactNode;
  /** Shown while no day is picked. Default `labels.placeholder`. */
  placeholder?: string;
  /** 32, 36, 40 or 48 px tall, matching Input. */
  size?: DatePickerSize;
  /** How the field writes the day, e.g. `{ dateStyle: "full" }`. Default `{ month: "short", day: "numeric", year: "numeric" }` ("Mar 9, 2026"). */
  format?: Intl.DateTimeFormatOptions;
  /** The earliest day that can be picked, e.g. `new Date()` for no past dates. */
  min?: Date;
  /** The latest day that can be picked. */
  max?: Date;
  /** Days that can't be picked, e.g. weekends: `(d) => d.getDay() === 0 || d.getDay() === 6`. */
  isDateDisabled?: (date: Date) => boolean;
  /** The calendar's first column: 0 Sunday … 6 Saturday. Defaults to the locale's. */
  weekStartsOn?: CalendarWeekday;
  /** BCP 47 locale for the field and the calendar, e.g. "en-GB". Default "en-US". */
  locale?: string;
  /** A Today button in the calendar's header. */
  showToday?: boolean;
  /** The calendar's month title opens month and year grids (for far-off dates such as birthdays). Default true. */
  monthYearPicker?: boolean;
  /** Today, for the calendar's marker. Defaults to the viewer's clock. */
  today?: Date;
  /** Show a clear button while a day is picked. Default true. */
  clearable?: boolean;
  /** Close the calendar once a day is picked. Default true. */
  closeOnSelect?: boolean;
  /** Turns the field off; a disabled field posts nothing. */
  disabled?: boolean;
  /** Posts the day under this name, as "2026-03-09", the way `<input type="date">` does. */
  name?: string;
  /** The id of the form to post with, when the field sits outside it. */
  form?: string;
  /** Stops the form from being sent until a day is picked. */
  required?: boolean;
  /** The trigger's id, which the label points at. */
  id?: string;
  /** Names the field when there is no label. */
  "aria-label"?: string;
  /** Words to replace: the field's, and the calendar's (see `calendarLabels`). */
  labels?: Partial<DatePickerLabels & CalendarLabels>;
}

const DEFAULT_FORMAT: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };

/** Every word Date picker writes or reads out, besides its calendar's. `{label}` is the field's name. */
export const datePickerLabels = {
  placeholder: "Pick a date",
  clear: "Clear date",
  none: "none",
  panel: "{label}, choose a date",
  panelUnnamed: "Choose a date",
};

export type DatePickerLabels = typeof datePickerLabels;

/**
 * A field that opens a calendar to pick one day. It posts the day as "2026-03-09", like `<input type="date">`, and
 * never shifts it with the time zone: every day is a local calendar day. ArrowDown opens it; Escape closes it.
 */
export function DatePicker({
  value,
  defaultValue = null,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  label,
  hint,
  error,
  placeholder,
  size = "md",
  format = DEFAULT_FORMAT,
  min,
  max,
  isDateDisabled,
  weekStartsOn,
  locale = "en-US",
  showToday = false,
  monthYearPicker = true,
  today,
  clearable = true,
  closeOnSelect = true,
  disabled = false,
  name,
  form,
  required,
  id,
  "aria-label": ariaLabel,
  labels,
  className = "",
  ...rest
}: DatePickerProps) {
  const menuSkin = useSkin("menu", "float");
  const words = { ...calendarLabels, ...datePickerLabels, ...labels };
  const uid = useId();
  const panelId = `${uid}-panel`;
  const reduce = useReduceMotion();
  const [current, emit, setOwn] = useControllableState<Date | null>(value, defaultValue, onValueChange);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = !disabled && (openProp ?? ownOpen);
  const trigger = useRef<HTMLButtonElement>(null);
  useFormReset(trigger, () => setOwn(defaultValue), form);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const setOpen = (next: boolean) => {
    window.clearTimeout(timer.current);
    if (next === open) return;
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus({ preventScroll: true });
  };
  const layer = usePickerLayer({ open, onOpenChange: setOpen, trigger });

  const pick = (next: Date | null) => {
    emit(next);
    if (!closeOnSelect || !next) return;
    // The selection glides onto the day first, then the calendar hands back to the field.
    window.clearTimeout(timer.current);
    if (reduce) close(true);
    else timer.current = window.setTimeout(() => close(true), 260);
  };

  const onTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !open) {
      e.preventDefault();
      setOpen(true);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close(true);
    }
  };

  const text = current ? formatDate(current, locale, format) : "";
  const panel = datePickerPanelMotion(reduce, layer.placement);
  const named = typeof label === "string" ? label : ariaLabel;

  return (
    <DatePickerField
      {...rest}
      layer={layer}
      open={open}
      onToggle={() => (open ? close(false) : setOpen(true))}
      onTriggerKeyDown={onTriggerKeyDown}
      triggerRef={trigger}
      panelId={panelId}
      icon={<CalendarDays strokeWidth={1.75} />}
      text={text}
      placeholder={placeholder ?? words.placeholder}
      emptyLabel={words.none}
      label={label}
      hint={hint}
      error={error}
      size={size}
      disabled={disabled}
      onClear={
        clearable
          ? () => {
              emit(null);
              trigger.current?.focus();
            }
          : undefined
      }
      clearLabel={words.clear}
      id={id}
      aria-label={ariaLabel}
      className={className}
    >
      <FormValue name={name} value={current ? toISODate(current) : null} form={form} disabled={disabled} required={required} onMissing={() => trigger.current?.focus()} />
      {layer.host.root && (
        <FloatingPortal root={layer.host.root}>
          <AnimatePresence>
            {open && (
              <FloatingFocusManager key="panel" context={layer.context} modal={false} initialFocus={-1} returnFocus={false}>
                <div
                  ref={layer.setFloating}
                  style={layer.floatingStyles}
                  {...layer.getFloatingProps({
                    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
                      // Cancelled, so a modal dialog around the picker stays open.
                      if (e.key !== "Escape" || e.defaultPrevented) return;
                      e.preventDefault();
                      close(true);
                    },
                  })}
                  className={`z-50 flex outline-none ${layer.host.dark ? "dark" : ""}`}
                >
                  <SkinFrame skin={menuSkin} className="min-w-0 max-h-[inherit] rounded-menu bg-panel shadow-floating dark:bg-float">
                    <motion.div
                      id={panelId}
                      role="dialog"
                      aria-label={named ? fillLabel(words.panel, { label: named }) : words.panelUnnamed}
                      initial={panel.initial}
                      animate={panel.animate}
                      exit={panel.exit}
                      style={panel.style}
                      className={`max-h-[inherit] overflow-y-auto overscroll-contain rounded-menu p-3 text-ink ${menuSkin ? "" : "bg-panel shadow-floating dark:bg-float"}`}
                    >
                      <Calendar
                        mode="single"
                        value={current}
                        onValueChange={pick}
                        min={min}
                        max={max}
                        isDateDisabled={isDateDisabled}
                        weekStartsOn={weekStartsOn}
                        locale={locale}
                        showToday={showToday}
                        monthYearPicker={monthYearPicker}
                        today={today}
                        autoFocus={layer.mayFocus}
                        aria-label={named ?? words.calendar}
                        labels={words}
                      />
                    </motion.div>
                  </SkinFrame>
                </div>
              </FloatingFocusManager>
            )}
          </AnimatePresence>
        </FloatingPortal>
      )}
    </DatePickerField>
  );
}
