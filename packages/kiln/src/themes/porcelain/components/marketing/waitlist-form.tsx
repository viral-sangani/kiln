/*!
 * Kiln · Porcelain · Waitlist form
 * Based on UI Stacks (https://github.com/nazmijavier/uistacks), components/marketing/waitlist-form.tsx @ 71248f2.
 * Copyright (c) 2026 UI Stacks (Meya Lab). MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: design tokens and theme utilities, the shared reduced-motion hook, motion tokens.
 * Rewritten for Kiln: rebuilt on core/signup.ts like Newsletter signup; no made-up count, names or share link by default.
 * Also: it posts as a real form, to a URL or a React action, through the shared signup hook; no made-up count, names
 * or share link by default; every word in `labels`.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useAnimationControls } from "motion/react";
import { Check, Copy, Loader2 } from "lucide-react";
import { springs } from "../../../../core/motion.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { signupEmailProblem, signupMethod, useSignup, type SignupAction, type SignupStatus } from "../../../../core/signup.js";

export interface WaitlistResult {
  /** Their place in line, e.g. 214. Without it, and without `count`, the joined state leaves the number out. */
  position?: number;
  /** Their personal share link. Defaults to `shareUrl` with a code made from the address. */
  link?: string;
}

/** Every word the form writes itself. `{position}`, `{count}` and `{email}` are filled in. */
export const waitlistFormLabels = {
  /** The field's spoken name. */
  email: "Email address",
  placeholder: "you@example.com",
  submit: "Join waitlist",
  sending: "Joining",
  missing: "Enter your email address.",
  invalid: "That address looks incomplete. Check it and try again.",
  failed: "We couldn't add you. Try again in a moment.",
  /** Under the field, with `count`. */
  waiting: "{count} people are already waiting",
  /** Over the place number. */
  placeLabel: "Your place in line",
  place: "You're number {position}",
  /** The joined heading when there is no place number. */
  joined: "You're on the list",
  /** The joined line. */
  joinedText: "We'll write to {email} when your turn comes.",
  /** Read out once joined. */
  joinedStatus: "You're number {position} on the waitlist.",
  joinedStatusPlain: "You're on the waitlist.",
  /** The share link's spoken name. */
  link: "Your share link",
  copy: "Copy",
  copied: "Copied",
  copiedStatus: "Link copied.",
};

export type WaitlistFormLabels = typeof waitlistFormLabels;

export interface WaitlistFormProps extends Omit<ComponentProps<"section">, "title" | "children" | "onSubmit"> {
  /** The heading, e.g. "Order before the shop opens". */
  title?: ReactNode;
  /** One line under the heading. */
  description?: ReactNode;
  /** People already waiting, shown under the field; the next place is this plus one. Leave it out to show no count. */
  count?: number;
  /** Up to three names for the small avatar row next to the count (first letters only), e.g. ["Ines", "Tomasz"]. */
  people?: string[];
  /** Runs on the client with the address once it passes the check. Resolve with a place and link from your backend, or
   *  reject to show its message. */
  onJoin?: (email: string) => Promise<WaitlistResult | void> | WaitlistResult | void;
  /** Where the form posts without `onJoin`: a URL the browser posts to, or a React form action that gets the FormData
   *  and may return a `WaitlistResult`. A thrown error's message is the error line. */
  action?: SignupAction;
  /** How a URL `action` is sent (default "post"). */
  method?: "post" | "get";
  /** The field's name in the posted form (default "email"). */
  name?: string;
  /** A message from the server, shown until the field is edited. */
  error?: ReactNode;
  /** Idle, sending or done ("joined"), when you track it yourself. */
  status?: SignupStatus;
  /** Where it starts, e.g. "done" for a returning visitor, with `defaultValue`. */
  defaultStatus?: SignupStatus;
  /** Called when the status changes. */
  onStatusChange?: (status: SignupStatus) => void;
  /** The address already on the list, for a form that starts done. */
  defaultValue?: string;
  /** The base of everyone's share link, e.g. "https://bakery.example/waitlist". Without it, and without a `link` from
   *  `onJoin`, there is no share link. */
  shareUrl?: string;
  /** One more line under the place number, e.g. "We write about two weeks before each class." */
  joinedNote?: ReactNode;
  /** Formats the numbers, e.g. "de-DE" for 1.283 (default "en-US"). */
  locale?: string;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<WaitlistFormLabels>;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const spring = springs.glide;
const press = { type: "spring", stiffness: 600, damping: 26 } as const;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const btn =
  "relative isolate inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-body font-medium leading-5 before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:opacity-0 before:transition-opacity";
const primary = `${btn} bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary before:bg-on-contrast hover:before:opacity-[0.08] active:before:opacity-[0.14] ${focusRing}`;
const secondary = `${btn} bg-panel text-ink shadow-button after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_18%,transparent)] dark:after:opacity-100 before:bg-ink hover:before:opacity-[0.04] active:before:opacity-[0.08] dark:bg-float ${focusRing}`;

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));

