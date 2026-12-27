"use client";

// How a short form posts, for Porcelain's Newsletter signup, Waitlist form, Sticky signup and Feedback widget: it checks
// its one field, then sends it one of three ways, and says when it is done or what went wrong.
// - `onSubmit`-style handler (a function of the value): runs on the client; a rejection is the error line.
// - `action` as a function: a React form action (a server action, say). It gets the FormData; a throw is the error.
// - `action` as a URL: the browser posts the form itself and the server answers with a new page, which renders the
//   form with `error` or with `defaultStatus="done"`.
// A reset of the form (a reset button, `form.reset()`, React after an action) puts it back to idle. No Tailwind classes
// here: core is not a Tailwind source. Tested in apps/playground/test/feedback.test.tsx.

import { useLayoutEffect, useRef, useState, type SubmitEvent, type ReactNode, type RefObject } from "react";
import { useControllableState } from "./state.js";
import { useFormReset } from "./form-fields.js";

/** Idle shows the form, sending while it is on its way, done once it arrived. */
export type SignupStatus = "idle" | "sending" | "done";

/** Where a short form sends to: a URL the browser posts to, or a React form action that gets the form's data. */
export type SignupAction = string | ((formData: FormData) => unknown);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The problem with an email address, or null: `missing` when it is empty, `invalid` when it doesn't look like one. */
export function signupEmailProblem(value: string, words: { missing: string; invalid: string }): string | null {
  if (!value) return words.missing;
  return EMAIL.test(value) ? null : words.invalid;
}

export interface SignupOptions<R> {
  /** The form, so a reset of it reaches the component. */
  form: RefObject<HTMLFormElement | null>;
  /** The name of the field to read and check. */
  name: string;
  status?: SignupStatus;
  defaultStatus?: SignupStatus;
  onStatusChange?: (status: SignupStatus) => void;
  action?: SignupAction;
  /** Runs on the client with the trimmed value. Its result goes to `onDone`. */
  handler?: (value: string) => R | Promise<R>;
  /** The problem with the trimmed value, or null to send it. */
  validate?: (value: string) => string | null;
  /** What arrived before this page loaded, for a form that starts done. */
  defaultSubmitted?: string;
  /** A message from the server, shown until the person edits the field. */
  error?: ReactNode;
  /** Shown when sending fails without a message of its own. */
  failMessage: string;
  /** Called once it arrived, with the value and what the handler or action returned. */
  onDone?: (value: string, result: R | unknown) => void;
  /** Called when the field shows a problem: move focus to it. */
  onFail?: () => void;
  /** Called when the form is reset, after the status goes back to idle: clear what the component keeps. */
  onReset?: () => void;
}

export interface Signup {
  status: SignupStatus;
  /** The line to show under the field: the client's own problem, or the server's message. */
  error: ReactNode;
  /** Call as the person edits the field: the error line goes. */
  clearError: () => void;
  /** The value that last arrived, for the done state. */
  submitted: string;
  /** Goes back to the form from the done state. */
  restart: () => void;
  /** For the form's `onSubmit`. */
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  /** For the form's `action`. */
  action: string | ((formData: FormData) => Promise<void>) | undefined;
}

/**
 * The form's `method`: none for a React action, which React sends itself, and otherwise a POST, so a form submitted
 * before it hydrates never puts what was typed in the URL.
 */
export function signupMethod(action: SignupAction | undefined, method: "post" | "get" = "post"): "post" | "get" | undefined {
  if (typeof action === "function") return undefined;
  return typeof action === "string" ? method : "post";
}

/** The state and handlers for one short form. Spread `onSubmit` and `action` on the `<form>`. */
export function useSignup<R = unknown>(options: SignupOptions<R>): Signup {
  const [status, setStatus] = useControllableState(options.status, options.defaultStatus ?? "idle", options.onStatusChange);
  const [own, setOwn] = useState<ReactNode>(null);
  // The server's message the person has typed past, so it hides until a new one arrives.
  const [dismissed, setDismissed] = useState<ReactNode>(undefined);
  const [submitted, setSubmitted] = useState(options.defaultSubmitted ?? "");
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });

  const fail = (message: ReactNode) => {
    setOwn(message);
    latest.current.onFail?.();
  };

  const run = async (value: string, work: () => unknown) => {
    try {
      const result = await work();
      setSubmitted(value);
      latest.current.onDone?.(value, result);
      setStatus("done");
    } catch (error) {
      setStatus("idle");
      fail(error instanceof Error && error.message ? error.message : latest.current.failMessage);
    }
  };

  // React resets a form once its action has run, which here has also caught any error: that reset is not the person
  // starting again, so a failed address stays for another try.
  const actionRan = useRef(false);
  useFormReset(options.form, () => {
    if (actionRan.current) {
      actionRan.current = false;
      return;
    }
    setStatus("idle");
    setOwn(null);
    setDismissed(latest.current.error);
    latest.current.onReset?.();
  });

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    const now = latest.current;
    if (status === "sending") {
      event.preventDefault();
      return;
    }
    const value = String(new FormData(event.currentTarget).get(now.name) ?? "").trim();
    const problem = now.validate?.(value) ?? null;
    if (problem) {
      event.preventDefault();
      fail(problem);
      return;
    }
    setOwn(null);
    setDismissed(undefined);
    if (now.handler) {
      event.preventDefault();
      setStatus("sending");
      void run(value, () => now.handler!(value));
      return;
    }
    // Nowhere to send it: never let the browser fall back to its default, a GET that puts the address in the URL.
    if (!now.action) {
      event.preventDefault();
      fail(now.failMessage);
      return;
    }
    // A React action or the browser's own post takes it from here. Set now, in the event, so it shows at once.
    setStatus("sending");
  };

  const given = options.action;
  const action =
    typeof given === "function"
      ? async (formData: FormData) => {
          actionRan.current = true;
          await run(String(formData.get(latest.current.name) ?? "").trim(), () => given(formData));
        }
      : given;

  const server = options.error != null && options.error !== false && options.error !== "" && options.error !== dismissed ? options.error : null;
  return {
    status,
    error: own ?? server,
    clearError: () => {
      setOwn(null);
      setDismissed(latest.current.error);
    },
    submitted,
    restart: () => setStatus("idle"),
    onSubmit,
    action,
  };
}
