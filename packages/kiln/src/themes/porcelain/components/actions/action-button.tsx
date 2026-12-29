/*!
 * Kiln · Porcelain · Action button
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/action-button/action-button.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/motion/button/stateful.tsx @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: built on Kiln's Button (its variants, sizes, shapes and ripple) with ActionSwapText for the label;
 * beUI's Stateful button joins as a controlled `status` pair with an error state and its letter cascade as an `effect`;
 * the name follows the visible label, and the live region sits beside the button rather than inside it; the shared
 * reduced-motion hook and motion tokens.
 */
"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion, type TargetAndTransition, type Transition } from "motion/react";
import { CircleAlert } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { ButtonSpinner, DrawnCheck, isThenable } from "../../../../core/buttons.js";
import { Button, type ButtonProps, type ButtonSize } from "./button.js";
import { ActionSwapText, type ActionSwapEffect } from "./action-swap.js";

/** Where the button is: resting, running its action, done, or failed. */
export type ActionButtonStatus = "idle" | "pending" | "success" | "error";

export interface ActionButtonProps extends Omit<ButtonProps, "children" | "loading" | "trailingIcon" | "shortcut"> {
  /** The resting label, a verb for what happens, e.g. "Save changes". */
  label: string;
  /** Shown while the action runs, e.g. "Saving". */
  pendingLabel?: string;
  /** Shown once it worked, e.g. "Saved". */
  successLabel?: string;
  /** Shown when it failed, e.g. "Try again". */
  errorLabel?: string;
  /** A trailing icon at rest, e.g. <ArrowRight />. It leaves in the direction of the action and comes back from behind. */
  icon?: ReactNode;
  /** Runs on press, e.g. () => api.save(draft). Return a promise: the button shows pending until it settles, then
   *  success, or error if it rejects. Leave it out to drive `status` yourself. */
  onAction?: () => void | PromiseLike<unknown>;
  /** Called with the rejection when `onAction` fails, e.g. (error) => toast.error(String(error)). */
  onActionError?: (error: unknown) => void;
  /** Controlled status, e.g. from a mutation: isPending ? "pending" : isSuccess ? "success" : "idle". */
  status?: ActionButtonStatus;
  /** Starting status when uncontrolled. */
  defaultStatus?: ActionButtonStatus;
  /** Called when the status changes, including the return to idle after `resetAfter`. */
  onStatusChange?: (status: ActionButtonStatus) => void;
  /** Milliseconds a success or error stays before the button returns to idle; 0 keeps it. */
  resetAfter?: number;
  /** How the label changes: "morph" keeps shared letters ("Save" to "Saved"), "cascade" rolls letter by letter. */
  effect?: ActionSwapEffect;
}

/** The trailing icon's box and the gap before it, per size, so the slot opens and closes with the gap included. */
const SLOT: Record<ButtonSize, { icon: number; gap: number }> = {
  xs: { icon: 16, gap: 4 },
  sm: { icon: 16, gap: 6 },
  md: { icon: 20, gap: 8 },
  lg: { icon: 20, gap: 8 },
  xl: { icon: 20, gap: 8 },
};

const shown: TargetAndTransition = { opacity: 1, x: 0, scale: 1, filter: "blur(0px)" };
const iconIn: TargetAndTransition = { opacity: 0, scale: 0.6, filter: "blur(2px)" };
const iconOut: TargetAndTransition = { ...iconIn, transition: { duration: durations.fast, ease: easings.out } };
/** The resting icon leaves in the direction of the action and returns from behind once the button resets. */
const arrowIn: TargetAndTransition = { opacity: 0, x: -6, filter: "blur(2px)" };
const arrowOut: TargetAndTransition = { opacity: 0, x: 8, filter: "blur(2px)", transition: { duration: durations.fast, ease: easings.out } };
const fadeIn: TargetAndTransition = { opacity: 0 };
const fadeOut: TargetAndTransition = { opacity: 0, transition: { duration: 0 } };
/** Scale rides the spring; opacity and blur tween, so the blur never overshoots below zero. */
const iconEnter: Transition = { ...springs.snap, opacity: { duration: durations.fast, ease: easings.out }, filter: { duration: durations.fast, ease: easings.out } };

