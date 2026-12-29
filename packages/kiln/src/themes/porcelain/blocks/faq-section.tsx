/*!
 * Kiln · Porcelain · FAQ section
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/faq-section/faq-section.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Kiln's Input and Empty state; the topic rail is a tab
 * list (arrow keys, Home and End, one tab stop) whose panel holds that topic's questions; questions, topic and search
 * work controlled or uncontrolled; an answer can carry rich content while search reads its plain text; the heading
 * level is the caller's and the questions sit one level below; the shared reduced-motion hook, exits included.
 */
"use client";

import { useSkin } from "../../../core/skin.js";
import { useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ArrowRight, Plus, Search } from "lucide-react";
import { Input } from "../components/text-entry/input.js";
import { EmptyState } from "../components/feedback/empty-state.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { contentHighlight, contentMatches, contentSnippet } from "../../../core/content-blocks.js";
import type { HeadingLevel } from "./parts.js";
import { fillLabel } from "../../../core/controls.js";

export type FaqSectionVariant = "accordion" | "columns" | "search";

/** One question and its answer. */
export interface FaqSectionItem {
  /** Stable id for the open state, e.g. "refunds". Defaults to the question. */
  id?: string;
  /** e.g. "Can I change plans later?" */
  question: string;
  /** The answer as plain text, e.g. "Yes. Upgrades apply at once…". Search matches it and highlights it. */
  answer: string;
  /** A rich answer shown in place of `answer`, e.g. with a link: `<>See <a href="/billing">Billing</a>.</>`. Search
   *  still reads `answer`. */
  content?: ReactNode;
  /** The topic it is filed under in the columns variant, e.g. "Billing". Default "General". */
  category?: string;
}

/** The way to reach a person, at the end of the section. */
export interface FaqSectionContact {
  /** e.g. "Can't find your answer?" */
  label: string;
  /** e.g. "Write to support and a person replies by the next working day." */
  description?: string;
  /** Makes the card a link, e.g. "/support". */
  href?: string;
  /** Called when the card is pressed, e.g. to open a chat. */
  onClick?: () => void;
}

/** Every word the section writes itself, for translation. */
export interface FaqSectionLabels {
  /** The topic of a question without a `category`: "General". */
  general: string;
  /** Names the topic rail in the columns variant: "Question topics". */
  topics: string;
  /** Names the search field: "Search questions". */
  search: string;
  /** The count while searching: "3 answers". */
  answers: (count: number) => string;
  /** The count otherwise: "12 questions". */
  questions: (count: number) => string;
  /** When nothing matches: "No answers mention “{query}”". */
  noAnswers: string;
  /** Under it: "Try another word, or ask us directly.". */
  noAnswersHint: string;
  /** Empties the search: "Clear search". */
  clearSearch: string;
}

const DEFAULT_LABELS: FaqSectionLabels = {
  general: "General",
  topics: "Question topics",
  search: "Search questions",
  answers: (count) => `${count} ${count === 1 ? "answer" : "answers"}`,
  questions: (count) => `${count} ${count === 1 ? "question" : "questions"}`,
  noAnswers: "No answers mention “{query}”",
  noAnswersHint: "Try another word, or ask us directly.",
  clearSearch: "Clear search",
};

export interface FaqSectionProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue" | "onChange"> {
  /** The questions, in order: `[{ question: "Is there a free plan?", answer: "Yes…", category: "Billing" }]`. */
  items: FaqSectionItem[];
  /** "accordion" is one centred list; "columns" puts a topic rail beside that topic's questions; "search" filters and
   *  highlights as you type. Default "accordion". */
  variant?: FaqSectionVariant;
  /** The heading (default "Frequently asked questions"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "Everything you need to know before you start." */
  description?: ReactNode;
  /** One action under the heading, e.g. a "Browse the guides" link button. */
  action?: ReactNode;
  /** Level of the heading (default 2); each question is one level below. */
  headingLevel?: HeadingLevel;
  /** Lets several answers stay open at once (default false: opening one closes the other). */
  multiple?: boolean;
  /** The open questions, by id, when you control them, e.g. ["refunds"]. */
  value?: string[];
  /** The questions open at first when uncontrolled (default the first one). */
  defaultValue?: string[];
  /** Called with the open ids whenever a question opens or closes. */
  onValueChange?: (value: string[]) => void;
  /** The topic shown in the columns variant, when you control it, e.g. "Billing". */
  category?: string;
  /** The topic shown at first when uncontrolled (default the first topic). */
  defaultCategory?: string;
  /** Called with the topic a person picks. */
  onCategoryChange?: (category: string) => void;
  /** The search text in the search variant, when you control it. */
  query?: string;
  /** The search text at first when uncontrolled, e.g. from the address bar. */
  defaultQuery?: string;
  /** Called with the text on every keystroke. */
  onQueryChange?: (query: string) => void;
  /** The search field's placeholder (default "Search questions"). */
  searchPlaceholder?: string;
  /** A card at the end for questions the list doesn't answer. Leave it out to hide it. */
  contact?: FaqSectionContact;
  /** Replaces the words the section writes itself, e.g. `{ general: "Allgemein" }`. */
  labels?: Partial<FaqSectionLabels>;
  className?: string;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const keyOf = (item: FaqSectionItem) => item.id ?? item.question;
