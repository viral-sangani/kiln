/*!
 * Kiln · Porcelain · Todo list
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/todo-list.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: Porcelain tokens and utilities; plain English props instead of the translation helpers; "done"
 * and "skipped" in place of "completed" and "cancelled", and a list counts as finished when nothing is left to do;
 * the fold eases its height instead of beUI's clip frame; each finished item is announced once instead of the whole
 * list being live; the list keeps the item in progress in view.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ListTodo } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { AgentDisclosure, useAnnouncer, useStatusOpen } from "../../../../core/ai-agents.js";
import { fillLabel } from "../../../../core/controls.js";

export type TodoListItemStatus = "pending" | "in-progress" | "done" | "skipped";

export interface TodoListItem {
  /** A stable key for the item. */
  id: string;
  /** The task, e.g. "Write the migration". Struck through once done. */
  title: string;
  /** Default "pending". */
  status?: TodoListItemStatus;
  /** 0 to 100 while in progress: the ring fills to it. Leave it out and a partial ring turns. */
  progress?: number;
  /** Small text at the end of the row, e.g. "2 files" or "12s". */
  detail?: ReactNode;
}

export interface TodoListProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The plan, in order. Update each item's status as the agent works. */
  items: TodoListItem[];
  /** The header, e.g. "Plan" or "To-dos". */
  title?: string;
  /** Whether the list is open (controlled). */
  open?: boolean;
  /** Whether the list starts open (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the list opens or closes, from the header or when the plan finishes. */
  onOpenChange?: (open: boolean) => void;
  /** Fold the list once nothing is left to do. It opens again if a new item arrives. */
  collapseOnComplete?: boolean;
  /** Scroll the list past this height, in px, e.g. 280. */
  maxHeight?: number;
  /** Status words for screen readers, e.g. `{ skipped: "Not needed" }`. English by default. */
  statusLabels?: Partial<Record<TodoListItemStatus, string>>;
  /** The count for screen readers and announcements, e.g. `(done, total) => done + " of " + total + " finished"`. */
  progressLabel?: (done: number, total: number) => string;
  /** Shown when there are no items yet. */
  emptyLabel?: string;
  /** The other words it writes itself, to translate them, e.g. `{ itemFinished: "{item}: {status}" }`. */
  labels?: Partial<TodoListLabels>;
}

/** The words Todo list writes itself, besides `statusLabels`, `progressLabel` and `emptyLabel`. */
export interface TodoListLabels {
  /** Announced when an item finishes; `{status}` is its status word, `{item}` its title: "{status}: {item}". */
  itemFinished: string;
}

const DEFAULT_LABELS: TodoListLabels = {
  itemFinished: "{status}: {item}",
};

const STATUS_LABELS: Record<TodoListItemStatus, string> = {
  pending: "To do",
  "in-progress": "In progress",
  done: "Done",
  skipped: "Skipped",
};

const ease = easings.out;
const spring = springs.glide;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal";
const CHECK = "M7.5 12.25 10.5 15.25 16.75 8.75";