/**
 * A button that runs an action and answers in place: its label morphs to "Saving" with a spinner, then "Saved" with a
 * tick that draws itself (or "Try again" if it failed), and it returns to rest on its own. The label keeps the width of
 * the longest of its words, so nothing around it jumps. Pass `onAction` and it drives itself, or control `status`.
 */
export function ActionButton({
  label,
  pendingLabel = "Saving",
  successLabel = "Saved",
  errorLabel = "Try again",
  icon,
  onAction,
  onActionError,
  status: statusProp,
  defaultStatus = "idle",
  onStatusChange,
  resetAfter = 2400,
  effect = "morph",
  size = "md",
  disabled,
  onClick,
  ...rest
}: ActionButtonProps) {
  const reduce = useReduceMotion();
  const [status, setStatus] = useControllableState(statusProp, defaultStatus, onStatusChange);
  const run = useRef(0);
  useEffect(
    () => () => {
      run.current += 1;
    },
    [],
  );

  // A result returns to rest by itself; a new status (or a press) restarts the clock.
  useEffect(() => {
    if ((status !== "success" && status !== "error") || resetAfter <= 0) return;
    const timer = window.setTimeout(() => setStatus("idle"), resetAfter);
    return () => window.clearTimeout(timer);
  }, [status, resetAfter, setStatus]);

  async function press(event: MouseEvent<HTMLButtonElement>) {
    if (status === "pending") return;
    onClick?.(event);
    if (event.defaultPrevented || !onAction) return;
    const id = ++run.current;
    let result: void | PromiseLike<unknown>;
    try {
      result = onAction();
      if (isThenable(result)) {
        setStatus("pending");
        await result;
      }
      if (id === run.current) setStatus("success");
    } catch (error) {
      if (id !== run.current) return;
      setStatus("error");
      onActionError?.(error);
    }
  }

  const pending = status === "pending";
  const text = status === "pending" ? pendingLabel : status === "success" ? successLabel : status === "error" ? errorLabel : label;
  const glyph = status === "pending" ? <ButtonSpinner reduced={reduce} /> : status === "success" ? <DrawnCheck reduced={reduce} /> : status === "error" ? <CircleAlert strokeWidth={1.75} /> : icon;
  const resting = status === "idle";
  const slot = SLOT[size];

  return (
    <>
      <Button
        {...rest}
        size={size}
        disabled={disabled}
        // Pending stays focusable (aria-disabled, not disabled), so a keyboard user keeps focus through the whole save.
        aria-disabled={pending || rest["aria-disabled"] || undefined}
        aria-busy={pending || undefined}
        data-status={status}
        onClick={press}
        className={`${pending ? "cursor-progress" : ""} ${rest.className ?? ""}`}
      >
        <span className="inline-flex items-center">
          <ActionSwapText text={text} effect={effect} reserve={[label, pendingLabel, successLabel, errorLabel]} align="center" />
          <motion.span
            aria-hidden="true"
            className="grid shrink-0 place-items-center justify-end overflow-visible [&>*]:[grid-area:1/1]"
            initial={false}
            animate={{ width: glyph ? slot.icon + slot.gap : 0 }}
            transition={reduce ? { duration: 0 } : springs.glide}
          >
            <AnimatePresence initial={false}>
              {glyph ? (
                <motion.span
                  key={status}
                  className="grid place-items-center [&>svg]:size-full"
                  style={{ width: slot.icon, height: slot.icon }}
                  initial={reduce ? fadeIn : resting ? arrowIn : iconIn}
                  animate={shown}
                  exit={reduce ? fadeOut : resting ? arrowOut : iconOut}
                  transition={reduce ? { duration: durations.instant } : iconEnter}
                >
                  {glyph}
                </motion.span>
              ) : null}
            </AnimatePresence>
          </motion.span>
        </span>
      </Button>
      <span className="sr-only" role="status">
        {status === "pending" ? pendingLabel : status === "success" ? successLabel : status === "error" ? errorLabel : ""}
      </span>
    </>
  );
}
