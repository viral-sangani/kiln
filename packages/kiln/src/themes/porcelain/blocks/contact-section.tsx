/*!
 * Kiln · Porcelain · Contact section
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/contact-section/contact-section.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Kiln's Input, Textarea, Filter chips (one at a time, as the topic radio group), Button and Copy
 * button; no sample channels, offices, people or confirm-in-place actions as defaults; contact details under the intro
 * are a prop; office hours come from a shared pure helper with a locale and a pinnable clock; the channel list turns
 * horizontal (and says so) when narrow; token utilities and container queries instead of the CSS module; the shared
 * reduced-motion hook and motion tokens, with the faces swapping at once under reduced motion.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ElementType, type KeyboardEvent, type ReactNode, type SubmitEvent } from "react";
import { AnimatePresence, LayoutGroup, motion, useAnimate, useIsPresent, type Variants } from "motion/react";
import { Clock } from "lucide-react";
import { fillLabel, isRtl, logicalKey } from "../../../core/controls.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { looksLikeEmail, useNarrowerThan, useNow } from "../../../core/panelo-blocks.js";
import { hourLabel, officeState } from "../../../core/site-blocks.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { Button } from "../components/actions/button.js";
import { CopyButton, type CopyButtonLabels } from "../components/actions/copy-button.js";
import { FilterChips } from "../components/choice/filter-chips.js";
import { Input } from "../components/text-entry/input.js";
import { Textarea, type TextareaLabels } from "../components/text-entry/textarea.js";

export type ContactSectionVariant = "form" | "channels" | "offices";

export interface ContactSectionMessage {
  /** e.g. "Maya Ortiz". */
  name: string;
  /** e.g. "maya@northwind.example". */
  email: string;
  /** The chosen topic, e.g. "Support". Empty when there are no topics. */
  topic: string;
  /** What they wrote, at least 20 characters. */
  message: string;
}

export interface ContactSectionDetail {
  /** A 16 px glyph, e.g. `<Mail />`. */
  icon?: ReactNode;
  /** e.g. "hello@fieldnote.so" or "Replies within one business day". */
  label: string;
  /** Adds a copy button for this value, e.g. "hello@fieldnote.so". */
  copyValue?: string;
  /** Names the copy button, e.g. "Copy email address" (default "Copy" and the label). */
  copyLabel?: string;
}

export interface ContactSectionChannel {
  /** Stable id, also what `channel` matches, e.g. "chat". */
  value: string;
  /** e.g. "Chat with support". */
  label: string;
  /** One line under the label, e.g. "Replies in about 4 minutes". Hidden when narrow. */
  meta?: string;
  /** An 18 px glyph, e.g. `<MessageCircle />`. */
  icon?: ReactNode;
  /** What the panel shows for this channel: a heading, a few lines, a button or a copy row. */
  detail: ReactNode;
}

export interface ContactSectionOffice {
  /** e.g. "Lisbon". */
  city: string;
  /** IANA time zone for the live local time and open status, e.g. "Europe/Lisbon". */
  timeZone: string;
  /** Address lines, e.g. ["Rua das Flores 12", "1200-195 Lisboa"]. */
  address: string[];
  /** e.g. "lisbon@fieldnote.so". */
  email?: string;
  /** Opening hours in local 24 h time (default [9, 18]). Open Monday to Friday. */
  hours?: [number, number];
}

/** Every word Contact section writes itself, for translation. */
export interface ContactSectionLabels {
  // Form
  /** Names the form: "Contact form". */
  form: string;
  /** "Name". */
  name: string;
  /** "Email". */
  email: string;
  /** The topic picker's label: "Topic". */
  topic: string;
  /** "Message". */
  message: string;
  /** "Send message". */
  send: string;
  /** "Enter your name". */
  nameRequired: string;
  /** "Enter your email address". */
  emailRequired: string;
  /** "Enter an email like name@example.com". */
  emailInvalid: string;
  /** The message field is empty: "Tell us how we can help". */
  messageRequired: string;
  /** The message is short: "Add a little more detail, at least {count} characters". */
  messageTooShort: string;
  /** When `onSubmit` rejects: "We couldn't send your message. Check your connection and try again.". */
  sendFailed: string;
  // Confirmation
  /** Its heading, with the first name: "Thanks, {name}". */
  thanks: string;
  /** Its line when `successMessage` is not set; `{email}` is the address: "Your message is on its way. We’ll reply to {email}.". */
  onItsWay: string;
  /** "Send another message". */
  sendAnother: string;
  // Details and offices
  /** A detail's copy button name without `copyLabel`: "Copy {label}". */
  copyDetail: string;
  /** Read after an office's time: "local time". */
  localTime: string;
  /** Before the time is known: "Checking hours". */
  checkingHours: string;
  /** An open office; `time` is the closing hour in `locale` ("18 Uhr"), `hour` the 24 h number. English writes "Open until 6pm". */
  openUntil: (time: string, hour: number) => string;
  /** "Closed now". */
  closedNow: string;
  /** An office's copy button: "Copy address". */
  copyAddress: string;
  /** Its name: "Copy the {city} address". */
  copyOfficeAddress: string;
  /** The copy buttons' own words, such as "Press ⌘C" when the clipboard refuses. */
  copyButton: CopyButtonLabels;
  /** The message field's own words: "characters used". */
  textarea: Partial<TextareaLabels>;
}

