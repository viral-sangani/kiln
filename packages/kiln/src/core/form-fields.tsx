"use client";

// How a field takes part in its form, for the fields that aren't one native control: it posts under its name, posts
// nothing while disabled, goes back to its start when the form is reset, and can be required. A field that is one native
// control (Input, Textarea, Checkbox) leaves all of that to the browser: without `value` the control stays uncontrolled,
// so what a form library writes through its `ref` shows. Tested in apps/playground/test/form-fields.test.tsx.

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type RefObject } from "react";

/**
 * Calls `reset` when the form around `field` is reset: by a reset button, by `form.reset()`, or by React after a form
 * action. Put what the component keeps itself back to its default there, and leave a value the caller owns alone, as
 * React does. It runs just before the browser puts its own controls back, so set from the default, not from the DOM.
 * Pass the field's `form` prop as `formId` when it can sit outside its form.
 */
export function useFormReset(field: RefObject<Element | null>, reset: () => void, formId?: string): void {
  const latest = useRef(reset);
  useLayoutEffect(() => {
    latest.current = reset;
  });
  useEffect(() => {
    const onReset = (event: Event) => {
      const element = field.current;
      const form = formId
        ? element?.ownerDocument.getElementById(formId)
        : element && "form" in element
          ? element.form
          : element?.closest("form");
      if (form && event.target === form && !event.defaultPrevented) latest.current();
    };
    // On the document, so it hears the event after the form's own listeners, which may cancel the reset.
    document.addEventListener("reset", onReset);
    return () => document.removeEventListener("reset", onReset);
  }, [field, formId]);
}

/** Whether a disabled `<fieldset>` around the element turns it off. As in HTML, what sits in its first legend stays on. */
function inDisabledFieldset(element: Element): boolean {
  for (let set = element.closest("fieldset"); set; set = set.parentElement?.closest("fieldset") ?? null) {
    if (set.disabled && !Array.from(set.children).find((child) => child.tagName === "LEGEND")?.contains(element)) return true;
  }
  return false;
}

/**
 * True inside a disabled `<fieldset>`. The browser turns off native controls there by itself; a field built from other
 * elements (a slider's thumb, a radio drawn by hand) adds this to its own `disabled`.
 */
export function useFieldsetDisabled(field: RefObject<Element | null>): boolean {
  const [off, setOff] = useState(false);
  useLayoutEffect(() => {
    const element = field.current;
    if (!element?.closest("fieldset")) return;
    const sync = () => setOff(inDisabledFieldset(element));
    sync();
    const observer = new MutationObserver(sync);
    for (let set = element.closest("fieldset"); set; set = set.parentElement?.closest("fieldset") ?? null) observer.observe(set, { attributeFilter: ["disabled"] });
    return () => observer.disconnect();
  }, [field]);
  return off;
}

export interface FormValueProps {
  /** The name to post under. Nothing posts without one. */
  name?: string;
  /** What to post: one value, several under the same name, or nothing for null and an empty list. "" posts as empty. */
  value: string | readonly string[] | null | undefined;
  /** The id of the field's form, when the field sits outside it. */
  form?: string;
  /** A disabled field posts nothing and is never missing. */
  disabled?: boolean;
  /** Stops the form from being sent while there is no value, with the browser's own message at the field. */
  required?: boolean;
  /** With `required`: counts as missing even with a value, e.g. a code with cells still empty. */
  incomplete?: boolean;
  /** Called when the browser points at the missing field: move focus to its real control. */
  onMissing?: () => void;
}

// Under the field, over its full width, so the browser's message points at it. Its wrapper needs `relative`.
const MISSING: CSSProperties = { position: "absolute", insetInline: 0, bottom: 0, width: "100%", height: 1, margin: 0, padding: 0, border: 0, opacity: 0, pointerEvents: "none" };

/** What a field without a native control of its own gives its form. Renders nothing you can see. */
export function FormValue({ name, value, form, disabled, required, incomplete, onMissing }: FormValueProps) {
  const values = value == null ? [] : typeof value === "string" ? [value] : value;
  return (
    <>
      {name && values.map((item, i) => <input key={i} type="hidden" name={name} value={item} form={form} disabled={disabled} />)}
      {required && !disabled && (
        <input
          aria-hidden
          tabIndex={-1}
          autoComplete="off"
          required
          form={form}
          value={!incomplete && values.some((item) => item !== "") ? "set" : ""}
          onChange={() => {}}
          onFocus={onMissing}
          style={MISSING}
        />
      )}
    </>
  );
}

type TextControl = HTMLInputElement | HTMLTextAreaElement;
type TextValue = ComponentProps<"input">["value"];

/** The browser's own `value` accessor for a control, from its prototype chain. */
function valueAccessor(element: TextControl): PropertyDescriptor | undefined {
  for (let proto = Object.getPrototypeOf(element); proto; proto = Object.getPrototypeOf(proto)) {
    const found = Object.getOwnPropertyDescriptor(proto, "value");
    if (found) return found;
  }
}

/**
 * What a native text control really holds, for the parts a component draws from it (a clear button, a counter, an
 * automatic height) while the control is uncontrolled. Typing, autofill, a form reset and a value written through the
 * ref (react-hook-form's `register`, `setValue` and `reset`) all show. Controlled fields derive this text from
 * the caller alone. A native input listener can otherwise render the old value back into the field before
 * React's delegated onChange gets the keystroke.
 */
export function useNativeValue(field: RefObject<TextControl | null>, value: TextValue, defaultValue: TextValue): string {
  const controlled = value !== undefined;
  const [text, setText] = useState(() => String(defaultValue ?? ""));
  useLayoutEffect(() => {
    if (controlled) return;
    const element = field.current;
    if (!element) return;
    const sync = () => setText(element.value);
    sync();
    // A value written by script fires no event, so listen at the setter: wrap the one in place (React's own tracker,
    // which it needs to see changes) and put it back after.
    const own = Object.getOwnPropertyDescriptor(element, "value");
    const inner = own ?? valueAccessor(element);
    if (inner?.get && inner.set) {
      const { get, set } = inner;
      Object.defineProperty(element, "value", {
        configurable: true,
        enumerable: inner.enumerable,
        get() {
          return get.call(this);
        },
        set(next: string) {
          set.call(this, next);
          sync();
        },
      });
    }
    // A reset puts the control back to its default just after this event, unless someone cancels it.
    const onReset = (event: Event) => {
      if (event.target === element.form && !event.defaultPrevented) setText(element.defaultValue);
    };
    element.addEventListener("input", sync);
    element.addEventListener("change", sync);
    document.addEventListener("reset", onReset);
    return () => {
      element.removeEventListener("input", sync);
      element.removeEventListener("change", sync);
      document.removeEventListener("reset", onReset);
      if (own) Object.defineProperty(element, "value", own);
      else delete (element as { value?: string }).value;
    };
  }, [field, controlled]);
  return controlled ? String(value) : text;
}

/**
 * Writes text into a native control as if the person typed it: the control changes, then an `input` event runs the
 * React `onChange` and every listener a form library put there. Use it for a clear button or a picked suggestion.
 */
export function setNativeValue(element: TextControl, text: string): void {
  // The prototype's setter goes past React's value tracker, so React sees a change and runs onChange.
  valueAccessor(element)?.set?.call(element, text);
  element.dispatchEvent(new Event("input", { bubbles: true }));
}
