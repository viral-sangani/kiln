/*!
 * Kiln · Porcelain · Changelog feed
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/changelog-feed/changelog-feed.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of CSS modules; months come from each entry's date; Kiln's Filter
 * chips and Code block, and Changelog entry's kinds and tag labels, so the two read alike; the kind tags are neutral
 * instead of coloured; Subscribe only shows with `onSubscribe`, waits for it and shows its error; Escape in the field is
 * used up, so a dialog around the feed stays open; open entries and the filter work controlled or uncontrolled; the
 * heading level is the caller's; the shared reduced-motion hook, exits included.
 */
"use client";

import { useSkin } from "../../../core/skin.js";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type SyntheticEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useAnimate, type Transition } from "motion/react";
import { ArrowRight, Bell, ChevronDown, Loader2 } from "lucide-react";
import { FilterChips } from "../components/choice/filter-chips.js";
import { CodeBlock, type CodeLanguage } from "../components/data-display/code-block.js";
import type { ChangeKind } from "../components/marketing/changelog-entry.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { contentCountBy, contentEmailLooksValid, contentGroupByMonth } from "../../../core/content-blocks.js";
import { fillLabel } from "../../../core/controls.js";
import type { HeadingLevel } from "./parts.js";

/** A picture or a snippet under an open entry's details. */
export type ChangelogFeedMedia =
  | {
      type: "image";
      /** e.g. "/changelog/saved-views.png". */
      src: string;
      /** What the picture shows, e.g. "The sidebar with three saved views pinned under Inbox". */
      alt: string;
      /** A line under it, e.g. "Pinned views stay in the order you drag them to". */
      caption?: string;
    }
  | {
      type: "code";
      /** The header label, e.g. "export-invoices.sh". */
      title: string;
      code: string;
      /** For the light syntax colour (default "text"). */
      language?: CodeLanguage;
    };

/** One change in the feed. */
export interface ChangelogFeedEntry {
  /** Stable id, e.g. "saved-views". */
  id: string;
  /** ISO date it shipped, e.g. "2026-11-04". The feed groups entries by its month. */
  date: string;
  /** The release it shipped in, without the v, e.g. "3.8.0". */
  version: string;
  /** New, Improved or Fixed: the same kinds as Changelog entry. */
  kind: ChangeKind;
  /** e.g. "Saved views". */
  title: string;
  /** One line under the title, e.g. "Pin a filtered list to the sidebar and come back to it in one click." */
  summary: string;
  /** Bullet points shown when the entry opens. */
  details?: string[];
  /** A picture or a code snippet shown when the entry opens. */
  media?: ChangelogFeedMedia;
}

/** Every word the feed writes itself, for translation. The kinds' tags are `kindLabels`. */
export interface ChangelogFeedLabels {
  // Subscribe
  /** The pill that opens the email field: "Subscribe". */
  subscribe: string;
  /** Names the email field: "Email address for release notes". */
  email: string;
  /** The email field's placeholder: "you@company.com". */
  emailPlaceholder: string;
  /** Names the send button: "Subscribe to release notes". */
  send: string;
  /** When the address doesn't look like one: "Enter a valid email address". */
  invalidEmail: string;
  /** When `onSubscribe` rejects without a message: "That didn't go through. Try again.". */
  failed: string;
  /** The pill once it worked: "Subscribed". */
  subscribed: string;
  /** Announced once it worked: "Subscribed. Updates will go to {email}.". */
  subscribedTo: string;
  /** Takes it back: "Undo". */
  undo: string;
  /** Names the Undo button: "Undo subscription for {email}". */
  undoFor: string;
  // Filter and counts
  /** Names the kind filter: "Filter by kind". */
  filterByKind: string;
  /** Clears the filter: "Show all". */
  showAll: string;
  /** After the rolling count when nothing is filtered: "updates". */
  updates: string;
  /** After the rolling count when filtered: "of {total} updates". */
  ofUpdates: string;
  /** Announced when nothing is filtered: "Showing all {total} updates". */
  showingAll: string;
  /** Announced when filtered: "Showing {shown} of {total} updates". */
  showing: string;
  // Months
  /** The bar when no month is left: "No updates". */
  noUpdates: string;
  /** After the month's count in the bar: "update" or "updates". */
  monthCount: (count: number) => string;
  /** Names the month buttons: "Jump to month". */
  jumpToMonth: string;
  /** Names one month button: "Jump to {month}". */
  jumpTo: string;
  /** Entries without a date: "Undated". */
  undated: string;
  // List
  /** Names the scrolling list: "Release notes". */
  releaseNotes: string;
  /** When the filter hides every entry: "No updates of this kind yet.". */
  noUpdatesOfKind: string;
  /** An entry's release: "v{version}". */
  version: string;
}