const DEFAULT_LABELS: ContactSectionLabels = {
  form: "Contact form",
  name: "Name",
  email: "Email",
  topic: "Topic",
  message: "Message",
  send: "Send message",
  nameRequired: "Enter your name",
  emailRequired: "Enter your email address",
  emailInvalid: "Enter an email like name@example.com",
  messageRequired: "Tell us how we can help",
  messageTooShort: "Add a little more detail, at least {count} characters",
  sendFailed: "We couldn't send your message. Check your connection and try again.",
  thanks: "Thanks, {name}",
  onItsWay: "Your message is on its way. We’ll reply to {email}.",
  sendAnother: "Send another message",
  copyDetail: "Copy {label}",
  localTime: "local time",
  checkingHours: "Checking hours",
  openUntil: (_time, hour) => `Open until ${hourLabel(hour)}`,
  closedNow: "Closed now",
  copyAddress: "Copy address",
  copyOfficeAddress: "Copy the {city} address",
  copyButton: {},
  textarea: {},
};

export interface ContactSectionProps extends Omit<ComponentProps<"section">, "title" | "children" | "onSubmit"> {
  /** "form": a validated form that turns into a confirmation. "channels": ways to reach you with a detail panel. "offices": cards with live local time. */
  variant?: ContactSectionVariant;
  /** e.g. "Talk to our team". */
  title: ReactNode;
  /** One or two sentences under the title. */
  description?: ReactNode;
  /** Facts under the description, e.g. an email to copy and a reply time. */
  details?: ContactSectionDetail[];
  /** Topics offered in the form, e.g. ["Sales", "Support", "Press"]. Leave out to hide the picker. */
  topics?: string[];
  /** The topic chosen at first (default the first). */
  defaultTopic?: string;
  /** Called with a valid message. Reject to keep the form and show an error; resolve to show the confirmation. */
  onSubmit?: (message: ContactSectionMessage) => void | Promise<void>;
  /** Fine print beside the send button, e.g. "We reply within one business day.". */
  note?: ReactNode;
  /** The confirmation's line under "Thanks, {first name}". Defaults to where the reply will go. */
  successMessage?: (message: ContactSectionMessage) => ReactNode;
  /** The channels variant's list. */
  channels?: ContactSectionChannel[];
  /** The selected channel (controlled), e.g. "email". */
  channel?: string;
  /** The first selected channel when uncontrolled (default the first). */
  defaultChannel?: string;
  /** Called with the channel's value when another is chosen. */
  onChannelChange?: (value: string) => void;
  /** Names the channel list (default "Ways to reach us"). */
  channelsLabel?: string;
  /** The offices variant's cards. */
  offices?: ContactSectionOffice[];
  /** Pins the offices' clock (tests, screenshots). Without it the time ticks every 15 seconds. */
  now?: Date;
  /** BCP 47 locale for the offices' times (default "en-US"). */
  locale?: string;
  /** Level of the title (default 2). Office names and the confirmation are one level below. */
  headingLevel?: 2 | 3;
  /** The words it writes itself, e.g. `{ send: "Nachricht senden", closedNow: "Jetzt geschlossen" }`. See `ContactSectionLabels`. */
  labels?: Partial<ContactSectionLabels>;
}

const MAX_MESSAGE = 500;
const MIN_MESSAGE = 20;
const COLLAPSE_BELOW = 821;

