/*!
 * Kiln · Porcelain · Newsletter signup
 * Ported from UI Stacks (https://github.com/nazmijavier/uistacks), components/marketing/newsletter-signup.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/newsletter-signup/newsletter-signup.tsx @ 8302b52 (the stack of past issues). Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Also: `issues` puts a stack of past issues in a tray at the top of the card; on success the upcoming issue, addressed
 * to the reader, lands on the front (with reduced motion it only fades in).
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion, type Transition, type Variants } from "motion/react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, springs } from "../../../../core/motion.js";

/** One story teased in an issue. */
export interface NewsletterSignupStory {
  /** e.g. "Naming colours by role, not by hue". */
  title: string;
  /** Reading time in minutes, e.g. 5. */
  minutes: number;
  /** A square thumbnail, e.g. "/issues/52/reading-nook.jpg". It is decorative, so it has no alt text. */
  image?: string;
  /** Shown on a neutral tile when there is no image, e.g. <BookOpen size={16} strokeWidth={1.75} />. */
  icon?: ReactNode;
}

/** One issue as it appears on the stack. */
export interface NewsletterSignupIssue {
  /** e.g. 52. */
  number: number;
  /** The send date as it should read, e.g. "Thursday, January 7". */
  date: string;
  /** e.g. "Tokens that survive a rebrand". */
  subject: string;
  /** Up to three stories; any more are left out. */
  stories: NewsletterSignupStory[];
}

/** The newsletter behind the form: its recent issues, and the next one, which joins them when someone subscribes. */
export interface NewsletterSignupPublication {
  /** The masthead, e.g. "Slow Pixels". */
  name: string;
  /** The next issue. On success it lands on the front of the stack, addressed to the new reader. */
  upcoming: NewsletterSignupIssue;
  /** Recent issues, newest first; the first three make the stack. */
  recent: NewsletterSignupIssue[];
}

export interface NewsletterSignupProps {
  /** The heading. */
  title?: ReactNode;
  /** One line under the heading. */
  description?: ReactNode;
  placeholder?: string;
  buttonLabel?: string;
  /** Called with the address after it passes the format check. Return a promise: while it runs the button shows a
   *  sending state; a rejection shows its message (or `errorMessage`) as the error line. */
  onSubscribe: (email: string) => Promise<unknown> | void;
  /** A small note under the field, e.g. how often you write. `false` hides it. */
  privacy?: ReactNode | false;
  /** The heading of the success state. Default "Check your inbox". */
  successTitle?: ReactNode;
  /** The button that returns to the form with the address kept. Default "Use another email". */
  resetLabel?: string;
  /** Shown when `onSubscribe` rejects without a message. */
  errorMessage?: string;
  /** A stack of recent issues in a tray at the top of the card. On success the upcoming issue, addressed to the new
   *  reader, lands on the front and the others step back. Leave it out for the plain card. */
  issues?: NewsletterSignupPublication;
  className?: string;
}

type Status = "idle" | "sending" | "done";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const spring = { type: "spring", stiffness: 420, damping: 36 } as const;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";

/** Eases its height to fit its content (measured), so swapping the form for the success state never jumps. */
function AutoHeight({ children, reduce }: { children: ReactNode; reduce: boolean }) {
  const inner = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<number | "auto">("auto");
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight + 12));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <motion.div initial={false} animate={{ height: h }} transition={reduce ? { duration: 0 } : spring} className="-m-1.5 overflow-hidden p-1.5">
      <div ref={inner}>{children}</div>
    </motion.div>
  );
}

/** How far each issue behind the front one peeks out above it, in px. */
const STEP = 12;
/** An outline, and a shade that darkens the issues further back. Every depth has both shadows, so the change can ease. */
const PAPER = [
  "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_12%,transparent),inset_0_0_0_999px_color-mix(in_srgb,var(--kiln-shade)_0%,transparent)]",
  "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_12%,transparent),inset_0_0_0_999px_color-mix(in_srgb,var(--kiln-shade)_3%,transparent)]",
  "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_12%,transparent),inset_0_0_0_999px_color-mix(in_srgb,var(--kiln-shade)_6%,transparent)]",
];