const DEFAULT_LABELS: ChangelogFeedLabels = {
  subscribe: "Subscribe",
  email: "Email address for release notes",
  emailPlaceholder: "you@company.com",
  send: "Subscribe to release notes",
  invalidEmail: "Enter a valid email address",
  failed: "That didn't go through. Try again.",
  subscribed: "Subscribed",
  subscribedTo: "Subscribed. Updates will go to {email}.",
  undo: "Undo",
  undoFor: "Undo subscription for {email}",
  filterByKind: "Filter by kind",
  showAll: "Show all",
  updates: "updates",
  ofUpdates: "of {total} updates",
  showingAll: "Showing all {total} updates",
  showing: "Showing {shown} of {total} updates",
  noUpdates: "No updates",
  monthCount: (count) => (count === 1 ? "update" : "updates"),
  jumpToMonth: "Jump to month",
  jumpTo: "Jump to {month}",
  undated: "Undated",
  releaseNotes: "Release notes",
  noUpdatesOfKind: "No updates of this kind yet.",
  version: "v{version}",
};

export interface ChangelogFeedProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue" | "onChange"> {
  /** The changes, newest first. */
  entries: ChangelogFeedEntry[];
  /** The heading (default "Changelog"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "Version 3.8 shipped on November 4, 2026". */
  description?: ReactNode;
  /** One action at the top right, beside Subscribe, e.g. an RSS link button. */
  action?: ReactNode;
  /** Level of the heading (default 2); month headings are one level below. */
  headingLevel?: HeadingLevel;
  /** Shows a Subscribe button that opens an email field. Called with the address; return a promise to show a spinner
   *  until it settles, and reject to show the error. */
  onSubscribe?: (email: string) => Promise<unknown> | void;
  /** The kinds shown, when you control the filter; an empty list shows every kind. */
  filter?: ChangeKind[];
  /** The kinds shown at first when uncontrolled (default every kind). */
  defaultFilter?: ChangeKind[];
  /** Called when a kind is turned on or off. */
  onFilterChange?: (filter: ChangeKind[]) => void;
  /** The open entries, by id, when you control them. */
  value?: string[];
  /** The entries open at first when uncontrolled (default the newest). */
  defaultValue?: string[];
  /** Called with the open ids when an entry opens or closes. */
  onValueChange?: (value: string[]) => void;
  /** Height of the scrolling list, in px (default 560). */
  height?: number;
  /** A closing line under the last entry, e.g. "That's everything since 3.0 in June." */
  endNote?: ReactNode;
  /** Tag text per kind (default New, Improved, Fixed). */
  kindLabels?: Partial<Record<ChangeKind, string>>;
  /** BCP 47 locale for months and dates (default "en-US"). */
  locale?: string;
  /** Replaces the words the feed writes itself, e.g. `{ subscribe: "Abonnieren" }`. */
  labels?: Partial<ChangelogFeedLabels>;
  className?: string;
}