/** Faces slide along one axis toward where you went and settle out of a soft blur. */
const faceVariants: Variants = {
  hidden: ({ direction, axis }: { direction: number; axis: "x" | "y" }) => ({ opacity: 0, x: axis === "x" ? direction * 18 : 0, y: axis === "y" ? direction * 18 : 0, filter: "blur(6px)" }),
  shown: {
    opacity: 1,
    x: 0,
    y: 0,
    filter: "blur(0px)",
    transition: { x: springs.glide, y: springs.glide, opacity: { duration: durations.base, ease: easings.out, delay: 0.04 }, filter: { duration: durations.base, ease: easings.out, delay: 0.04 } },
  },
  gone: ({ direction, axis }: { direction: number; axis: "x" | "y" }) => ({ opacity: 0, x: axis === "x" ? direction * -12 : 0, y: axis === "y" ? direction * -12 : 0, filter: "blur(6px)", transition: { duration: durations.fast } }),
};
const fadeVariants: Variants = { hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: durations.fast } }, gone: { opacity: 0, transition: { duration: 0 } } };

function Face({ children, custom, reduce }: { children: ReactNode; custom: { direction: number; axis: "x" | "y" }; reduce: boolean }) {
  const present = useIsPresent();
  return (
    <motion.div
      data-face=""
      data-leaving={present ? undefined : ""}
      inert={!present}
      custom={custom}
      variants={reduce ? fadeVariants : faceVariants}
      initial="hidden"
      animate="shown"
      exit="gone"
      className={`w-full p-6 @max-[520px]:p-5 ${present ? "" : "pointer-events-none absolute inset-x-0 top-0"}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * One card that springs from its old content's height to the new one's when `faceKey` changes, while the faces cross
 * along an axis. Between switches its height is automatic, so a field that grows inside it is never clipped.
 */
function MorphPanel({ faceKey, direction = 1, axis = "y", reduce, children, ...rest }: { faceKey: string; direction?: number; axis?: "x" | "y"; reduce: boolean; children: ReactNode } & Omit<ComponentProps<"div">, "children">) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const lastKey = useRef(faceKey);
  const lastHeight = useRef(0);
  useEffect(() => {
    const node = scope.current;
    if (!node) return;
    lastHeight.current = node.offsetHeight;
    const observer = new ResizeObserver(() => {
      lastHeight.current = node.offsetHeight;
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [scope]);
  useLayoutEffect(() => {
    if (lastKey.current === faceKey) return;
    lastKey.current = faceKey;
    const node = scope.current;
    const face = node?.querySelector<HTMLElement>(":scope > [data-face]:not([data-leaving])");
    if (!node || !face || reduce) return;
    const from = lastHeight.current || node.offsetHeight;
    const to = face.offsetHeight;
    if (Math.abs(from - to) < 1) return;
    node.style.setProperty("height", `${from}px`);
    const controls = animate(node, { height: [from, to] }, springs.glide);
    controls.then(() => node.style.removeProperty("height"));
    return () => {
      controls.stop();
      node.style.removeProperty("height");
    };
  }, [faceKey, animate, scope, reduce]);
  return (
    <div ref={scope} {...rest} className={`relative overflow-hidden rounded-panel bg-panel shadow-[inset_0_0_0_1px_var(--kiln-line)] dark:bg-float ${rest.className ?? ""}`}>
      <AnimatePresence initial={false} mode="popLayout" custom={{ direction, axis }}>
        <Face key={faceKey} custom={{ direction, axis }} reduce={reduce}>
          {children}
        </Face>
      </AnimatePresence>
    </div>
  );
}

type Errors = Partial<Record<"name" | "email" | "message", string>>;
function validate(values: { name: string; email: string; message: string }, t: ContactSectionLabels): Errors {
  const errors: Errors = {};
  if (!values.name.trim()) errors.name = t.nameRequired;
  if (!values.email.trim()) errors.email = t.emailRequired;
  else if (!looksLikeEmail(values.email)) errors.email = t.emailInvalid;
  const text = values.message.trim();
  if (text.length < MIN_MESSAGE) errors.message = text ? fillLabel(t.messageTooShort, { count: MIN_MESSAGE }) : t.messageRequired;
  return errors;
}

function ContactForm({
  topics,
  defaultTopic,
  onSubmit,
  note,
  successMessage,
  reduce,
  heading: Heading,
  t,
}: Pick<ContactSectionProps, "topics" | "defaultTopic" | "onSubmit" | "note" | "successMessage"> & { reduce: boolean; heading: ElementType; t: ContactSectionLabels }) {
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [topic, setTopic] = useState(defaultTopic ?? topics?.[0] ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [phase, setPhase] = useState<"editing" | "sending" | "sent">("editing");
  const [failure, setFailure] = useState<string | null>(null);
  const [sent, setSent] = useState<ContactSectionMessage | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (phase === "sent") successRef.current?.focus();
    if (phase === "editing" && restoreFocus.current) {
      restoreFocus.current = false;
      nameRef.current?.focus();
    }
  }, [phase]);

  const update = (field: keyof typeof values) => (text: string) => {
    const next = { ...values, [field]: text };
    setValues(next);
    if (submitted) setErrors(validate(next, t));
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (phase !== "editing") return;
    setSubmitted(true);
    setFailure(null);
    const found = validate(values, t);
    setErrors(found);
    if (found.name) return nameRef.current?.focus();
    if (found.email) return emailRef.current?.focus();
    if (found.message) return messageRef.current?.focus();
    setPhase("sending");
    const payload: ContactSectionMessage = { name: values.name.trim(), email: values.email.trim(), topic, message: values.message.trim() };
    try {
      await onSubmit?.(payload);
      setSent(payload);
      setPhase("sent");
    } catch {
      setPhase("editing");
      setFailure(t.sendFailed);
    }
  };

  const reset = () => {
    setValues({ name: "", email: "", message: "" });
    setErrors({});
    setSubmitted(false);
    setFailure(null);
    restoreFocus.current = true;
    setPhase("editing");
  };

  const busy = phase === "sending";
  return (
    <MorphPanel faceKey={phase === "sent" ? "sent" : "form"} direction={phase === "sent" ? 1 : -1} reduce={reduce}>
      {phase === "sent" && sent ? (
        <div className="grid justify-items-center gap-3 px-2 py-10 text-center">
          <span aria-hidden className="mb-2 grid size-[52px] place-items-center rounded-full bg-positive-wash text-positive">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[26px]">
              <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduce ? 0 : 0.42, ease: easings.out, delay: 0.16 }} />
            </svg>
          </span>
          <Heading ref={successRef} tabIndex={-1} className="m-0 text-heading font-semibold leading-8 tracking-[-0.02em] text-ink outline-none">
            {fillLabel(t.thanks, { name: sent.name.split(/\s+/)[0] ?? "" })}
          </Heading>
          <p className="m-0 mb-3 max-w-[360px] text-body leading-[22px] text-ink-muted">
            {successMessage ? successMessage(sent) : fillLabel(t.onItsWay, { email: sent.email })}
          </p>
          <Button variant="secondary" onClick={reset}>
            {t.sendAnother}
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate aria-label={t.form} className="grid gap-5">
          <div className="grid grid-cols-2 gap-4 @max-[520px]:grid-cols-1">
            <Input ref={nameRef} label={t.name} name="name" autoComplete="name" value={values.name} onValueChange={update("name")} error={errors.name} readOnly={busy} />
            <Input
              ref={emailRef}
              label={t.email}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={values.email}
              onValueChange={update("email")}
              error={errors.email}
              readOnly={busy}
            />
          </div>
          {topics && topics.length > 0 && (
            <div className="grid gap-2">
              <span aria-hidden className="text-body font-medium leading-5 text-ink">
                {t.topic}
              </span>
              <FilterChips
                aria-label={t.topic}
                multiple={false}
                all={false}
                clearLabel={false}
                options={topics.map((entry) => ({ value: entry, label: entry }))}
                value={topic ? [topic] : []}
                onValueChange={(next) => next[0] && setTopic(next[0])}
                disabled={busy}
              />
            </div>
          )}
          <Textarea ref={messageRef} label={t.message} labels={t.textarea} name="message" maxLength={MAX_MESSAGE} minRows={4} value={values.message} onValueChange={update("message")} error={errors.message} readOnly={busy} />
          <AnimatePresence initial={false}>
            {failure && (
              <motion.p
                key="failure"
                role="alert"
                initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0 }}
                transition={reduce ? { duration: 0 } : { height: springs.glide, opacity: { duration: durations.fast } }}
                className="m-0 overflow-hidden text-body leading-5 text-critical-ink"
              >
                {failure}
              </motion.p>
            )}
          </AnimatePresence>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            {note ? <p className="m-0 text-body leading-5 text-ink-muted">{note}</p> : <span />}
            <Button type="submit" loading={busy} className="@max-[520px]:w-full">
              {t.send}
            </Button>
          </div>
        </form>
      )}
    </MorphPanel>
  );
}

function Channels({ channels, value, onChange, label, reduce }: { channels: ContactSectionChannel[]; value: string; onChange: (value: string) => void; label: string; reduce: boolean }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const narrow = useNarrowerThan(root, COLLAPSE_BELOW);
  const [direction, setDirection] = useState(1);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = channels.find((channel) => channel.value === value) ?? channels[0];
  if (!active) return null;
  const choose = (next: string) => {
    if (next === active.value) return;
    setDirection(Math.sign(channels.findIndex((channel) => channel.value === next) - channels.indexOf(active)) || 1);
    onChange(next);
  };
  // ↑ ↓ (or ← → when the list runs across) move and select; Home and End jump to the ends.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const [back, forward] = narrow ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
    const key = logicalKey(event.key, isRtl(event.currentTarget));
    const delta = key === forward ? 1 : key === back ? -1 : 0;
    const edge = event.key === "Home" ? 0 : event.key === "End" ? channels.length - 1 : -1;
    if (!delta && edge < 0) return;
    event.preventDefault();
    const next = edge >= 0 ? edge : (channels.indexOf(active) + delta + channels.length) % channels.length;
    choose(channels[next]!.value);
    refs.current[next]?.focus();
  };
  return (
    <div ref={root} className="grid items-start gap-6 @min-[821px]:grid-cols-[minmax(220px,300px)_minmax(0,1fr)]">
      <LayoutGroup id={id}>
        <div
          role="tablist"
          aria-orientation={narrow ? "horizontal" : "vertical"}
          aria-label={label}
          onKeyDown={onKeyDown}
          className="-m-1 grid gap-0.5 p-1 @max-[820px]:flex @max-[820px]:overflow-x-auto @max-[820px]:[scrollbar-width:none] @max-[820px]:[&::-webkit-scrollbar]:hidden"
        >
          {channels.map((channel, index) => {
            const selected = channel.value === active.value;
            return (
              <button
                key={channel.value}
                ref={(node) => {
                  refs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${channel.value}`}
                aria-selected={selected}
                aria-controls={selected ? `${id}-panel` : undefined}
                tabIndex={selected ? 0 : -1}
                onClick={() => choose(channel.value)}
                className="group/channel relative isolate flex flex-none items-center gap-3 rounded-nested px-4 py-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                {selected && <motion.span layoutId={`${id}-channel`} aria-hidden transition={reduce ? { duration: 0 } : springs.glide} className="absolute inset-0 -z-10 rounded-[inherit] bg-inset" />}
                {channel.icon && (
                  <span className={`flex shrink-0 transition-colors duration-150 motion-reduce:transition-none [&_svg]:size-[18px] ${selected ? "text-signal" : "text-ink-muted group-hover/channel:text-ink"}`}>{channel.icon}</span>
                )}
                <span className="grid min-w-0 gap-px">
                  <span className="whitespace-nowrap text-body font-medium leading-5 text-ink">{channel.label}</span>
                  {channel.meta && <span className="truncate text-caption leading-4 text-ink-muted @max-[820px]:hidden">{channel.meta}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
      <MorphPanel faceKey={active.value} direction={direction} axis="y" reduce={reduce} id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active.value}`}>
        <div className="grid justify-items-start gap-3 text-body leading-[22px] text-ink-muted [&_h3]:m-0 [&_h3]:text-title-sm [&_h3]:font-medium [&_h3]:leading-6 [&_h3]:text-ink [&_h4]:m-0 [&_h4]:text-title-sm [&_h4]:font-medium [&_h4]:leading-6 [&_h4]:text-ink [&_p]:m-0 [&_p]:max-w-[480px]">
          {active.detail}
        </div>
      </MorphPanel>
    </div>
  );
}

function Offices({ offices, now: fixed, locale, heading: Heading, t }: { offices: ContactSectionOffice[]; now?: Date; locale: string; heading: ElementType; t: ContactSectionLabels }) {
  const now = useNow(fixed, 15_000);
  // A whole hour in the locale, from a fixed day in UTC so neither the clock nor the machine's zone is read.
  const hourIn = (hour: number) => new Intl.DateTimeFormat(locale, { hour: "numeric", timeZone: "UTC" }).format(Date.UTC(2000, 0, 3, hour % 24));
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4 p-0">
      {offices.map((office) => {
        const hours = office.hours ?? [9, 18];
        const state = now ? officeState(office.timeZone, now, hours, locale) : null;
        return (
          <li key={office.city} className="grid content-start gap-3 rounded-panel bg-panel p-6 shadow-[inset_0_0_0_1px_var(--kiln-line)] dark:bg-float">
            <div className="flex items-baseline justify-between gap-3">
              <Heading className="m-0 text-title-sm font-medium leading-6 text-ink">{office.city}</Heading>
              <span className="inline-flex flex-none items-baseline gap-1.5 text-body leading-5 text-ink-muted">
                <Clock aria-hidden size={14} strokeWidth={1.75} className="self-center" />
                <span className="tabular-nums">{state ? state.time : "--:--"}</span>
                <span className="sr-only"> {t.localTime}</span>
              </span>
            </div>
            <span className="inline-flex items-center gap-2 text-body leading-5 text-ink-muted">
              <span
                aria-hidden
                className={`size-[7px] rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                  state?.open ? "bg-positive shadow-[0_0_0_3px_color-mix(in_srgb,var(--kiln-positive)_18%,transparent)]" : "bg-line"
                }`}
              />
              {!state ? t.checkingHours : state.open ? t.openUntil(hourIn(hours[1]), hours[1]) : t.closedNow}
            </span>
            <address className="mt-1 grid text-body not-italic leading-[22px] text-ink-muted">
              {office.address.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </address>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-3">
              {office.email ? (
                <a href={`mailto:${office.email}`} className="rounded-mini text-body leading-5 text-ink underline-offset-[3px] hover:underline outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel">
                  {office.email}
                </a>
              ) : (
                <span />
              )}
              {/* The negative margin lines the ghost button's icon and edge up with the text, on the right or wrapped under it. */}
              <CopyButton
                value={office.address.join(", ")}
                label={t.copyAddress}
                aria-label={fillLabel(t.copyOfficeAddress, { city: office.city })}
                labels={t.copyButton}
                size="sm"
                className="-mx-2.5"
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * A contact section in three layouts: a validated form whose card springs into a confirmation, ways to reach you
 * whose detail panel morphs to each one, and office cards with the live local time and whether they are open.
 */
export function ContactSection({
  variant = "form",
  title,
  description,
  details,
  topics,
  defaultTopic,
  onSubmit,
  note,
  successMessage,
  channels = [],
  channel,
  defaultChannel,
  onChannelChange,
  channelsLabel = "Ways to reach us",
  offices = [],
  now,
  locale = "en-US",
  headingLevel = 2,
  labels,
  className = "",
  ...rest
}: ContactSectionProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as ElementType;
  const SubHeading = `h${headingLevel + 1}` as ElementType;
  const [activeChannel, setChannel] = useControllableState(channel, defaultChannel ?? channels[0]?.value ?? "", onChannelChange);
  const form = variant === "form";

  return (
    <section {...rest} aria-labelledby={`${id}-title`} className={`@container bg-page kiln-glass-canvas text-ink ${className}`}>
      <div className={`mx-auto grid max-w-[1120px] gap-10 px-8 py-20 @max-[520px]:px-4 @max-[520px]:py-12 ${form ? "items-start @min-[821px]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] @min-[821px]:gap-12" : ""}`}>
        <div className="grid max-w-[520px] content-start gap-3">
          <Heading id={`${id}-title`} className="m-0 text-balance text-[clamp(1.75rem,1rem+3cqi,2.25rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-ink">
            {title}
          </Heading>
          {description && <p className="m-0 text-pretty text-lead leading-6 text-ink-muted">{description}</p>}
          {details && details.length > 0 && (
            <ul className="m-0 mt-4 grid list-none gap-2 p-0">
              {details.map((detail) => (
                <li key={detail.label} className="flex min-h-8 items-center gap-2 text-body leading-5 text-ink-muted [&>svg]:size-4 [&>svg]:shrink-0">
                  {detail.icon}
                  <span className="min-w-0 truncate">{detail.label}</span>
                  {detail.copyValue && <CopyButton value={detail.copyValue} aria-label={detail.copyLabel ?? fillLabel(t.copyDetail, { label: detail.label })} labels={t.copyButton} />}
                </li>
              ))}
            </ul>
          )}
        </div>
        {form && <ContactForm topics={topics} defaultTopic={defaultTopic} onSubmit={onSubmit} note={note} successMessage={successMessage} reduce={reduce} heading={SubHeading} t={t} />}
        {variant === "channels" && <Channels channels={channels} value={activeChannel} onChange={setChannel} label={channelsLabel} reduce={reduce} />}
        {variant === "offices" && <Offices offices={offices} now={now} locale={locale} heading={SubHeading} t={t} />}
      </div>
    </section>
  );
}