/** The header mark: a list icon that turns into a filled check once the plan is finished. */
function HeaderMark({ complete, reduce }: { complete: boolean; reduce: boolean }) {
  return (
    <span aria-hidden className="relative grid size-8 shrink-0 place-items-center rounded-control-sm bg-inset">
      <AnimatePresence initial={false} mode="popLayout">
        {complete ? (
          <motion.svg
            key="done"
            viewBox="0 0 24 24"
            className="size-5 overflow-visible text-positive"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}
            transition={reduce ? { duration: 0 } : springs.snap}
          >
            <circle cx="12" cy="12" r="9" fill="currentColor" />
            <motion.path
              d={CHECK}
              fill="none"
              stroke="var(--kiln-panel)"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={reduce ? { duration: 0 } : { duration: 0.24, ease, delay: 0.08 }}
            />
          </motion.svg>
        ) : (
          <motion.span
            key="todo"
            className="grid text-ink-muted"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}
            transition={reduce ? { duration: 0 } : springs.snap}
          >
            <ListTodo size={16} strokeWidth={1.5} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/** One ring that morphs between the states: dashed to do, a filling or turning arc in progress, a check, a cross. */
function ItemMark({ status, progress, reduce }: { status: TodoListItemStatus; progress?: number; reduce: boolean }) {
  const share = progress === undefined ? 0.3 : Math.min(100, Math.max(0, progress)) / 100;
  const spinning = status === "in-progress" && progress === undefined && !reduce;
  const tone = status === "in-progress" ? "text-ai-ink" : status === "done" ? "text-positive" : "text-ink-muted";
  const t = reduce ? { duration: 0 } : { duration: 0.24, ease };
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`size-5 shrink-0 overflow-visible transition-colors duration-200 ${tone}`}>
      {/* The base ring: dashed while to do, faint under the arc, solid once done or skipped. */}
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={status === "pending" ? "2.5 3" : undefined} opacity={status === "in-progress" ? 0.25 : 1} />
      <motion.circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        style={{ transformOrigin: "12px 12px" }}
        initial={false}
        animate={{ pathLength: status === "in-progress" ? share : 0, opacity: status === "in-progress" ? 1 : 0, rotate: spinning ? [-90, 270] : -90 }}
        transition={spinning ? { rotate: { duration: 1.1, repeat: Infinity, ease: "linear" }, default: t } : t}
      />
      <motion.path d={CHECK} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" initial={false} animate={{ pathLength: status === "done" ? 1 : 0, opacity: status === "done" ? 1 : 0 }} transition={t} />
      <motion.path d="M9 9 15 15M15 9 9 15" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" initial={false} animate={{ pathLength: status === "skipped" ? 1 : 0, opacity: status === "skipped" ? 1 : 0 }} transition={t} />
    </svg>
  );
}