const KINDS: ChangeKind[] = ["new", "improved", "fixed"];
const LABELS: Record<ChangeKind, string> = { new: "New", improved: "Improved", fixed: "Fixed" };
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const outline = "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_14%,transparent)]";
const instant: Transition = { duration: 0 };

/** A number that rolls up when it grows and down when it shrinks. */
function Roll({ value, reduce }: { value: number; reduce: boolean }) {
  const [state, setState] = useState({ value, direction: 1 });
  if (state.value !== value) setState({ value, direction: value > state.value ? 1 : -1 });
  return (
    <span className="relative inline-flex overflow-hidden tabular-nums">
      <AnimatePresence mode="popLayout" initial={false} custom={state.direction}>
        <motion.span
          key={value}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: `${state.direction * 55}%` }}
          animate={{ opacity: 1, y: "0%" }}
          exit={reduce ? { opacity: 0, transition: instant } : { opacity: 0, y: `${state.direction * -55}%` }}
          transition={reduce ? instant : springs.snap}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

type SubscribeState = "idle" | "editing" | "sending" | "done";

/** One pill that becomes a field, then a confirmation. The shell eases its width; the content swaps inside it. */
function Subscribe({ onSubscribe, reduce, t }: { onSubscribe: (email: string) => Promise<unknown> | void; reduce: boolean; t: ChangelogFeedLabels }) {
  const inputId = useId();
  const noteId = useId();
  const [state, setState] = useState<SubscribeState>("idle");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [width, setWidth] = useState<number | null>(null);
  const inner = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const idle = useRef<HTMLButtonElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const focusNext = useRef(false);
  const [shake, animateShake] = useAnimate<HTMLDivElement>();

  useEffect(() => {
    const el = inner.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    (state === "editing" ? input.current : state === "done" ? undo.current : state === "idle" ? idle.current : null)?.focus({ preventScroll: true });
  }, [state]);

  const go = (next: SubscribeState, focus = true) => {
    focusNext.current = focus;
    setState(next);
  };
  const fail = (text: string) => {
    setError(text);
    if (!reduce && shake.current) animateShake(shake.current, { x: [0, -6, 5, -3, 2, 0] }, { duration: durations.slow, ease: easings.out });
    input.current?.focus();
  };
  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === "sending") return;
    if (!contentEmailLooksValid(email)) return fail(t.invalidEmail);
    setError("");
    setState("sending");
    try {
      await onSubscribe(email.trim());
      go("done");
    } catch (err) {
      setState("editing");
      fail(err instanceof Error && err.message ? err.message : t.failed);
    }
  };
  // Escape backs out of the field and is used up, so a dialog around the feed doesn't close as well.
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== "Escape" || state === "sending") return;
    event.preventDefault();
    event.stopPropagation();
    setError("");
    go("idle");
  };
  const onBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (state === "editing" && !event.currentTarget.contains(event.relatedTarget) && !email.trim()) {
      setError("");
      go("idle", false);
    }
  };

  const swap: Transition = reduce ? { duration: durations.instant } : { opacity: { duration: durations.fast, delay: 0.05 }, filter: { duration: durations.fast, delay: 0.05 }, scale: { ...springs.glide, delay: 0.03 } };
  const enter = { initial: { opacity: 0, scale: 0.96, filter: "blur(2px)" }, animate: { opacity: 1, scale: 1, filter: "blur(0px)" }, exit: { opacity: 0, scale: 0.96, filter: "blur(2px)", transition: { duration: reduce ? 0 : durations.instant } }, transition: swap };
  const note = error || (state === "done" ? fillLabel(t.subscribedTo, { email: email.trim() }) : "");
  const editing = state === "editing" || state === "sending";
  const skin = useSkin(editing ? "field" : "button", editing ? "control" : state === "idle" ? "primary" : "secondary");

  return (
    <div className="relative shrink-0">
      <div ref={shake}>
        <motion.div
          initial={false}
          {...skin?.host}
          animate={{ width: width ?? "auto" }}
          transition={reduce ? instant : springs.glide}
          className={`h-10 overflow-hidden rounded-full transition-[background-color,box-shadow] ${
            state === "idle"
              ? "bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary"
              : state === "done"
                ? `bg-inset text-ink ${outline}`
                : error
                  ? "bg-panel text-ink shadow-[inset_0_0_0_1px_var(--kiln-critical)]"
                  : "bg-panel text-ink shadow-control focus-within:shadow-[inset_0_0_0_1px_var(--kiln-signal)]"
          }`}
        >
          {skin?.layer}
          <div ref={inner} className="relative flex h-full w-max">
            <AnimatePresence mode="popLayout" initial={false}>
              {state === "idle" && (
                <motion.button key="idle" ref={idle} type="button" onClick={() => go("editing")} {...enter} className={`inline-flex h-full items-center gap-2 whitespace-nowrap rounded-full ps-3.5 pe-4 text-body font-medium ${focusRing}`}>
                  <Bell aria-hidden size={16} strokeWidth={1.75} />
                  {t.subscribe}
                </motion.button>
              )}
              {editing && (
                <motion.form key="form" noValidate onSubmit={submit} onKeyDown={onKeyDown} onBlur={onBlur} {...enter} className="flex h-full items-center gap-1.5 py-1 ps-4 pe-1">
                  <label htmlFor={inputId} className="sr-only">
                    {t.email}
                  </label>
                  <input
                    ref={input}
                    id={inputId}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    spellCheck={false}
                    placeholder={t.emailPlaceholder}
                    value={email}
                    readOnly={state === "sending"}
                    aria-invalid={Boolean(error) || undefined}
                    aria-describedby={error ? noteId : undefined}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (error) setError("");
                    }}
                    className="h-full w-[11.5rem] min-w-0 bg-transparent text-body text-ink outline-none placeholder:text-ink-faint @max-[28rem]:w-[10rem]"
                  />
                  <button
                    type="submit"
                    aria-label={t.send}
                    aria-disabled={state === "sending" || undefined}
                    className={`grid size-8 shrink-0 place-items-center rounded-full bg-[image:var(--kiln-button-primary-fill)] text-on-contrast shadow-button-primary transition-transform active:scale-[0.94] motion-reduce:active:scale-100 ${focusRing}`}
                  >
                    {state === "sending" ? <Loader2 aria-hidden size={16} strokeWidth={1.75} className={reduce ? "" : "animate-spin"} /> : <ArrowRight aria-hidden size={16} strokeWidth={1.75} />}
                  </button>
                </motion.form>
              )}
              {state === "done" && (
                <motion.div key="done" {...enter} className="inline-flex h-full items-center gap-2 whitespace-nowrap py-1 ps-3.5 pe-1 text-body font-medium">
                  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 text-positive">
                    <motion.path d="M4 12.5l5 5L20 6.5" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={reduce ? instant : { duration: 0.42, ease: easings.out, delay: 0.12 }} />
                  </svg>
                  <span>{t.subscribed}</span>
                  <button
                    ref={undo}
                    type="button"
                    onClick={() => {
                      setEmail("");
                      go("idle");
                    }}
                    aria-label={fillLabel(t.undoFor, { email: email.trim() })}
                    className={`ms-1 h-8 rounded-full px-3 text-label font-medium text-ink-muted transition-colors hover:bg-panel hover:text-ink ${focusRing}`}
                  >
                    {t.undo}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
      <p id={noteId} role="status" aria-live="polite" className={`absolute end-2 top-[calc(100%+6px)] whitespace-nowrap text-caption leading-4 @max-[40rem]:start-2 @max-[40rem]:end-auto ${error ? "text-critical-ink" : "text-ink-muted"}`}>
        {note}
      </p>
    </div>
  );
}