/** One issue: masthead, date (and on the new one, who it is for), subject, and up to three stories. */
function IssueCard({ issue, name, to }: { issue: NewsletterSignupIssue; name: string; to?: string }) {
  return (
    <>
      <span className="flex items-baseline justify-between gap-3">
        <span className="truncate text-lead font-medium leading-6 tracking-[-0.011em] text-ink">{name}</span>
        <span className="shrink-0 text-caption leading-4 tabular-nums text-ink-muted">Issue {issue.number}</span>
      </span>
      <span className="mt-0.5 flex min-w-0 gap-1.5 whitespace-nowrap text-caption leading-4 text-ink-muted">
        {/* Once the issue is addressed, the reader matters more than the date on a narrow card. */}
        <span className={to ? "@max-[24rem]:hidden" : ""}>{issue.date}</span>
        {to && (
          <>
            <span aria-hidden className="@max-[24rem]:hidden">
              ·
            </span>
            <span className="min-w-0 truncate">
              To <span className="text-ink">{to}</span>
            </span>
          </>
        )}
      </span>
      <span className="mt-4 block text-balance border-t border-line pt-4 text-lead font-medium leading-6 tracking-[-0.011em] text-ink">{issue.subject}</span>
      <ul className="mt-3 grid gap-2.5">
        {issue.stories.slice(0, 3).map((story) => (
          <li key={story.title} className={`grid min-h-10 items-center gap-3 ${story.image || story.icon ? "grid-cols-[40px_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"}`}>
            {story.image ? (
              <img src={story.image} alt="" width={40} height={40} className="block size-10 rounded-control-sm bg-tint object-cover" />
            ) : story.icon ? (
              <span aria-hidden className="grid size-10 place-items-center rounded-control-sm bg-tint text-ink-muted">
                {story.icon}
              </span>
            ) : null}
            <span className="line-clamp-2 text-body leading-5 text-ink-muted">{story.title}</span>
            <span className="whitespace-nowrap text-caption leading-4 tabular-nums text-ink-muted @max-[22rem]:hidden">{story.minutes} min</span>
          </li>
        ))}
      </ul>
    </>
  );
}

type Placement = { depth: number; upcoming: boolean };

/**
 * Recent issues stacked in one grid cell: the front one flat, each one behind it raised and a little smaller so its
 * top edge shows. On success the upcoming issue rises from the form onto the front and the oldest drops away behind.
 */