const topicOf = (item: FaqSectionItem, general: string) => item.category ?? general;

/** Text with every match of the query in a soft mark. */
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  return (
    <>
      {contentHighlight(text, query).map((part, i) =>
        part.match ? (
          <mark key={i} className="rounded-mini bg-signal-wash px-px text-ink">
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </>
  );
}

/** Arrow keys, Home and End move between the questions of one list (Enter and Space open them natively). */
function onListKeyDown(event: KeyboardEvent<HTMLElement>) {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
  const triggers = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-faq-question]"));
  const at = triggers.indexOf(event.target as HTMLElement);
  if (at < 0) return;
  event.preventDefault();
  const to = event.key === "Home" ? 0 : event.key === "End" ? triggers.length - 1 : (at + (event.key === "ArrowDown" ? 1 : -1) + triggers.length) % triggers.length;
  triggers[to]?.focus();
}

interface QuestionProps {
  item: FaqSectionItem;
  /** DOM id base for the button and its answer. */
  domId: string;
  open: boolean;
  onToggle: () => void;
  query: string;
  level: number;
  reduce: boolean;
  /** Animates in and out of a filtered list. */
  listed: boolean;
}

function Question({ item, domId, open, onToggle, query, level, reduce, listed }: QuestionProps) {
  const Heading = `h${level}` as "h3";
  // A closed question that matches only in its answer shows the matching words under it.
  const hint = query.trim() && !open && !contentMatches(item.question, query) ? contentSnippet(item.answer, query) : null;
  const height = reduce ? { duration: 0 } : springs.glide;
  return (
    <motion.li
      layout={listed && !reduce ? "position" : false}
      initial={listed ? (reduce ? { opacity: 0 } : { opacity: 0, height: 0 }) : false}
      animate={{ opacity: 1, height: "auto" }}
      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0, transition: { height, opacity: { duration: durations.instant } } }}
      transition={{ height, opacity: { duration: reduce ? 0 : durations.fast }, layout: height }}
      className="kiln-glass-accordion overflow-hidden border-b border-line"
    >
      <Heading className="m-0">
        <button
          type="button"
          id={`${domId}-q`}
          data-faq-question=""
          aria-expanded={open}
          // The answer is only mounted while open.
          aria-controls={open ? `${domId}-a` : undefined}
          onClick={onToggle}
          className={`group flex min-h-16 w-full items-center justify-between gap-4 rounded-control px-1 py-4 text-start text-body-lg font-medium leading-6 text-ink ${focusRing} focus-visible:ring-inset focus-visible:ring-offset-0`}
        >
          <span className="min-w-0 text-pretty">
            <Highlight text={item.question} query={query} />
          </span>
          <motion.span
            aria-hidden
            initial={false}
            animate={{ rotate: open ? 45 : 0 }}
            transition={reduce ? { duration: 0 } : springs.snap}
            className={`grid size-6 shrink-0 place-items-center transition-colors ${open ? "text-ink" : "text-ink-muted group-hover:text-ink"}`}
          >
            <Plus size={18} strokeWidth={1.75} />
          </motion.span>
        </button>
      </Heading>
      <AnimatePresence initial={false}>
        {hint && (
          <motion.p
            key="hint"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0, transition: reduce ? { duration: 0 } : { height, opacity: { duration: durations.instant } } }}
            transition={reduce ? { duration: 0 } : { height, opacity: { duration: durations.fast } }}
            className="overflow-hidden px-1 pb-4 pe-10 text-label leading-5 text-ink-muted"
          >
            <Highlight text={hint} query={query} />
          </motion.p>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="answer"
            id={`${domId}-a`}
            role="region"
            aria-labelledby={`${domId}-q`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1, transition: reduce ? { duration: 0 } : { height, opacity: { duration: durations.fast, ease: easings.out } } }}
            exit={{ height: 0, opacity: 0, transition: reduce ? { duration: 0 } : { height, opacity: { duration: durations.instant } } }}
            className="overflow-hidden"
          >
            <motion.div
              initial={reduce ? false : { y: -6, filter: "blur(2px)" }}
              animate={{ y: 0, filter: "blur(0px)" }}
              transition={reduce ? { duration: 0 } : { y: springs.glide, filter: { duration: durations.fast } }}
              className="px-1 pb-5 pe-10 text-pretty text-body leading-6 text-ink-muted @max-[30rem]:pe-2 [&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2"
            >
              {item.content ?? <Highlight text={item.answer} query={query} />}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