export function TodoList({
  items,
  title = "Plan",
  open,
  defaultOpen = true,
  onOpenChange,
  collapseOnComplete = true,
  maxHeight = 280,
  statusLabels,
  progressLabel = (done, total) => `${done} of ${total} done`,
  emptyLabel = "No tasks yet",
  labels,
  className = "",
  ...rest
}: TodoListProps) {
  const cardSkin = useSkin("card", "raised");
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const id = useId();
  const headId = `${id}-head`;
  const listId = `${id}-list`;
  const words = { ...STATUS_LABELS, ...statusLabels };
  const done = items.filter((i) => i.status === "done").length;
  const complete = items.length > 0 && items.every((i) => i.status === "done" || i.status === "skipped");

  // Folds once everything is done (a list that mounts finished folds too), and opens again when new work arrives.
  const [isOpen, setOpen] = useStatusOpen({
    status: complete,
    initialStatus: false,
    open,
    defaultOpen,
    onOpenChange,
    decide: (was, is) => (was && !is ? true : !was && is && collapseOnComplete ? false : undefined),
  });

  // Each item that finishes is announced once, with the count.
  const [said, say] = useAnnouncer();
  const seen = useRef(new Map(items.map((i) => [i.id, i.status ?? "pending"])));
  useEffect(() => {
    const finished: string[] = [];
    for (const item of items) {
      const now = item.status ?? "pending";
      if (seen.current.get(item.id) !== now && (now === "done" || now === "skipped")) finished.push(fillLabel(t.itemFinished, { status: words[now], item: item.title }));
      seen.current.set(item.id, now);
    }
    if (finished.length) say(`${finished.join(". ")}. ${progressLabel(done, items.length)}.`);
  }, [items, words, done, progressLabel, say, t.itemFinished]);

  // Keeps the item in progress in view inside the list, without scrolling the page.
  const viewport = useRef<HTMLDivElement>(null);
  const current = items.find((i) => i.status === "in-progress")?.id;
  useEffect(() => {
    const box = viewport.current;
    const row = current ? box?.querySelector<HTMLElement>(`[data-item="${CSS.escape(current)}"]`) : null;
    if (!box || !row || box.scrollHeight <= box.clientHeight) return;
    const top = row.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTo({ top: top - box.clientHeight / 2 + row.offsetHeight / 2, behavior: reduce ? "auto" : "smooth" });
  }, [current, reduce]);

  return (
    <div {...cardSkin?.host} {...rest} data-complete={complete || undefined} className={`@container w-full max-w-[420px] rounded-panel bg-panel shadow-resting ${className}`}>
      {cardSkin?.layer}
      <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={listId}
          onClick={() => setOpen(!isOpen)}
          className={`flex min-h-14 w-full items-center gap-3 px-3 py-2.5 text-start transition-colors hover:bg-ink/[0.02] ${isOpen ? "rounded-t-panel" : "rounded-panel"} ${ring}`}
        >
          <HeaderMark complete={complete} reduce={reduce} />
          <span id={headId} className="min-w-0 flex-1 wrap-anywhere text-body font-medium leading-5 text-ink">
            {title}
          </span>
          <span className={`shrink-0 text-label font-medium leading-5 tabular-nums transition-colors duration-200 ${complete ? "text-positive-ink" : "text-ink-muted"}`}>
            <span aria-hidden dir="ltr" className="inline-flex">
              <span className="relative inline-grid overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={done}
                    initial={reduce ? { opacity: 0 } : { y: "-100%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: "100%", opacity: 0 }}
                    transition={reduce ? { duration: 0 } : springs.snap}
                  >
                    {done}
                  </motion.span>
                </AnimatePresence>
              </span>
              /{items.length}
            </span>
            <span className="sr-only">, {progressLabel(done, items.length)}</span>
          </span>
          <motion.span aria-hidden className="flex shrink-0 text-ink-muted" animate={{ rotate: isOpen ? 180 : 0 }} transition={reduce ? { duration: 0 } : spring}>
            <ChevronDown size={16} strokeWidth={1.5} />
          </motion.span>
        </button>

      <AgentDisclosure id={listId} open={isOpen} reduce={reduce}>
        <div ref={viewport} style={{ maxHeight }} className="overflow-y-auto px-2 pb-2">
          {items.length ? (
            <ol aria-labelledby={headId} className="flex flex-col">
              <AnimatePresence initial={false}>
                {items.map((item) => {
                  const status = item.status ?? "pending";
                  return (
                    <motion.li
                      key={item.id}
                      data-item={item.id}
                      layout={reduce ? false : "position"}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -3 }}
                      transition={reduce ? { duration: 0 } : { opacity: { duration: 0.18, ease }, y: spring, layout: spring }}
                      className={`flex min-h-9 items-center gap-2.5 rounded-control-sm px-1.5 py-1 transition-colors duration-200 ${status === "in-progress" ? "bg-ai-wash" : ""}`}
                    >
                      <ItemMark status={status} progress={item.progress} reduce={reduce} />
                      <span className={`min-w-0 flex-1 text-body leading-5 ${status === "in-progress" ? "font-medium text-ink" : status === "pending" ? "text-ink" : "text-ink-muted"}`}>
                        <span className="relative">
                          {item.title}
                          {/* The strike draws across the title as it is ticked off. */}
                          <motion.span
                            aria-hidden
                            className="absolute inset-x-0 top-1/2 h-px origin-left bg-current rtl:origin-right"
                            initial={false}
                            animate={{ scaleX: status === "done" ? 1 : 0, opacity: status === "done" ? 1 : 0 }}
                            transition={reduce ? { duration: 0 } : { duration: 0.28, ease, delay: 0.06 }}
                          />
                        </span>
                        <span className="sr-only">, {words[status]}</span>
                      </span>
                      {(item.detail ?? (status === "skipped" ? words.skipped : null)) && (
                        <span className="shrink-0 text-caption leading-4 text-ink-muted">{item.detail ?? words.skipped}</span>
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ol>
          ) : (
            <p className="px-1.5 py-2 text-body leading-5 text-ink-muted">{emptyLabel}</p>
          )}
        </div>
      </AgentDisclosure>
      <span className="sr-only" role="status" aria-live="polite">
        {said}
      </span>
    </div>
  );
}
