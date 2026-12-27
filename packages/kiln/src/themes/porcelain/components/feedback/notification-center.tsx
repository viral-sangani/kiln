/*!
 * Kiln · Porcelain · Notification center
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/notification-center/notification-center.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; the trigger is Kiln's Bell button (its ring, badge
 * and anchored panel) instead of a Radix popover, and the panel is also exported on its own for a drawer or a page;
 * Segmented control for All and Unread, Kiln's Button, Avatar and motion tokens; the notifications are a controlled or
 * uncontrolled pair that reports each change (read, unread, dismiss); counts roll with Kiln's label roll.
 */
"use client";

import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { Check, CheckCheck, CircleCheck, CircleDot, MessageCircle, TriangleAlert, X } from "lucide-react";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useControllableState } from "../../../../core/state.js";
import { MicroActionsRoll } from "../../../../core/micro-actions.js";
import { BellButton, type BellButtonSize } from "../actions/bell-button.js";
import { Button } from "../actions/button.js";
import { IconButton } from "../actions/icon-button.js";
import { SegmentedControl } from "../choice/segmented-control.js";
import { Avatar } from "../data-display/avatar.js";

export type NotificationCenterTone = "info" | "success" | "warning";

export interface NotificationCenterItem {
  /** Unique key, e.g. "n-204". */
  id: string;
  /** What happened, e.g. "Order 118 is ready to collect". */
  title: string;
  /** The detail shown when the row opens, and its preview line, e.g. "Two seeded loaves and a dozen buns, paid online.". */
  description?: string;
  /** When, as people read it, e.g. "2m" or "Yesterday". */
  time: string;
  /** Already seen: no dot, and it leaves the Unread view. */
  read?: boolean;
  /** For system updates without a person: "info", "success" or "warning" picks the icon and its colour. */
  tone?: NotificationCenterTone;
  /** The person behind the update; their photo or initial replaces the tone icon, e.g. { name: "Ines Duarte" }. */
  actor?: { name: string; avatar?: string };
}

/** What changed, for syncing to a server. */
export type NotificationCenterChange = { type: "read"; ids: string[]; read: boolean } | { type: "dismiss"; ids: string[] };

/** Every word the panel writes itself. `{count}`, `{name}` and `{title}` are filled in. */
export const notificationCenterLabels = {
  /** The heading, unless `label` says. */
  title: "Notifications",
  summaryOne: "1 update waiting for you",
  summaryOther: "{count} updates waiting for you",
  summaryNone: "You’re all caught up",
  close: "Close {title}",
  all: "All",
  unread: "Unread",
  views: "Show notifications",
  markAllRead: "Mark all read",
  listAll: "All {title}",
  listUnread: "Unread {title}",
  /** Read after an unread row's title. */
  unreadRow: ", unread",
  from: "From {name}",
  openRow: "View update details",
  sharedBy: "{name} shared an update with you.",
  ready: "This update is ready to review.",
  markRead: "Mark read",
  markUnread: "Mark unread",
  dismiss: "Dismiss",
  emptyUnreadTitle: "Nothing unread",
  emptyUnreadText: "You’ve seen every update.",
  emptyTitle: "All clear",
  emptyText: "New updates will show up here.",
  viewAll: "View all updates",
  /** After the number in the footer: "3 read". */
  read: "read",
  clearRead: "Clear read",
};

export type NotificationCenterLabels = typeof notificationCenterLabels;

const put = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));

export interface NotificationCenterPanelProps extends Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd"> {
  /** The notifications, newest first, for controlled use. */
  notifications?: NotificationCenterItem[];
  /** The starting notifications when uncontrolled. */
  defaultNotifications?: NotificationCenterItem[];
  /** Called with the next list and what changed, e.g. `(next, change) => sync(change)`. */
  onNotificationsChange?: (next: NotificationCenterItem[], change: NotificationCenterChange) => void;
  /** The heading, which also names the panel. Default `labels.title`. */
  label?: string;
  /** Replace any built-in word, e.g. for another language. */
  labels?: Partial<NotificationCenterLabels>;
  /** BCP 47 locale for the counts. Default "en-US". */
  locale?: string;
  /** Shows a close button in the header that calls this, e.g. to close a drawer. */
  onClose?: () => void;
  /** The heading's level, to fit the page outline. */
  headingLevel?: 2 | 3 | 4;
}