function Contact({ contact }: { contact: FaqSectionContact }) {
  const skin = useSkin("panel", "panel");
  const inner = (
    <>
      {skin?.layer}
      <span className="grid min-w-0 gap-0.5">
        <span className="text-body font-medium leading-5 text-ink">{contact.label}</span>
        {contact.description && <span className="text-body leading-5 text-ink-muted">{contact.description}</span>}
      </span>
      <ArrowRight aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink motion-reduce:transition-none rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
    </>
  );
  const box = `group flex w-full items-center justify-between gap-4 rounded-panel bg-panel px-5 py-4 text-start shadow-resting transition-[background-color,scale] hover:bg-inset active:scale-[0.99] motion-reduce:active:scale-100 dark:shadow-hairline ${focusRing}`;
  return contact.href ? (
    <a {...skin?.host} href={contact.href} onClick={contact.onClick} className={box}>
      {inner}
    </a>
  ) : (
    <button {...skin?.host} type="button" onClick={contact.onClick} className={box}>
      {inner}
    </button>
  );
}

/**
 * A frequently asked questions section in three layouts: one centred accordion; a topic rail beside that topic's
 * questions; or a searchable list that filters and highlights as you type, showing the matching words of a closed
 * answer under its question. Answers open on a height spring while the plus turns into a close mark; arrow keys move
 * between questions. An optional card at the end points to a person.
 */