/** A short, stable referral code from the address (same address, same link). */
function refCode(email: string) {
  let h = 2166136261;
  for (const ch of email.toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h.toString(36).slice(0, 6).padStart(6, "0");
}

/** The share link with the code as `ref`, keeping any query or fragment `shareUrl` already has. */
function refLink(shareUrl: string, email: string) {
  const at = shareUrl.indexOf("#");
  const base = at < 0 ? shareUrl : shareUrl.slice(0, at);
  return `${base}${base.includes("?") ? "&" : "?"}ref=${refCode(email)}${at < 0 ? "" : shareUrl.slice(at)}`;
}

/** Eases its height to fit its content, so swapping the form for the joined state never jumps. */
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

/** The place number: eases down from a little higher and lands on the real place, in tabular figures. */
function Place({ value, reduce, format }: { value: number; reduce: boolean; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const latest = useRef(format);
  useLayoutEffect(() => {
    latest.current = format;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) return void (el.textContent = latest.current(value));
    const from = value + Math.max(24, Math.round(value * 0.2));
    const c = animate(from, value, { duration: 1.2, delay: 0.15, ease: EASE, onUpdate: (n) => (el.textContent = latest.current(Math.round(n))) });
    return () => c.stop();
  }, [value, reduce]);
  return (
    <span ref={ref} className="tabular-nums">
      {format(value)}
    </span>
  );
}

/**
 * A waitlist card: heading, one line, the email field with its Join button, and how many people are already waiting.
 * After a valid address it shows the person's place in line with the number easing into place, and a personal share
 * link with a Copy button. It sends through `onJoin` on the client, or as a real form to `action`, a URL or a React form
 * action; a server's message comes back through `error`.
 */
export function WaitlistForm({
  title = "Join the waitlist",
  description,
  count,
  people = [],
  onJoin,
  action,
  method = "post",
  name = "email",
  error: serverError,
  status: statusProp,
  defaultStatus,
  onStatusChange,
  defaultValue = "",
  shareUrl,
  joinedNote,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: WaitlistFormProps) {
  const text = { ...waitlistFormLabels, ...labels };
  const reduce = useReduceMotion();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const shake = useAnimationControls();
  const [email, setEmail] = useState(defaultValue);
  const [result, setResult] = useState<WaitlistResult>({});
  const [copied, setCopied] = useState(0);
  const [fresh, setFresh] = useState(false);
  const fmt = (n: number) => n.toLocaleString(locale);
  const signup = useSignup<WaitlistResult | void>({
    form,
    name,
    status: statusProp,
    defaultStatus,
    onStatusChange,
    action,
    handler: onJoin,
    validate: (value) => signupEmailProblem(value, text),
    error: serverError,
    failMessage: text.failed,
    defaultSubmitted: defaultValue,
    onDone: (_value, r) => {
      setResult(r && typeof r === "object" ? (r as WaitlistResult) : {});
      setFresh(true);
    },
    onFail: () => {
      input.current?.focus();
      if (!reduce) shake.start({ x: [0, -7, 6, -4, 2, 0], transition: { duration: 0.38, ease: "easeOut" } });
    },
    onReset: () => setEmail(defaultValue),
  });
  const { status, error } = signup;
  const joinedAs = signup.submitted;
  const position = result.position ?? (count === undefined ? undefined : count + 1);
  const link = result.link ?? (shareUrl && joinedAs ? refLink(shareUrl, joinedAs) : undefined);

  // Focus follows the swap to the joined heading (not on first render for a returning visitor).
  useEffect(() => {
    if (status === "done" && fresh) heading.current?.focus({ preventScroll: true });
  }, [status, fresh]);

  // "Copied" stays a moment, then the button reads Copy again.
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(0), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Clipboard blocked (an iframe, an old browser): select the link so Cmd/Ctrl+C still works. Nothing was copied, so the button keeps reading Copy.
      const field = document.getElementById(`${id}-link`) as HTMLInputElement | null;
      field?.focus();
      field?.select();
      return;
    }
    setCopied((n) => n + 1);
  };

  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, y: 10, filter: "blur(3px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, exit: { opacity: 0, y: -10, filter: "blur(3px)" } };
  const sending = status === "sending";
  const [beforeEmail, afterEmail] = text.joinedText.split("{email}");
  const [beforePlace, afterPlace] = text.place.split("{position}");

  return (
    <section aria-labelledby={`${id}-title`} {...rest} className={`w-full max-w-[480px] rounded-panel bg-panel p-5 shadow-resting sm:p-6 ${className}`}>
      <p role="status" aria-live="polite" className="sr-only">
        {sending ? text.sending : status === "done" ? (position === undefined ? text.joinedStatusPlain : fill(text.joinedStatus, { position: fmt(position) })) : ""}
        {copied ? ` ${text.copiedStatus}` : ""}
      </p>
      <AutoHeight reduce={reduce}>
        <AnimatePresence mode="popLayout" initial={false}>
          {status === "done" ? (
            <motion.div key="joined" {...swap} transition={reduce ? { duration: 0.15 } : spring}>
              <motion.span
                aria-hidden
                initial={reduce || !fresh ? false : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 600, damping: 18, delay: 0.05 }}
                className="grid size-10 place-items-center rounded-full bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary"
              >
                <Check size={20} strokeWidth={1.5} />
              </motion.span>
              {position !== undefined && <p className="mt-4 text-label font-medium leading-5 text-ink-muted">{text.placeLabel}</p>}
              <h3 ref={heading} tabIndex={-1} id={`${id}-title`} className={`${position === undefined ? "mt-4" : "mt-0.5"} text-display-sm font-medium leading-9 tracking-[-0.03em] text-ink outline-none`}>
                {position === undefined ? (
                  text.joined
                ) : (
                  <>
                    {beforePlace}
                    <Place value={position} reduce={reduce || !fresh} format={fmt} />
                    {afterPlace}
                  </>
                )}
              </h3>
              <p className="mt-2 text-pretty text-body leading-5 text-ink-muted">
                {beforeEmail}
                {afterEmail !== undefined && <span className="break-all font-medium text-ink">{joinedAs}</span>}
                {afterEmail} {joinedNote}
              </p>
              {link && (
                <div className="mt-5 flex h-11 items-center gap-1 rounded-full bg-inset p-1 ps-4 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_8%,transparent)]">
                  <label htmlFor={`${id}-link`} className="sr-only">
                    {text.link}
                  </label>
                  <input
                    id={`${id}-link`}
                    readOnly
                    dir="ltr"
                    value={link.replace(/^https?:\/\//, "")}
                    onFocus={(e) => e.currentTarget.select()}
                    className="h-full min-w-0 flex-1 truncate bg-transparent text-body text-ink outline-none"
                  />
                  <motion.button type="button" onClick={copy} whileTap={reduce ? undefined : { scale: 0.94 }} transition={press} className={secondary}>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={copied ? "done" : "copy"}
                        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
                        transition={{ type: "spring", stiffness: 600, damping: 22 }}
                        className="grid place-items-center"
                      >
                        {copied ? <Check size={16} strokeWidth={1.5} aria-hidden /> : <Copy size={16} strokeWidth={1.5} aria-hidden />}
                      </motion.span>
                    </AnimatePresence>
                    {copied ? text.copied : text.copy}
                  </motion.button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div key="form" {...swap} transition={reduce ? { duration: 0.15 } : spring}>
              <h3 id={`${id}-title`} className="text-title-sm font-medium leading-7 tracking-[-0.015em] text-ink">
                {title}
              </h3>
              {description && <p className="mt-1 text-pretty text-body leading-5 text-ink-muted">{description}</p>}
              <form ref={form} noValidate method={signupMethod(action, method)} action={signup.action} onSubmit={signup.onSubmit} className="mt-5">
                <label htmlFor={`${id}-email`} className="sr-only">
                  {text.email}
                </label>
                <motion.div
                  animate={shake}
                  className={`flex h-11 items-center gap-1 rounded-full bg-panel p-1 ps-4 transition-shadow dark:bg-inset ${
                    error
                      ? "shadow-[inset_0_0_0_1px_var(--kiln-critical)]"
                      : "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_14%,transparent)] focus-within:shadow-[inset_0_0_0_1px_var(--kiln-signal),0_0_0_3px_color-mix(in_srgb,var(--kiln-signal)_18%,transparent)]"
                  }`}
                >
                  <input
                    ref={input}
                    id={`${id}-email`}
                    name={name}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    spellCheck={false}
                    value={email}
                    readOnly={sending}
                    placeholder={text.placeholder}
                    aria-invalid={Boolean(error) || undefined}
                    aria-describedby={error ? `${id}-error` : count !== undefined ? `${id}-count` : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) signup.clearError();
                    }}
                    className="h-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-faint"
                  />
                  <motion.button type="submit" aria-busy={sending || undefined} whileTap={reduce ? undefined : { scale: 0.94 }} transition={press} className={primary}>
                    {sending && <Loader2 size={16} strokeWidth={1.5} aria-hidden className={reduce ? "" : "animate-spin"} />}
                    {sending ? text.sending : text.submit}
                  </motion.button>
                </motion.div>
                <AnimatePresence initial={false}>
                  {error && (
                    <motion.p
                      id={`${id}-error`}
                      role="alert"
                      initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, height: "auto" }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={spring}
                      className="overflow-hidden"
                    >
                      <span className="block ps-4 pt-2 text-label leading-5 text-critical-ink">{error}</span>
                    </motion.p>
                  )}
                </AnimatePresence>
              </form>
              {count !== undefined && (
                <div id={`${id}-count`} className="mt-4 flex items-center gap-2.5">
                  {people.length > 0 && (
                    <span aria-hidden className="flex -space-x-1.5 rtl:space-x-reverse">
                      {people.slice(0, 3).map((p, i) => (
                        <span key={i} className="grid size-6 place-items-center rounded-full bg-tint text-caption font-medium text-ink-muted ring-2 ring-panel">
                          {p.trim().charAt(0).toUpperCase()}
                        </span>
                      ))}
                    </span>
                  )}
                  <span className="text-label leading-5 text-ink-muted">
                    <Counted text={text.waiting} count={fmt(count)} />
                  </span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </AutoHeight>
    </section>
  );
}

/** The waiting line, with the number set in ink. */
function Counted({ text, count }: { text: string; count: string }) {
  const [before, after] = text.split("{count}");
  return (
    <>
      {before}
      {after !== undefined && <span className="font-medium tabular-nums text-ink">{count}</span>}
      {after}
    </>
  );
}