function Media({ media }: { media: ChangelogFeedMedia }) {
  if (media.type === "image") {
    return (
      <figure className="mt-4 max-w-[35rem]">
        <div className={`relative aspect-[16/10] overflow-hidden rounded-nested bg-inset after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--kiln-ink)_14%,transparent)] after:content-['']`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={media.src} alt={media.alt} loading="lazy" className="block size-full object-cover" />
        </div>
        {media.caption && <figcaption className="mt-2 text-caption leading-4 text-ink-muted">{media.caption}</figcaption>}
      </figure>
    );
  }
  return <CodeBlock code={media.code} title={media.title} language={media.language ?? "text"} lineNumbers={false} className="mt-4 max-w-[35rem]" />;
}

interface RowProps {
  entry: ChangelogFeedEntry;
  open: boolean;
  onToggle: () => void;
  label: string;
  date: string;
  version: string;
  reduce: boolean;
}

function Row({ entry, open, onToggle, label, date, version, reduce }: RowProps) {
  const panelId = useId();
  return (
    <motion.li
      layout={reduce ? false : "position"}
      initial={reduce ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      exit={reduce ? { opacity: 0, transition: instant } : { opacity: 0, scale: 0.98, filter: "blur(2px)", transition: { duration: durations.fast, ease: easings.out } }}
      transition={reduce ? instant : { opacity: { duration: durations.base }, filter: { duration: durations.base }, layout: springs.glide }}
      className="relative border-b border-line bg-panel last:border-b-0"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={onToggle}
        className={`group grid w-full grid-cols-[minmax(0,1fr)_20px] items-start gap-x-3 gap-y-2.5 px-5 py-[18px] text-start transition-colors hover:bg-inset/60 @[40rem]:grid-cols-[104px_minmax(0,1fr)_20px] @[40rem]:gap-x-6 @[40rem]:px-7 @[40rem]:py-[22px] ${focusRing} focus-visible:ring-inset focus-visible:ring-offset-0`}
      >
        <span className="flex items-center gap-2.5 @[40rem]:grid @[40rem]:justify-items-start @[40rem]:gap-2 @[40rem]:pt-px">
          <time dateTime={entry.date} className="text-label leading-5 tabular-nums text-ink-muted">
            {date}
          </time>
          <span className={`whitespace-nowrap rounded-chip px-1.5 font-mono text-caption leading-[18px] tabular-nums text-ink-muted ${outline}`}>{fillLabel(version, { version: entry.version })}</span>
        </span>
        <motion.span
          aria-hidden
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduce ? instant : springs.snap}
          className={`col-start-2 row-start-1 mt-px grid size-5 place-items-center transition-colors @[40rem]:col-start-3 ${open ? "text-ink" : "text-ink-muted group-hover:text-ink"}`}
        >
          <ChevronDown size={16} strokeWidth={1.75} />
        </motion.span>
        <span className="col-span-2 grid min-w-0 gap-1.5 @[40rem]:col-span-1 @[40rem]:col-start-2 @[40rem]:row-start-1">
          <span className={`inline-flex h-5 w-fit items-center rounded-full px-2 text-caption font-medium leading-4 text-ink-muted ${outline}`}>{label}</span>
          <span className="text-body-lg font-medium leading-6 text-ink">{entry.title}</span>
          <span className="max-w-[62ch] text-body leading-5 text-ink-muted">{entry.summary}</span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (entry.details?.length || entry.media) && (
          <motion.div
            key="panel"
            id={panelId}
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0, transition: reduce ? instant : { type: "spring", visualDuration: 0.28, bounce: 0 } }}
            transition={reduce ? instant : springs.glide}
            className="overflow-hidden"
          >
            <motion.div
              initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.instant } }}
              transition={reduce ? instant : { y: { ...springs.glide, delay: 0.06 }, opacity: { duration: durations.base, delay: 0.06 }, filter: { duration: durations.base, delay: 0.06 } }}
              className="px-5 pb-6 @[40rem]:pb-7 @[40rem]:ps-[156px] @[40rem]:pe-[72px]"
            >
              {entry.details && entry.details.length > 0 && (
                <ul className="grid max-w-[62ch] gap-1.5">
                  {entry.details.map((detail) => (
                    <li key={detail} className="relative ps-4 text-body leading-5 text-ink-muted before:absolute before:start-px before:top-[0.65em] before:h-px before:w-1.5 before:bg-ink-faint before:content-['']">
                      {detail}
                    </li>
                  ))}
                </ul>
              )}
              {entry.media && <Media media={entry.media} />}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