export function FaqSection({
  items,
  variant = "accordion",
  title = "Frequently asked questions",
  description,
  action,
  headingLevel = 2,
  multiple = false,
  value,
  defaultValue,
  onValueChange,
  category: categoryProp,
  defaultCategory,
  onCategoryChange,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  searchPlaceholder = "Search questions",
  contact,
  labels,
  className = "",
  ...rest
}: FaqSectionProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const topicLens = useSkin("lens", "selection");
  const id = useId();
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as "h2";
  const questionLevel = Math.min(6, headingLevel + 1);
  const [open, setOpen] = useControllableState(value, () => defaultValue ?? (items[0] ? [keyOf(items[0])] : []), onValueChange);
  const topics = useMemo(() => Array.from(new Set(items.map((item) => topicOf(item, t.general)))), [items, t.general]);
  const [chosenTopic, setTopic] = useControllableState(categoryProp, () => defaultCategory ?? topics[0] ?? t.general, onCategoryChange);
  const topic = topics.includes(chosenTopic) ? chosenTopic : (topics[0] ?? chosenTopic);
  const [query, setQuery] = useControllableState(queryProp, defaultQuery, onQueryChange);
  // Which way the topic panel slides: down for a later topic, up for an earlier one.
  const [direction, setDirection] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);

  const domIds = useMemo(() => new Map(items.map((item, i) => [keyOf(item), `${id}-${i}`])), [items, id]);
  const toggle = (key: string) => setOpen(open.includes(key) ? open.filter((k) => k !== key) : multiple ? [...open, key] : [key]);
  const chooseTopic = (next: string) => {
    if (next === topic) return;
    setDirection(Math.sign(topics.indexOf(next) - topics.indexOf(topic)));
    setTopic(next);
  };
  // The tab list: arrows in either direction (the rail is vertical on wide screens and a row on narrow ones), Home
  // and End; the choice follows focus, as the APG's automatic tabs do.
  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = topics.indexOf(topic);
    const to =
      event.key === "ArrowDown" || event.key === "ArrowRight" ? (at + 1) % topics.length
      : event.key === "ArrowUp" || event.key === "ArrowLeft" ? (at - 1 + topics.length) % topics.length
      : event.key === "Home" ? 0
      : event.key === "End" ? topics.length - 1
      : -1;
    if (to < 0) return;
    event.preventDefault();
    chooseTopic(topics[to]!);
    tabs.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus();
  };

  const searching = variant === "search" && query.trim().length > 0;
  const results = searching ? items.filter((item) => contentMatches(`${item.question} ${item.answer}`, query)) : items;
  const centred = variant !== "columns";

  const heading = (
    <div className={`grid gap-3 ${centred ? "justify-items-center text-center" : ""}`}>
      <Heading id={`${id}-title`} className="text-balance text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink @3xl:text-display @3xl:leading-10">
        {title}
      </Heading>
      {description && <p className="max-w-[30rem] text-pretty text-body-lg leading-6 text-ink-muted">{description}</p>}
      {action && <div className="mt-1 flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );

  const list = (entries: FaqSectionItem[], listed: boolean) => (
    <ul onKeyDown={onListKeyDown} className="border-t border-line">
      <AnimatePresence initial={false}>
        {entries.map((item) => {
          const key = keyOf(item);
          return (
            <Question
              key={key}
              item={item}
              domId={domIds.get(key)!}
              open={open.includes(key)}
              onToggle={() => toggle(key)}
              query={variant === "search" ? query : ""}
              level={questionLevel}
              reduce={reduce}
              listed={listed}
            />
          );
        })}
      </AnimatePresence>
    </ul>
  );

  return (
    <section aria-labelledby={`${id}-title`} className={`@container w-full min-w-0 text-ink ${className}`} {...rest}>
      {variant === "columns" ? (
        <div className="mx-auto grid max-w-[70rem] gap-8 px-4 py-12 @3xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] @3xl:items-start @3xl:gap-16 @3xl:px-8 @3xl:py-20">
          <div className="grid min-w-0 gap-6 @3xl:sticky @3xl:top-6">
            {heading}
            <LayoutGroup id={`${id}-rail`}>
              <div
                ref={tabs}
                role="tablist"
                aria-label={t.topics}
                onKeyDown={onTabKeyDown}
                // A row that scrolls sideways when narrow, fading at the right edge; a column beside the questions when wide.
                className="-mx-4 flex gap-0.5 overflow-x-auto px-4 py-1 [mask-image:linear-gradient(to_right,var(--kiln-ink)_calc(100%-28px),transparent)] [scrollbar-width:none] @3xl:mx-0 @3xl:grid @3xl:overflow-visible @3xl:px-0 @3xl:[mask-image:none]"
              >
                {topics.map((entry, i) => {
                  const selected = entry === topic;
                  const count = items.filter((item) => topicOf(item, t.general) === entry).length;
                  return (
                    <button
                      key={entry}
                      type="button"
                      role="tab"
                      id={`${id}-tab-${i}`}
                      aria-selected={selected}
                      aria-controls={`${id}-panel`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => chooseTopic(entry)}
                      className={`relative isolate flex h-10 shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-control px-3 text-start text-body font-medium transition-colors ${
                        selected ? "text-ink" : "text-ink-muted hover:text-ink"
                      } ${focusRing}`}
                    >
                      {selected && (
                        <motion.span
                          {...topicLens?.host}
                          layoutId="faq-topic"
                          aria-hidden
                          transition={reduce ? { duration: 0 } : springs.glide}
                          className="absolute inset-0 -z-10 rounded-[inherit] bg-tint"
                        >
                          {topicLens?.layer}
                        </motion.span>
                      )}
                      <span>{entry}</span>
                      <span className="text-caption tabular-nums text-ink-muted">{count}</span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
            {contact && (
              <div className="hidden @3xl:block">
                <Contact contact={contact} />
              </div>
            )}
          </div>
          <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${topics.indexOf(topic)}`} className="relative min-w-0">
            <AnimatePresence initial={false} mode="popLayout" custom={direction}>
              <motion.div
                key={topic}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: direction * 16, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: direction * -12, filter: "blur(2px)", transition: { duration: durations.instant } }}
                transition={reduce ? { duration: 0 } : { y: springs.glide, opacity: { duration: durations.fast, ease: easings.out }, filter: { duration: durations.fast } }}
              >
                {list(
                  items.filter((item) => topicOf(item, t.general) === topic),
                  false,
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          {contact && (
            <div className="@3xl:hidden">
              <Contact contact={contact} />
            </div>
          )}
        </div>
      ) : (
        <div className="mx-auto grid max-w-[45rem] gap-8 px-4 py-12 @3xl:px-6 @3xl:py-20">
          {heading}
          {variant === "search" && (
            <div className="grid gap-2">
              <Input
                type="search"
                size="lg"
                aria-label={t.search}
                placeholder={searchPlaceholder}
                leadingIcon={<Search aria-hidden strokeWidth={1.5} />}
                clearable
                value={query}
                onValueChange={setQuery}
                autoComplete="off"
              />
              <p aria-live="polite" className="text-label leading-5 tabular-nums text-ink-muted">
                {searching ? t.answers(results.length) : t.questions(items.length)}
              </p>
            </div>
          )}
          {variant === "search" && searching && results.length === 0 ? (
            <EmptyState
              variant="no-results"
              size="sm"
              headingAs={`h${Math.min(4, questionLevel)}` as "h3"}
              title={fillLabel(t.noAnswers, { query: query.trim() })}
              description={t.noAnswersHint}
              secondaryAction={{ label: t.clearSearch, onClick: () => setQuery("") }}
            />
          ) : (
            list(results, variant === "search")
          )}
          {contact && <Contact contact={contact} />}
        </div>
      )}
    </section>
  );
}