function IssueStack({ publication, to, reduce }: { publication: NewsletterSignupPublication; to: string; reduce: boolean }) {
  const issues = (to ? [publication.upcoming, ...publication.recent] : publication.recent).slice(0, 3);
  // Position rides the spring; opacity settles fast so two issues never read through each other. With reduced motion
  // the issues take their places at once and only fade in, and leave at once.
  const variants: Variants = reduce
    ? {
        placed: ({ depth }: Placement) => ({ opacity: 1, y: -depth * STEP, scale: 1 - depth * 0.045, transition: { duration: 0, opacity: { duration: durations.fast } } }),
        away: { opacity: 0, transition: { duration: 0 } },
      }
    : {
        placed: ({ depth }: Placement) => ({ opacity: 1, y: -depth * STEP, scale: 1 - depth * 0.045 }),
        away: ({ upcoming }: Placement) => (upcoming ? { opacity: 0, y: 56, scale: 1 } : { opacity: 0, y: -3 * STEP, scale: 1 - 3 * 0.045 }),
      };
  const settle: Transition = { ...springs.glide, opacity: { duration: durations.instant } };
  return (
    <div className="grid h-full pt-6 [mask-image:linear-gradient(to_bottom,var(--kiln-ink)_calc(100%-64px),transparent)]">
      <AnimatePresence initial={false}>
        {issues.map((issue, depth) => {
          const upcoming = issue === publication.upcoming;
          return (
            <motion.article
              key={issue.number}
              aria-hidden={depth > 0 || undefined}
              aria-label={depth === 0 ? `${publication.name}, issue ${issue.number}` : undefined}
              custom={{ depth, upcoming } satisfies Placement}
              variants={variants}
              initial="away"
              animate="placed"
              exit="away"
              transition={settle}
              style={{ zIndex: 3 - depth }}
              className={`grid min-w-0 origin-top content-start self-start rounded-panel bg-panel px-5 pb-4 pt-5 transition-shadow duration-300 [grid-area:1/1] motion-reduce:transition-none ${PAPER[depth]}`}
            >
              <IssueCard issue={issue} name={publication.name} to={upcoming ? to : undefined} />
            </motion.article>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/**
 * An email capture card: heading, one line, and the address field with its Subscribe button in one pill. The address
 * is checked before sending (an inline error line), the button shows a sending state while `onSubscribe` runs, and
 * the card settles into "Check your inbox" with the address and a way back to the form. With `issues`, a tray at the
 * top holds a stack of recent issues, and subscribing drops the next one, addressed to the reader, onto the front.
 */
export function NewsletterSignup({
  title = "Get the changelog by email",
  description = "New components and fixes, once a month.",
  placeholder = "you@company.com",
  buttonLabel = "Subscribe",
  onSubscribe,
  privacy = "One email a month. Leave with one click.",
  successTitle = "Check your inbox",
  resetLabel = "Use another email",
  errorMessage = "We couldn't sign you up. Try again in a moment.",
  issues,
  className = "",
}: NewsletterSignupProps) {
  const reduce = useReduceMotion();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const doneHeading = useRef<HTMLHeadingElement>(null);

  // The form (and the focused button) unmounts on success, so focus moves to the new heading instead of the page.
  useEffect(() => {
    if (status === "done") doneHeading.current?.focus({ preventScroll: true });
  }, [status]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    const value = email.trim();
    if (!value) return fail("Enter your email address.");
    if (!EMAIL.test(value)) return fail("That address looks incomplete. Check it and try again.");
    setError("");
    setStatus("sending");
    try {
      await onSubscribe(value);
      setEmail(value);
      setStatus("done");
    } catch (err) {
      setStatus("idle");
      fail(err instanceof Error && err.message ? err.message : errorMessage);
    }
  };

  function fail(text: string) {
    setError(text);
    input.current?.focus();
  }

  const back = () => {
    setStatus("idle");
    // the form mounts again; focus it once it is in the DOM
    requestAnimationFrame(() => input.current?.select());
  };

  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, y: 8, filter: "blur(2px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, exit: { opacity: 0, y: -8, filter: "blur(2px)" } };
  const sending = status === "sending";

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`w-full max-w-[480px] rounded-panel bg-panel p-5 shadow-resting sm:p-6 ${issues ? "@container overflow-hidden" : ""} ${className}`}
    >
      {issues && (
        <div className="-mx-5 -mt-5 mb-5 h-[232px] overflow-hidden border-b border-line bg-inset px-8 pt-5 @max-[26rem]:h-[216px] @max-[26rem]:px-5 sm:-mx-6 sm:-mt-6 sm:mb-6">
          <IssueStack publication={issues} to={status === "done" ? email : ""} reduce={reduce} />
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {sending ? "Sending" : status === "done" ? `Subscribed. We sent a confirmation link to ${email}.` : ""}
      </p>
      <AutoHeight reduce={reduce}>
        <AnimatePresence mode="popLayout" initial={false}>
          {status === "done" ? (
            <motion.div key="done" {...swap} transition={reduce ? { duration: 0.15 } : spring}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-panel text-ink shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_14%,transparent)]">
                <motion.svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <motion.path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    initial={{ pathLength: reduce ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: reduce ? 0 : 0.45, delay: reduce ? 0 : 0.12, ease: "easeOut" }}
                  />
                </motion.svg>
              </span>
              <h3 ref={doneHeading} tabIndex={-1} id={`${id}-title`} className="mt-4 outline-none text-lead font-medium leading-6 tracking-[-0.011em] text-ink">
                {successTitle}
              </h3>
              <p className="mt-1 text-pretty text-body leading-5 text-ink-muted">
                We sent a confirmation link to <span className="break-all font-medium text-ink">{email}</span>. Open it to finish signing up.
              </p>
              <button
                type="button"
                onClick={back}
                className={`mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-panel px-3.5 text-body font-medium text-ink shadow-button relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 transition-transform active:scale-[0.97] dark:bg-float ${focusRing}`}
              >
                <ArrowLeft size={16} strokeWidth={1.5} aria-hidden />
                {resetLabel}
              </button>
            </motion.div>
          ) : (
            <motion.div key="form" {...swap} transition={reduce ? { duration: 0.15 } : spring}>
              <h3 id={`${id}-title`} className="text-lead font-medium leading-6 tracking-[-0.011em] text-ink">
                {title}
              </h3>
              {description && <p className="mt-1 text-pretty text-body leading-5 text-ink-muted">{description}</p>}
              <form noValidate onSubmit={submit} className="mt-4">
                <label htmlFor={`${id}-email`} className="sr-only">
                  Email address
                </label>
                <div
                  className={`flex h-11 items-center gap-1 rounded-full bg-panel p-1 pl-4 transition-shadow dark:bg-inset ${
                    error
                      ? "shadow-[inset_0_0_0_1px_var(--kiln-critical)]"
                      : "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_14%,transparent)] focus-within:shadow-[inset_0_0_0_1px_var(--kiln-signal),0_0_0_3px_color-mix(in_srgb,var(--kiln-signal)_18%,transparent)]"
                  }`}
                >
                  <input
                    ref={input}
                    id={`${id}-email`}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    spellCheck={false}
                    value={email}
                    readOnly={sending}
                    placeholder={placeholder}
                    aria-invalid={Boolean(error) || undefined}
                    aria-describedby={error ? `${id}-error` : privacy !== false ? `${id}-note` : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError("");
                    }}
                    className="h-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-faint"
                  />
                  <motion.button
                    type="submit"
                    aria-disabled={sending || undefined}
                    whileTap={reduce || sending ? undefined : { scale: 0.97 }}
                    className={`relative grid h-9 shrink-0 place-items-center rounded-full bg-[image:var(--kiln-button-primary-fill)] px-4 text-body font-medium text-on-contrast shadow-button-primary ${focusRing}`}
                  >
                    {/* Both labels share one grid cell, so the button keeps its width when it swaps. */}
                    <span className={`col-start-1 row-start-1 transition-opacity ${sending ? "opacity-0" : ""}`}>{buttonLabel}</span>
                    <span aria-hidden className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-opacity ${sending ? "" : "opacity-0"}`}>
                      <Loader2 size={16} strokeWidth={1.5} className={reduce ? "" : "animate-spin"} />
                      Sending
                    </span>
                  </motion.button>
                </div>
                <AnimatePresence initial={false} mode="popLayout">
                  {error ? (
                    <motion.p
                      key="error"
                      id={`${id}-error`}
                      role="alert"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="mt-2 pl-4 text-label leading-5 text-critical-ink"
                    >
                      {error}
                    </motion.p>
                  ) : privacy !== false ? (
                    <motion.p
                      key="note"
                      id={`${id}-note`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="mt-2 flex items-center gap-1.5 pl-4 text-label leading-5 text-ink-muted"
                    >
                      <Check size={14} strokeWidth={1.5} aria-hidden className="shrink-0" />
                      {privacy}
                    </motion.p>
                  ) : null}
                </AnimatePresence>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </AutoHeight>
    </section>
  );
}
