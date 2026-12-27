/*!
 * Kiln · Porcelain · Message list
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/message-scroller.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/components/chat-thread/chat-thread.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: tokens and utilities; plain English label props instead of beUI's translation helpers; pinning
 * that jumps before paint instead of a smooth scroll that trails streamed text; Arc's unread count and "your own
 * message brings you back"; the reading position holds when older messages load above (no reliance on the browser's
 * scroll anchoring, which Safari lacks); a top-reached callback with placeholder rows. Left out: the preview rail.
 */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { Skeleton, SkeletonGroup } from "../feedback/skeleton.js";
import { fillLabel } from "../../../../core/controls.js";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onScroll">;

export interface MessageListProps extends NativeDiv {
  /** The messages, oldest first: usually one `Message` each, as direct children. */
  children?: ReactNode;
  /** Keep the newest message in view while it grows, as long as the reader stays near the end. Default true. */
  follow?: boolean;
  /** How close to the end, in px, still counts as at the end. Default 48. */
  threshold?: number;
  /** A reply is on its way; marks the conversation busy for screen readers. */
  busy?: boolean;
  /** Names the conversation for screen readers. Default "Conversation". */
  label?: string;
  /** Called when the reader scrolls to the top, e.g. to load older messages. Their arrival keeps the reading position. */
  onReachTop?: () => void;
  /** Older messages are loading: placeholder rows show above the first message. */
  loadingOlder?: boolean;
  /** Called with false when the reader scrolls away from the end, and true when they come back. */
  onFollowChange?: (following: boolean) => void;
  /** The jump button's text. Default "Jump to latest". */
  jumpLabel?: string;
  /** How the unread count reads to screen readers, e.g. (n) => `${n} new messages`. */
  unreadLabel?: (count: number) => string;
  /** Class for the column that holds the messages (default spacing: 24 px between messages, 16 px around). */
  contentClassName?: string;
  /** The other words it writes itself, to translate them, e.g. `{ loadingOlder: "Ältere Nachrichten werden geladen" }`. */
  labels?: Partial<MessageListLabels>;
}

/** The words Message list writes itself, besides `label`, `jumpLabel` and `unreadLabel`. */
export interface MessageListLabels {
  /** Names the placeholder rows while older messages load: "Loading earlier messages". */
  loadingOlder: string;
  /** Names the jump button when there are unread messages; `{jump}` is `jumpLabel`, `{unread}` the count: "{jump}, {unread}". */
  jumpWithUnread: string;
}

const DEFAULT_LABELS: MessageListLabels = {
  loadingOlder: "Loading earlier messages",
  jumpWithUnread: "{jump}, {unread}",
};

/** The message a row holds says who wrote it: `data-from` on the row or on its first message inside. */
function fromOf(el: Element): string | null {
  return el.getAttribute("data-from") ?? el.querySelector("[data-from]")?.getAttribute("data-from") ?? null;
}