export interface NotificationCenterProps extends NotificationCenterPanelProps {
  /** Controlled panel state. */
  open?: boolean;
  /** The panel starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the panel opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** The bell: 32, 36 or 40 px. */
  size?: BellButtonSize;
  /** Panel width in px, never wider than the viewport minus 16. */
  panelWidth?: number;
  /** The panel edge that lines up with the bell. */
  align?: "start" | "end";
}

type View = "all" | "unread";
/** Bulk actions cascade down the list, capped so the whole sweep stays under a quarter second. */
const cascade = (index: number) => Math.min(index * 0.03, 0.2);
const HEIGHT: Transition = springs.glide;

function Visual({ item }: { item: NotificationCenterItem }) {
  if (item.actor) return <Avatar name={item.actor.name} src={item.actor.avatar} size="sm" aria-label="" />;
  const tone = item.tone ?? "info";
  const style = tone === "success" ? "bg-positive-wash text-positive-ink" : tone === "warning" ? "bg-caution-wash text-caution-ink" : "bg-inset text-ink-muted";
  return (
    <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full ${style}`}>
      {tone === "warning" ? <TriangleAlert className="size-4" strokeWidth={1.75} /> : tone === "success" ? <CircleCheck className="size-4" strokeWidth={1.75} /> : <MessageCircle className="size-4" strokeWidth={1.75} />}
    </span>
  );
}

/**
 * The inside of the notification center: a header with the unread count, All and Unread views, Mark all read, rows that
 * open to show the update with Mark read and Dismiss, and Clear read in the footer. Rows fold away as they leave, and
 * bulk actions sweep down the list. Use it in a drawer or a page; Notification center puts it under a bell.
 */
export function NotificationCenterPanel({
  notifications,
  defaultNotifications = [],
  onNotificationsChange,
  label: labelProp,
  labels,
  locale = "en-US",
  onClose,
  headingLevel = 2,
  className = "",
  ...rest
}: NotificationCenterPanelProps) {
  const t = { ...notificationCenterLabels, ...labels };
  const label = labelProp ?? t.title;
  const number = new Intl.NumberFormat(locale);
  const reduce = useReduceMotion();
  const headingId = useId();
  const [items, setItems] = useControllableState(notifications, defaultNotifications);
  const [view, setView] = useState<View>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [bulk, setBulk] = useState(false);
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const views = useRef<HTMLDivElement>(null);
  const Heading = `h${headingLevel}` as const;

  const unread = items.filter((item) => !item.read).length;
  const readCount = items.length - unread;
  const visible = view === "unread" ? items.filter((item) => !item.read) : items;
  const plural = new Intl.PluralRules(locale);
  const summary = unread ? put(plural.select(unread) === "one" ? t.summaryOne : t.summaryOther, { count: number.format(unread) }) : t.summaryNone;
  const VIEWS = [
    { value: "all", label: t.all },
    { value: "unread", label: t.unread },
  ];

  const commit = (next: NotificationCenterItem[], change: NotificationCenterChange) => {
    setItems(next);
    onNotificationsChange?.(next, change);
  };
  // After a row leaves, focus goes to its neighbour, or to the view switch when the list is empty.
  const refocusAfter = (id: string) => {
    const index = visible.findIndex((entry) => entry.id === id);
    const nextId = visible[index + 1]?.id ?? visible[index - 1]?.id;
    requestAnimationFrame(() => {
      const target = nextId ? rows.current.get(nextId) : views.current?.querySelector<HTMLElement>('[aria-checked="true"]');
      target?.focus({ preventScroll: true });
    });
  };

  const toggleRead = (item: NotificationCenterItem) => {
    const read = !item.read;
    if (read && view === "unread") {
      refocusAfter(item.id);
      setExpandedId(null);
    }
    setBulk(false);
    commit(
      items.map((entry) => (entry.id === item.id ? { ...entry, read } : entry)),
      { type: "read", ids: [item.id], read },
    );
  };
  const markAllRead = () => {
    const ids = items.filter((item) => !item.read).map((item) => item.id);
    setBulk(true);
    setExpandedId(null);
    commit(
      items.map((item) => ({ ...item, read: true })),
      { type: "read", ids, read: true },
    );
    requestAnimationFrame(() => views.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true }));
  };
  const dismiss = (item: NotificationCenterItem) => {
    refocusAfter(item.id);
    setBulk(false);
    if (expandedId === item.id) setExpandedId(null);
    commit(
      items.filter((entry) => entry.id !== item.id),
      { type: "dismiss", ids: [item.id] },
    );
  };
  const clearRead = () => {
    const ids = items.filter((item) => item.read).map((item) => item.id);
    setBulk(true);
    commit(
      items.filter((item) => !item.read),
      { type: "dismiss", ids },
    );
    requestAnimationFrame(() => views.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true }));
  };

  const grow = reduce ? { duration: 0 } : { height: HEIGHT, opacity: { duration: durations.base, ease: easings.out } };
  const fold = (delay = 0) => (reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0, transition: { height: { ...HEIGHT, delay }, opacity: { duration: durations.fast, delay } } });

  return (
    <div {...rest} role="region" aria-labelledby={headingId} className={`flex min-h-0 flex-col text-start text-ink ${className}`}>
      <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Heading id={headingId} className="m-0 text-body font-semibold leading-5 text-ink">
              {label}
            </Heading>
            {unread > 0 && (
              <span aria-hidden className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-signal-wash px-1.5 text-caption font-semibold tabular-nums text-signal-ink">
                <MicroActionsRoll text={number.format(unread)} align="end" reduce={reduce} />
              </span>
            )}
          </div>
          <p className="m-0 text-caption leading-4 text-ink-muted" aria-live="polite">
            {summary}
          </p>
        </div>
        {onClose && (
          <IconButton variant="ghost" size="xs" aria-label={put(t.close, { title: label.toLowerCase() })} onClick={onClose} className="-me-1.5">
            <X />
          </IconButton>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 px-4 pb-2">
        <div ref={views}>
          <SegmentedControl
            size="sm"
            options={VIEWS}
            value={view}
            onValueChange={(next) => {
              setBulk(false);
              setExpandedId(null);
              setView(next as View);
            }}
            aria-label={t.views}
          />
        </div>
        <AnimatePresence initial={false}>
          {unread > 0 && (
            <motion.span key="mark-all" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.fast } }} transition={{ duration: reduce ? 0 : durations.base }}>
              <Button variant="ghost" size="xs" leadingIcon={<CheckCheck />} onClick={markAllRead}>
                {t.markAllRead}
              </Button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Rows fold their own height on the way out, so the list and the panel close the gap together. */}
      <div role="list" aria-label={put(view === "all" ? t.listAll : t.listUnread, { title: label.toLowerCase() })} className="max-h-[min(26rem,60vh)] overflow-y-auto overscroll-contain px-2">
        <AnimatePresence initial={false}>
          {visible.map((item, index) => {
            const open = expandedId === item.id;
            return (
              <motion.div
                key={item.id}
                role="listitem"
                initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={fold(bulk ? cascade(index) : 0)}
                transition={grow}
                className="overflow-hidden"
              >
                <article className={`relative my-0.5 rounded-nested transition-colors duration-150 ${open ? "bg-inset" : "hover:bg-tint"}`}>
                  <div className="flex items-start gap-3 px-2.5 py-2.5">
                    <Visual item={item} />
                    <button
                      ref={(node) => {
                        if (node) rows.current.set(item.id, node);
                        else rows.current.delete(item.id);
                      }}
                      type="button"
                      aria-expanded={open}
                      onClick={() => setExpandedId(open ? null : item.id)}
                      className="min-w-0 flex-1 rounded-chip text-start outline-none before:absolute before:inset-0 before:rounded-nested focus-visible:before:ring-2 focus-visible:before:ring-signal"
                    >
                      <span className="flex items-center gap-1.5">
                        <span className={`truncate text-body leading-5 ${item.read ? "text-ink-muted" : "font-medium text-ink"}`}>{item.title}</span>
                        <AnimatePresence initial={false}>
                          {!item.read && (
                            <motion.span
                              key="dot"
                              aria-hidden
                              className="size-2 shrink-0 rounded-full bg-signal"
                              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.3 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.3, transition: { duration: durations.fast, delay: bulk ? cascade(index) : 0 } }}
                              transition={reduce ? { duration: 0 } : springs.snap}
                            />
                          )}
                        </AnimatePresence>
                        {!item.read && <span className="sr-only">{t.unreadRow}</span>}
                      </span>
                      <span className="block truncate text-caption leading-4 text-ink-muted">{item.description ?? (item.actor ? put(t.from, { name: item.actor.name }) : t.openRow)}</span>
                    </button>
                    <time className="shrink-0 pt-0.5 text-caption leading-4 tabular-nums text-ink-muted">{item.time}</time>
                  </div>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={fold()}
                        transition={grow}
                        className="relative overflow-hidden"
                      >
                        <div className="pb-2.5 ps-[3.375rem] pe-3">
                          <p className="m-0 text-label leading-5 text-ink">{item.description ?? (item.actor ? put(t.sharedBy, { name: item.actor.name }) : t.ready)}</p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            <Button variant="secondary" size="xs" leadingIcon={item.read ? <CircleDot /> : <Check />} onClick={() => toggleRead(item)}>
                              {item.read ? t.markUnread : t.markRead}
                            </Button>
                            <Button variant="ghost" size="xs" leadingIcon={<X />} onClick={() => dismiss(item)}>
                              {t.dismiss}
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              </motion.div>
            );
          })}
          {/* The empty state opens on the spring the rows fold on, so the panel morphs between them; after a bulk action
              it waits for the sweep to get going. */}
          {visible.length === 0 && (
            <motion.div
              key="empty"
              role="listitem"
              initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={fold()}
              transition={reduce ? { duration: 0 } : { height: { ...HEIGHT, delay: bulk ? cascade(3) : 0 }, opacity: { duration: durations.base, delay: durations.fast } }}
              className="overflow-hidden"
            >
              <div className="flex flex-col items-center gap-1 px-4 pb-6 pt-5 text-center">
                <CircleCheck className="mb-1 size-6 text-ink-muted" strokeWidth={1.5} aria-hidden />
                <p className="m-0 text-body font-medium leading-5 text-ink">{view === "unread" ? t.emptyUnreadTitle : t.emptyTitle}</p>
                <p className="m-0 text-caption leading-4 text-ink-muted">{view === "unread" ? t.emptyUnreadText : t.emptyText}</p>
                {view === "unread" && items.length > 0 && (
                  <Button variant="ghost" size="xs" className="mt-1" onClick={() => setView("all")}>
                    {t.viewAll}
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {readCount > 0 && (
          <motion.div key="footer" initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={fold()} transition={grow} className="overflow-hidden">
            <div className="mt-1 flex items-center justify-between gap-3 border-t border-line px-4 py-2">
              <span className="text-caption leading-4 tabular-nums text-ink-muted">
                <MicroActionsRoll text={number.format(readCount)} align="end" reduce={reduce} speak /> {t.read}
              </span>
              <Button variant="ghost" size="xs" onClick={clearRead}>
                {t.clearRead}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * An inbox under a bell: the bell shows the unread count and rings when it rises, and opens a panel of recent updates
 * with All and Unread views, rows that open for detail, Mark read, Dismiss, Mark all read and Clear read.
 */
export function NotificationCenter({
  notifications,
  defaultNotifications = [],
  onNotificationsChange,
  open,
  defaultOpen = false,
  onOpenChange,
  size = "md",
  panelWidth = 380,
  align = "end",
  label: labelProp,
  labels,
  headingLevel,
  className,
  ...rest
}: NotificationCenterProps): ReactNode {
  const label = labelProp ?? labels?.title ?? notificationCenterLabels.title;
  const [items, setItems] = useControllableState(notifications, defaultNotifications);
  const [isOpen, setOpen] = useControllableState(open, defaultOpen, onOpenChange);
  const unread = items.filter((item) => !item.read).length;
  return (
    <BellButton
      count={unread}
      label={label}
      size={size}
      clearOnOpen={false}
      open={isOpen}
      onOpenChange={setOpen}
      panelWidth={panelWidth}
      align={align}
      panelLabel={label}
      className={className}
      panel={({ close }) => (
        <NotificationCenterPanel
          {...rest}
          label={label}
          labels={labels}
          headingLevel={headingLevel}
          notifications={items}
          onNotificationsChange={(next, change) => {
            setItems(next);
            onNotificationsChange?.(next, change);
          }}
          onClose={close}
        />
      )}
    />
  );
}
