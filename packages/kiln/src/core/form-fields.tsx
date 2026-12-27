"use client";

// How a field takes part in its form, for the fields that aren't one native control: it posts under its name, posts
// nothing while disabled, goes back to its start when the form is reset, and can be required. A field that is one native
// control (Input, Textarea, Checkbox) leaves all of that to the browser: without `value` the control stays uncontrolled,
// so what a form library writes through its `ref` shows. Tested in apps/playground/test/form-fields.test.tsx.

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";

/**
 * Calls `reset` when the form around `field` is reset: by a reset button, by `form.reset()`, or by React after a form
 * action. Put what the component keeps itself back to its default there, and leave a value the caller owns alone, as
 * React does. It runs just before the browser puts its own controls back, so set from the default, not from the DOM.
 */
export function useFormReset(field: RefObject<Element | null>, reset: () => void): void {
  const latest = useRef(reset);
  useLayoutEffect(() => {
    latest.current = reset;
  });
  useEffect(() => {
    const onReset = (event: Event) => {
      const element = field.current;
      const form = element && "form" in element ? element.form : element?.closest("form");
      if (form && event.target === form && !event.defaultPrevented) latest.current();
    };
    // On the document, so it hears the event after the form's own listeners, which may cancel the reset.
    document.addEventListener("reset", onReset);
    return () => document.removeEventListener("reset", onReset);
  }, [field]);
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
  /** Called when the browser points at the missing field: move focus to its real control. */
  onMissing?: () => void;
}

// Under the field, over its full width, so the browser's message points at it. Its wrapper needs `relative`.
const MISSING: CSSProperties = { position: "absolute", insetInline: 0, bottom: 0, width: "100%", height: 1, margin: 0, padding: 0, border: 0, opacity: 0, pointerEvents: "none" };

/** What a field without a native control of its own gives its form. Renders nothing you can see. */
export function FormValue({ name, value, form, disabled, required, onMissing }: FormValueProps) {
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
          value={values.some((item) => item !== "") ? "set" : ""}
          onChange={() => {}}
          onFocus={onMissing}
          style={MISSING}
        />
      )}
    </>
  );
}