export function MessageList({
  children,
  follow = true,
  threshold = 48,
  busy = false,
  label = "Conversation",
  onReachTop,
  loadingOlder = false,
  onFollowChange,
  jumpLabel = "Jump to latest",
  unreadLabel = (n) => (n === 1 ? "1 new message" : `${n} new messages`),
  className = "",
  contentClassName = "flex flex-col gap-6 p-4",
  labels,
  ...rest
}: MessageListProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(true);
  const [far, setFar] = useState(false);
  const [unread, setUnread] = useState(0);

  // Read by observers and scroll handlers, which outlive a render.
  const live = useRef({ follow, threshold, onFollowChange, onReachTop, loadingOlder });
  useLayoutEffect(() => {
    live.current = { follow, threshold, onFollowChange, onReachTop, loadingOlder };
  });
  const stick = useRef(true);
  /** A jump is gliding down: scroll events on the way must not read as the reader leaving. */
  const jumping = useRef(false);
  /** The last row when the reader left the end; rows after it are unread. */
  const seenLast = useRef<Element | null>(null);
  /** The first row in view and its offset from the top, so content changing above it doesn't move the reading place. */
  const anchor = useRef<{ el: Element; top: number } | null>(null);
  const nearTop = useRef(false);

  const setStick = (next: boolean) => {
    if (stick.current === next) return;
    stick.current = next;
    seenLast.current = next ? null : (content.current?.lastElementChild ?? null);
    if (next) setUnread(0);
    setAtEnd(next);
    live.current.onFollowChange?.(next);
  };

  const pin = () => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  const capture = () => {
    const el = scroller.current;
    const rows = content.current?.children;
    if (!el || !rows) return;
    const top = el.getBoundingClientRect().top;
    for (const row of Array.from(rows)) {
      const box = row.getBoundingClientRect();
      if (box.bottom > top) {
        anchor.current = { el: row, top: box.top - top };
        return;
      }
    }
    anchor.current = null;
  };

  const measure = () => {
    const el = scroller.current;
    if (!el) return;
    setFar(el.scrollHeight - el.scrollTop - el.clientHeight > Math.max(240, el.clientHeight / 2));
  };

  /** After the content changed: follow the end, or hold the reading place. */
  const sync = () => {
    const el = scroller.current;
    if (!el) return;
    if (stick.current && live.current.follow) {
      pin();
    } else {
      const a = anchor.current;
      if (a && a.el.isConnected) {
        const delta = a.el.getBoundingClientRect().top - el.getBoundingClientRect().top - a.top;
        if (Math.abs(delta) > 0.5) el.scrollTop += delta;
      }
    }
    capture();
    measure();
  };
  const syncRef = useRef(sync);
  syncRef.current = sync;

  // Start at the newest message.
  useLayoutEffect(() => {
    if (follow) pin();
    capture();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  // A re-render that changed the rows (a message added, older ones loaded) settles before paint.
  useLayoutEffect(() => syncRef.current());

  // Growth that doesn't re-render the list, such as a reply streaming into its own component or an image loading.
  useEffect(() => {
    const el = track.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => syncRef.current());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // New rows: your own message brings the list back to the end; others count as unread while you read above.
  useEffect(() => {
    const el = content.current;
    if (!el || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver((records) => {
      const added = records.flatMap((r) => Array.from(r.addedNodes)).filter((n): n is Element => n instanceof Element);
      if (added.length === 0) return;
      const last = el.lastElementChild;
      if (last && added.includes(last) && fromOf(last) === "user") {
        jumping.current = false;
        setStick(true);
        pin();
        return;
      }
      if (stick.current) return;
      const seen = seenLast.current;
      if (!seen || !seen.isConnected) return;
      let count = 0;
      for (let row = seen.nextElementSibling; row; row = row.nextElementSibling) if (fromOf(row) !== "user") count += 1;
      setUnread(count);
    });
    observer.observe(el, { childList: true });
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setStick and pin only touch refs and state setters
  }, []);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const { threshold: near, onReachTop: reachTop, loadingOlder: loading } = live.current;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    measure();
    capture();
    if (jumping.current) {
      if (distance > near) return;
      jumping.current = false;
    }
    setStick(distance <= near);
    const top = el.scrollTop <= near;
    if (top && !nearTop.current && reachTop && !loading && el.scrollHeight > el.clientHeight) reachTop();
    nearTop.current = top;
  };

  // A wheel, a touch or a key that moves up is the reader taking over from a jump in progress.
  const leave = () => {
    jumping.current = false;
  };

  const jump = () => {
    const el = scroller.current;
    if (!el) return;
    setStick(true);
    jumping.current = !reduce;
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  };

  const showJump = !atEnd && (unread > 0 || far);

  return (
    <div {...rest} data-following={atEnd || undefined} className={`relative flex min-h-0 flex-col ${className}`}>
      <div
        ref={scroller}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label={label}
        aria-busy={busy || undefined}
        tabIndex={0}
        onScroll={onScroll}
        onWheel={(event) => {
          if (event.deltaY < 0) leave();
        }}
        onTouchStart={leave}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "PageUp" || event.key === "Home") leave();
        }}
        // overflow-anchor: none, because sync() holds the place itself and the browser's anchoring would move it twice.
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none [overflow-anchor:none] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
      >
        <div ref={track}>
          {loadingOlder && (
            <SkeletonGroup label={t.loadingOlder} className="flex flex-col gap-3 px-4 pt-4">
              <Skeleton width="56%" />
              <Skeleton width="72%" />
              <Skeleton width="40%" />
            </SkeletonGroup>
          )}
          <div ref={content} className={contentClassName}>
            {children}
          </div>
        </div>
      </div>

      {/* Back to the newest message, once the reader has scrolled away from it. */}
      <AnimatePresence>
        {showJump && (
          <motion.div
            key="jump"
            className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 8, scale: 0.95, transition: { duration: durations.fast, ease: easings.out } }}
            transition={reduce ? { duration: 0 } : springs.glide}
          >
            <button
              type="button"
              onClick={jump}
              aria-label={unread > 0 ? fillLabel(t.jumpWithUnread, { jump: jumpLabel, unread: unreadLabel(unread) }) : undefined}
              className="pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full bg-float ps-2.5 pe-3 text-label font-medium leading-5 text-ink shadow-floating outline-none transition-[scale] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
            >
              <ArrowDown size={14} strokeWidth={2} aria-hidden />
              {jumpLabel}
              {unread > 0 && (
                <span className="-me-1 grid h-5 min-w-5 place-items-center rounded-full bg-signal-wash px-1.5 text-caption font-medium leading-4 tabular-nums text-signal-ink">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