/**
 * A product changelog as a card: a heading with an optional Subscribe pill that opens into an email field, filters for
 * New, Improved and Fixed with counts, and a month bar whose label follows the list as it scrolls, with buttons that
 * jump to a month. Each entry shows its date, version, kind, title and one line; it opens to bullet points and an
 * optional picture or snippet. For a single release laid out as an article, use Changelog entry.
 */
export function ChangelogFeed({
  entries,
  title = "Changelog",
  description,
  action,
  headingLevel = 2,
  onSubscribe,
  filter: filterProp,
  defaultFilter = [],
  onFilterChange,
  value,
  defaultValue,
  onValueChange,
  height = 560,
  endNote,
  kindLabels,
  locale = "en-US",
  labels: labelsProp,
  className = "",
  ...rest
}: ChangelogFeedProps) {
  const monthLens = useSkin("lens", "selection");
  const uid = useId();
  const t = { ...DEFAULT_LABELS, ...labelsProp };
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as "h2";
  const MonthHeading = `h${Math.min(6, headingLevel + 1)}` as "h3";
  const labels = { ...LABELS, ...kindLabels };
  const [filter, setFilter] = useControllableState(filterProp, defaultFilter, onFilterChange);
  const [open, setOpen] = useControllableState(value, () => defaultValue ?? (entries[0] ? [entries[0].id] : []), onValueChange);
  const counts = useMemo(() => contentCountBy(entries, KINDS), [entries]);
  const visible = useMemo(() => entries.filter((e) => filter.length === 0 || filter.includes(e.kind)), [entries, filter]);
  const groups = useMemo(() => contentGroupByMonth(visible), [visible]);
  const allMonths = useMemo(() => contentGroupByMonth(entries).map((g) => g.key), [entries]);
  const monthFormat = useMemo(() => {
    const long = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
    const short = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
    const month = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
    const toDate = (key: string) => new Date(`${key}-01T00:00:00Z`);
    return {
      label: (key: string) => (key ? long.format(toDate(key)) : t.undated),
      short: (key: string) => (key ? short.format(toDate(key)) : "—"),
      month: (key: string) => (key ? month.format(toDate(key)) : t.undated),
      year: (key: string) => key.slice(0, 4),
    };
  }, [locale, t.undated]);
  const dayFormat = useMemo(() => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }), [locale]);
  const formatDay = (iso: string) => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? dayFormat.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`)) : iso);

  const [active, setActive] = useState({ key: allMonths[0] ?? "", direction: 1 });
  const scroller = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const groupRefs = useRef(new Map<string, HTMLElement>());
  const frame = useRef(0);
  const current = groups.find((g) => g.key === active.key) ?? groups[0];

  // The month bar follows the list: the current month is the last one whose heading has scrolled past the top.
  const sync = useCallback(() => {
    const box = scroller.current;
    if (!box || groups.length === 0) return;
    const line = box.getBoundingClientRect().top + 28;
    let key = groups[0]!.key;
    for (const group of groups) {
      const el = groupRefs.current.get(group.key);
      if (el && el.getBoundingClientRect().top <= line) key = group.key;
    }
    if (box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 2) key = groups[groups.length - 1]!.key;
    setActive((prev) => (prev.key === key ? prev : { key, direction: allMonths.indexOf(key) > allMonths.indexOf(prev.key) ? 1 : -1 }));
  }, [groups, allMonths]);
  const onScroll = useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      sync();
    });
  }, [sync]);
  useEffect(() => {
    const el = list.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => onScroll());
    observer.observe(el);
    return () => observer.disconnect();
  }, [onScroll]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const toggle = (id: string) => setOpen(open.includes(id) ? open.filter((x) => x !== id) : [...open, id]);
  const jumpTo = (key: string) => {
    const box = scroller.current;
    const el = groupRefs.current.get(key);
    if (!box || !el) return;
    const top = box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTo({ top: Math.max(0, top - 1), behavior: reduce ? "auto" : "smooth" });
    setActive((prev) => (prev.key === key ? prev : { key, direction: allMonths.indexOf(key) > allMonths.indexOf(prev.key) ? 1 : -1 }));
  };

  const total = entries.length;
  const layout: Transition = reduce ? instant : springs.glide;

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={`@container w-full min-w-0 overflow-hidden rounded-panel bg-panel kiln-glass-panel text-ink shadow-resting dark:shadow-hairline ${className}`}
      {...rest}
    >
      <header className="flex flex-col gap-x-6 gap-y-5 px-5 pb-6 pt-6 @[40rem]:flex-row @[40rem]:items-start @[40rem]:justify-between @[40rem]:px-7 @[40rem]:pb-5 @[40rem]:pt-8">
        <div className="min-w-0">
          <Heading id={`${uid}-title`} className="text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink">
            {title}
          </Heading>
          {description && <p className="mt-2 text-body leading-5 text-ink-muted">{description}</p>}
        </div>
        {(action || onSubscribe) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 pb-5 @[40rem]:pb-0 @[40rem]:pt-0.5">
            {action}
            {onSubscribe && <Subscribe onSubscribe={onSubscribe} reduce={reduce} t={t} />}
          </div>
        )}
      </header>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 pb-5 pt-1 @[40rem]:px-7">
        <FilterChips
          aria-label={t.filterByKind}
          options={KINDS.map((kind) => ({ value: kind, label: labels[kind], count: counts[kind] }))}
          value={filter}
          onValueChange={(next) => setFilter(next as ChangeKind[])}
          multiple
          all={false}
          clearLabel={t.showAll}
          locale={locale}
        />
        <p aria-hidden className="inline-flex items-baseline gap-1 whitespace-nowrap text-body leading-5 tabular-nums text-ink-muted @max-[30rem]:hidden">
          <motion.span layout="position" transition={layout} className="inline-flex text-ink">
            <Roll value={visible.length} reduce={reduce} />
          </motion.span>
          {filter.length === 0 ? t.updates : fillLabel(t.ofUpdates, { total })}
        </p>
        <p role="status" aria-live="polite" className="sr-only">
          {filter.length === 0 ? fillLabel(t.showingAll, { total }) : fillLabel(t.showing, { shown: visible.length, total })}
        </p>
      </div>

      <div className="flex min-h-[60px] items-center justify-between gap-4 border-y border-line px-5 py-2.5 @[40rem]:px-7">
        <div aria-hidden className="flex min-w-0 items-baseline gap-3">
          <span className="relative inline-flex overflow-hidden whitespace-nowrap text-lead font-medium leading-6 text-ink @[30rem]:text-title-sm">
            <AnimatePresence mode="popLayout" initial={false} custom={active.direction}>
              <motion.span
                key={current?.key ?? "none"}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: active.direction * 14, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0, transition: instant } : { opacity: 0, y: active.direction * -14, filter: "blur(3px)", transition: { duration: durations.fast, ease: easings.out } }}
                transition={reduce ? instant : springs.glide}
                className="inline-block"
              >
                {current ? (
                  <>
                    {monthFormat.month(current.key)}
                    <span className="@max-[30rem]:hidden"> {monthFormat.year(current.key)}</span>
                  </>
                ) : (
                  t.noUpdates
                )}
              </motion.span>
            </AnimatePresence>
          </span>
          <motion.span layout="position" transition={layout} className="inline-flex items-baseline gap-1 whitespace-nowrap text-label tabular-nums text-ink-muted @max-[30rem]:hidden">
            <Roll value={current?.items.length ?? 0} reduce={reduce} />
            {t.monthCount(current?.items.length ?? 0)}
          </motion.span>
        </div>
        {groups.length > 1 && (
          <nav aria-label={t.jumpToMonth} className="flex shrink-0 gap-0.5 rounded-full bg-inset p-[3px]">
            {groups.map((group) => {
              const selected = group.key === current?.key;
              return (
                <button
                  key={group.key}
                  type="button"
                  aria-label={fillLabel(t.jumpTo, { month: monthFormat.label(group.key) })}
                  aria-current={selected ? "true" : undefined}
                  onClick={() => jumpTo(group.key)}
                  className={`relative h-7 min-w-7 rounded-full px-2.5 text-caption font-medium transition-colors @[30rem]:min-w-[42px] ${selected ? "text-ink" : "text-ink-muted hover:text-ink"} ${focusRing}`}
                >
                  {selected && (
                    <motion.span {...monthLens?.host} layoutId={`${uid}-month`} transition={reduce ? instant : springs.glide} className="absolute inset-0 rounded-full bg-panel shadow-button">
                      {monthLens?.layer}
                    </motion.span>
                  )}
                  <span className="relative">{monthFormat.short(group.key)}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <motion.div
        layoutScroll
        ref={scroller}
        onScroll={onScroll}
        tabIndex={0}
        role="region"
        aria-label={t.releaseNotes}
        style={{ height }}
        className={`relative overflow-y-auto overscroll-contain [scrollbar-width:thin] [mask-image:linear-gradient(to_bottom,var(--kiln-ink)_calc(100%-36px),transparent)] ${focusRing} focus-visible:ring-inset focus-visible:ring-offset-0`}
      >
        <div ref={list} className="relative">
          <AnimatePresence mode="popLayout" initial={false}>
            {groups.map((group, index) => (
              <motion.section
                key={group.key}
                layout={reduce ? false : "position"}
                aria-labelledby={`${uid}-m-${group.key}`}
                ref={(el: HTMLElement | null) => {
                  if (el) groupRefs.current.set(group.key, el);
                  else groupRefs.current.delete(group.key);
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.fast } }}
                transition={{ layout, opacity: { duration: reduce ? durations.instant : durations.base } }}
                className="relative"
              >
                {/* The first month's name is already in the bar above, so it is only read, not shown. */}
                <MonthHeading
                  id={`${uid}-m-${group.key}`}
                  className={index === 0 ? "sr-only" : "border-b border-line px-5 pb-2.5 pt-7 text-label font-medium leading-5 text-ink-muted @[40rem]:px-7"}
                >
                  {monthFormat.label(group.key)}
                </MonthHeading>
                <ul className="relative">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {group.items.map((entry) => (
                      <Row key={entry.id} entry={entry} open={open.includes(entry.id)} onToggle={() => toggle(entry.id)} label={labels[entry.kind]} date={formatDay(entry.date)} version={t.version} reduce={reduce} />
                    ))}
                  </AnimatePresence>
                </ul>
              </motion.section>
            ))}
          </AnimatePresence>
          {groups.length === 0 && <p className="px-5 py-16 text-center text-body text-ink-muted">{t.noUpdatesOfKind}</p>}
          {endNote && (
            <motion.p layout={reduce ? false : "position"} transition={{ layout }} className="px-5 pb-14 pt-8 text-center text-body leading-5 text-ink-muted @[40rem]:px-7">
              {endNote}
            </motion.p>
          )}
        </div>
      </motion.div>
    </section>
  );
}
