/*!
 * Kiln · Porcelain · Comment thread
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/comment-thread/comment-thread.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module; the composer is Kiln's Mention input (its
 * suggestion list, mention tokens and undo) instead of a hand-rolled combobox; reactions are Kiln's Reactions bar, so a
 * comment offers the same picker as a post; Avatar, Avatar group and Button in place of local copies; the tree walks
 * live in core/social.ts with their own tests; motion tokens and the shared reduced-motion hook; a heading level prop.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, type Transition } from "motion/react";
import { Check, ChevronRight, CornerDownRight, RotateCcw, X } from "lucide-react";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { useControllableState } from "../../../../core/state.js";
import { socialReplyParent, socialSplitMentions, socialTreeCount, socialTreeFind, socialTreeMap } from "../../../../core/social.js";
import { Button } from "../actions/button.js";
import { IconButton } from "../actions/icon-button.js";
import { Avatar, AvatarGroup } from "./avatar.js";
import { MentionInput, type MentionInputActions, type MentionInputMention, type MentionInputValue } from "../text-entry/mention-input.js";
import { Reactions, type ReactionsEntry } from "../feedback/reactions.js";
import { REACTION_PICKER_OPTIONS, type ReactionPickerOption } from "../feedback/reaction-picker.js";

export interface CommentThreadAuthor {
  /** Unique key, e.g. "u-maya". */
  id: string;
  /** Full name, shown and used for @mentions, e.g. "Maya Chen". */
  name: string;
  /** Square photo URL; initials show without one. */
  avatar?: string;
}

export interface CommentThreadReaction {
  /** The reaction option's id, e.g. "love". */
  id: string;
  /** Ids of everyone who chose it, e.g. ["u-maya", "u-sam"]. */
  users: string[];
}

export interface CommentThreadComment {
  /** Unique key, e.g. "c-12". */
  id: string;
  /** Who wrote it. */
  author: CommentThreadAuthor;
  /** Plain text; "@Full Name" mentions of known people are highlighted, e.g. "Looks good, @Sam Ortiz". */
  body: string;
  /** When, as people read it, e.g. "2h" or "Sep 18". */
  createdAt: string;
  /** Shows "edited" after the time. */
  edited?: boolean;
  /** A deleted comment that still has replies keeps its place as a quiet placeholder. */
  deleted?: boolean;
  /** Reactions so far, in the order they were first added. */
  reactions?: CommentThreadReaction[];
  /** Replies, nested under this comment. */
  replies?: CommentThreadComment[];
}

/** What changed, for syncing to a server; `onCommentsChange` also gets the whole next tree. */
export type CommentThreadEvent =
  | { type: "reply"; comment: CommentThreadComment; parentId: string | null }
  | { type: "edit"; id: string; body: string }
  | { type: "delete"; id: string }
  | { type: "react"; id: string; reaction: string; added: boolean };

/** Every word the thread shows or announces; words with a count or a name are functions, for other plural rules. */
export interface CommentThreadLabels {
  /** Names the whole thread. */
  thread?: string;
  /** e.g. "3 comments". */
  commentCount?: (count: number) => string;
  /** e.g. "2 people". */
  peopleCount?: (count: number) => string;
  resolve?: string;
  /** The title of the resolved summary. */
  resolved?: string;
  reopen?: string;
  /** Shown when there are no comments. */
  empty?: string;
  reply?: string;
  edit?: string;
  delete?: string;
  cancel?: string;
  send?: string;
  /** Saves an edit. */
  save?: string;
  /** Names the edit field. */
  editComment?: string;
  /** After the time of an edited comment. */
  edited?: string;
  deleteConfirm?: string;
  /** The text of a deleted comment that still has replies. */
  deletedText?: string;
  /** e.g. "Replying to Maya Chen"; the name inside it is highlighted. */
  replyingTo?: (name: string) => string;
  cancelReply?: string;
  showReplies?: (count: number) => string;
  hideReplies?: string;
  addReaction?: string;
  /** Names a comment's reaction bar, e.g. "Reactions to Maya Chen's comment". */
  reactionsTo?: (name: string) => string;
}

const LABELS: Required<CommentThreadLabels> = {
  thread: "Comment thread",
  commentCount: (n) => `${n} ${n === 1 ? "comment" : "comments"}`,
  peopleCount: (n) => `${n} ${n === 1 ? "person" : "people"}`,
  resolve: "Resolve",
  resolved: "Resolved",
  reopen: "Reopen",
  empty: "No comments yet. Start the conversation below.",
  reply: "Reply",
  edit: "Edit",
  delete: "Delete",
  cancel: "Cancel",
  send: "Send",
  save: "Save",
  editComment: "Edit comment",
  edited: "edited",
  deleteConfirm: "Delete this comment?",
  deletedText: "This comment was deleted",
  replyingTo: (name) => `Replying to ${name}`,
  cancelReply: "Cancel reply",
  showReplies: (n) => `Show ${n} ${n === 1 ? "reply" : "replies"}`,
  hideReplies: "Hide replies",
  addReaction: "Add reaction",
  reactionsTo: (name) => `Reactions to ${name}’s comment`,
};

export interface CommentThreadProps extends Omit<ComponentProps<"section">, "children" | "title" | "defaultValue" | "onChange"> {
  /** The comments, oldest first, for controlled use. */
  comments?: CommentThreadComment[];
  /** The starting comments when uncontrolled. */
  defaultComments?: CommentThreadComment[];
  /** Called with the whole next tree and what changed, e.g. `(next, event) => sync(event)`. */
  onCommentsChange?: (next: CommentThreadComment[], event: CommentThreadEvent) => void;
  /** The person writing; they can edit and delete their own comments. */
  currentUser: CommentThreadAuthor;
  /** People offered after "@". Defaults to everyone in the thread. */
  people?: CommentThreadAuthor[];
  /** Controlled resolved state: the thread folds into one summary row. */
  resolved?: boolean;
  /** Starts resolved, uncontrolled. */
  defaultResolved?: boolean;
  /** Called when the thread is resolved or reopened. */
  onResolvedChange?: (resolved: boolean) => void;
  /** What the thread is about, shown as its heading, e.g. "Hero headline". */
  title?: ReactNode;
  /** The heading's level, to fit the page outline. */
  headingLevel?: 2 | 3 | 4;
  /** Reactions the picker offers. Defaults to Reaction picker's like, love, haha, fire and party. */
  reactions?: ReactionPickerOption[];
  /** The composer's placeholder, which also names it. */
  placeholder?: string;
  /** Replies deeper than this attach to the deepest allowed parent. */
  maxDepth?: number;
  /** The time shown on comments written now, e.g. "Just now". */
  nowLabel?: string;
  /** Words for other languages; leave out a key to keep its English default. */
  labels?: CommentThreadLabels;
}

const EMPTY: MentionInputValue = { text: "", mentions: [] };
const HEIGHT: Transition = springs.glide;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
let serial = 0;
const newId = () => `c-${Date.now().toString(36)}-${(serial++).toString(36)}`;

/** Everyone who wrote a comment that is still there, in order of first appearance. */
function authorsOf(list: readonly CommentThreadComment[], into = new Map<string, CommentThreadAuthor>()) {
  for (const comment of list) {
    if (!comment.deleted) into.set(comment.author.id, comment.author);
    authorsOf(comment.replies ?? [], into);
  }
  return into;
}

/** A stored body back into Mention input's value, so mentions stay tokens while editing. */
function toValue(text: string, people: readonly CommentThreadAuthor[]): MentionInputValue {
  const parts = socialSplitMentions(
    text,
    people.map((person) => person.name),
  );
  const mentions: MentionInputMention[] = [];
  let at = 0;
  parts.forEach((part, index) => {
    if (index % 2) {
      const person = people.find((entry) => `@${entry.name}` === part);
      if (person) mentions.push({ kind: "person", id: person.id, label: person.name, start: at, end: at + part.length });
    }
    at += part.length;
  });
  return { text, mentions };
}

/** Wraps the first `part` inside `text`, so a translated sentence keeps its highlighted name wherever it falls. */
function highlight(text: string, part: string): ReactNode {
  const at = part ? text.indexOf(part) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className="font-medium text-ink">{part}</span>
      {text.slice(at + part.length)}
    </>
  );
}

/** Follows its content's height exactly, except when `morphKey` changes: then it springs, so two faces morph. */
// The measured box is the inner one, so padding (room for focus rings and pill edges) goes there: padding on the
// outer box would come out of the height it is given and clip the content.
function AutoHeight({ children, reduce, morphKey, className = "", innerClassName = "" }: { children: ReactNode; reduce: boolean; morphKey: string; className?: string; innerClassName?: string }) {
  const inner = useRef<HTMLDivElement>(null);
  const height = useMotionValue(0);
  const [measured, setMeasured] = useState(false);
  const morphing = useRef(false);
  const lastKey = useRef(morphKey);
  useLayoutEffect(() => {
    if (lastKey.current === morphKey) return;
    lastKey.current = morphKey;
    morphing.current = true;
  }, [morphKey]);
  useLayoutEffect(() => {
    const node = inner.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    // The border box keeps subpixel line heights, so the frame never clips part of the last line.
    const observer = new ResizeObserver(([entry]) => {
      const next = entry?.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight;
      if (morphing.current && !reduce) {
        morphing.current = false;
        animate(height, next, HEIGHT);
        return;
      }
      if (height.isAnimating()) {
        animate(height, next, HEIGHT);
        return;
      }
      height.jump(next);
      setMeasured(true);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [height, reduce]);
  return (
    <motion.div className={`overflow-hidden ${className}`} style={{ height: measured ? height : "auto" }}>
      <div ref={inner} className={`relative ${innerClassName}`}>
        {children}
      </div>
    </motion.div>
  );
}

interface ComposerProps {
  people: CommentThreadAuthor[];
  initial?: string;
  placeholder: string;
  submitLabel: string;
  cancelLabel: string;
  autoFocus?: boolean;
  focusKey?: number;
  compact?: boolean;
  leading?: ReactNode;
  onSubmit: (body: string) => void;
  onCancel?: () => void;
}

/** Mention input with a send button. ⌘ or Ctrl + Enter sends; Escape cancels when there is something to cancel. */
function Composer({ people, initial = "", placeholder, submitLabel, cancelLabel, autoFocus, focusKey, compact, leading, onSubmit, onCancel }: ComposerProps) {
  const [value, setValue] = useState<MentionInputValue>(() => (initial ? toValue(initial, people) : EMPTY));
  const actions = useRef<MentionInputActions>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const body = value.text.trim();

  useEffect(() => {
    if (!autoFocus && !focusKey) return;
    const node = field.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    node.setSelectionRange(node.value.length, node.value.length);
  }, [autoFocus, focusKey]);

  const send = () => {
    if (!body || body === initial.trim()) return;
    onSubmit(body);
    setValue(EMPTY);
  };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      send();
      return;
    }
    // Escape first closes the suggestions, which the field handles itself.
    if (event.key === "Escape" && onCancel && event.currentTarget.getAttribute("aria-expanded") !== "true") {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    }
  };

  return (
    <div className={compact ? "mt-1 grid gap-2" : "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2.5 gap-y-2 min-[420px]:grid-cols-[auto_minmax(0,1fr)_auto]"}>
      {leading}
      <MentionInput
        ref={field}
        actionsRef={actions}
        aria-label={placeholder}
        placeholder={placeholder}
        people={people}
        value={value}
        onValueChange={setValue}
        minRows={1}
        maxRows={6}
        onKeyDown={onKeyDown}
      />
      <div className={`flex items-center gap-1 ${compact ? "justify-end" : "col-span-2 justify-end min-[420px]:col-span-1"}`}>
        {onCancel && (
          <Button variant="ghost" size={compact ? "sm" : "md"} onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
        <Button variant="primary" size={compact ? "sm" : "md"} disabled={!body || body === initial.trim()} onClick={send}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

type Ui = { editing: string | null; confirming: string | null; collapsed: Record<string, boolean> };

/**
 * A threaded discussion: replies nest under their comment on a rail and collapse to a row of faces, each comment takes
 * reactions, authors edit and delete their own comments in place, the composer completes @mentions, and resolving folds
 * the thread into one summary row that reopens it.
 */
export function CommentThread({
  comments,
  defaultComments = [],
  onCommentsChange,
  currentUser,
  people,
  resolved,
  defaultResolved = false,
  onResolvedChange,
  title,
  headingLevel = 3,
  reactions = REACTION_PICKER_OPTIONS,
  placeholder = "Reply, or @mention someone",
  maxDepth = 2,
  nowLabel = "Just now",
  labels,
  className = "",
  ref,
  ...rest
}: CommentThreadProps) {
  const cardSkin = useSkin("card", "raised");
  const t: Required<CommentThreadLabels> = { ...LABELS, ...Object.fromEntries(Object.entries(labels ?? {}).filter(([, value]) => value !== undefined)) };
  const reduce = useReduceMotion();
  const headingId = useId();
  const root = useRef<HTMLElement>(null);
  const [list, setList] = useControllableState(comments, defaultComments);
  const [isResolved, setIsResolved] = useControllableState(resolved, defaultResolved);
  const [ui, setUi] = useState<Ui>({ editing: null, confirming: null, collapsed: {} });
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [focusKey, setFocusKey] = useState(0);
  const Heading = `h${headingLevel}` as const;

  const mentionable = useMemo(() => people ?? [...authorsOf(list, new Map([[currentUser.id, currentUser]])).values()], [currentUser, list, people]);
  const total = socialTreeCount(list);
  const participants = useMemo(() => [...authorsOf(list).values()], [list]);

  const commit = (next: CommentThreadComment[], event: CommentThreadEvent) => {
    setList(next);
    onCommentsChange?.(next, event);
  };
  const resolve = (next: boolean) => {
    setIsResolved(next);
    onResolvedChange?.(next);
    setUi((current) => ({ ...current, editing: null, confirming: null }));
    setReplyTo(null);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(next ? "[data-reopen]" : "[data-resolve]")?.focus({ preventScroll: true }));
  };
  const addReply = (body: string) => {
    const comment: CommentThreadComment = { id: newId(), author: currentUser, body, createdAt: nowLabel, reactions: [] };
    const parentId = replyTo ? socialReplyParent(list, replyTo.id, maxDepth) : null;
    const next = parentId ? socialTreeMap(list, parentId, (parent) => ({ ...parent, replies: [...(parent.replies ?? []), comment] })) : [...list, comment];
    if (parentId) setUi((current) => ({ ...current, collapsed: { ...current.collapsed, [parentId]: false } }));
    commit(next, { type: "reply", comment, parentId });
    setReplyTo(null);
  };
  const edit = (id: string, body: string) => {
    commit(
      socialTreeMap(list, id, (comment) => ({ ...comment, body, edited: true })),
      { type: "edit", id, body },
    );
    setUi((current) => ({ ...current, editing: null }));
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-edit="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }));
  };
  const remove = (id: string) => {
    // Focus moves to the composer, which is always there, before the comment leaves.
    root.current?.querySelector<HTMLTextAreaElement>("[data-composer] textarea")?.focus({ preventScroll: true });
    commit(
      socialTreeMap(list, id, (comment) => (comment.replies?.length ? { ...comment, deleted: true, body: "", reactions: [] } : null)),
      { type: "delete", id },
    );
    setUi((current) => ({ ...current, confirming: null }));
    if (replyTo?.id === id) setReplyTo(null);
  };
  const react = (id: string, reaction: string, added: boolean) => {
    const target = socialTreeFind(list, id);
    if (!target) return;
    const existing = target.reactions?.find((entry) => entry.id === reaction);
    const users = (existing?.users ?? []).filter((user) => user !== currentUser.id);
    const nextUsers = added ? [...users, currentUser.id] : users;
    const nextReactions = existing
      ? (target.reactions ?? []).map((entry) => (entry.id === reaction ? { ...entry, users: nextUsers } : entry)).filter((entry) => entry.users.length > 0)
      : [...(target.reactions ?? []), { id: reaction, users: nextUsers }];
    commit(
      socialTreeMap(list, id, (comment) => ({ ...comment, reactions: nextReactions })),
      { type: "react", id, reaction, added },
    );
  };

  const grow = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0 } }, transition: { duration: 0 } }
    : {
        initial: { height: 0, opacity: 0 },
        animate: { height: "auto", opacity: 1 },
        exit: { height: 0, opacity: 0 },
        transition: { height: HEIGHT, opacity: { duration: durations.base, ease: easings.out } },
      };
  const swap = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0, transition: { duration: reduce ? 0 : durations.fast } },
    transition: { duration: reduce ? 0 : durations.base, ease: easings.out },
  };

  const renderComment = (comment: CommentThreadComment, depth: number): ReactNode => {
    const mine = comment.author.id === currentUser.id;
    const replies = comment.replies ?? [];
    const collapsed = !!ui.collapsed[comment.id];
    const editing = ui.editing === comment.id;
    const confirming = ui.confirming === comment.id;
    const entries: ReactionsEntry[] = (comment.reactions ?? []).filter((entry) => entry.users.length > 0).map((entry) => ({ id: entry.id, count: entry.users.length, reacted: entry.users.includes(currentUser.id) }));
    const repliers = [...authorsOf(replies).values()];
    return (
      <motion.li key={comment.id} className="overflow-clip [overflow-clip-margin:6px]" {...grow}>
        <article
          aria-label={comment.deleted ? t.deletedText : `${comment.author.name}, ${comment.createdAt}`}
          className="group/comment flex gap-2.5 rounded-nested p-2.5"
        >
          {comment.deleted ? <span aria-hidden className="size-6 shrink-0 rounded-full border border-dashed border-ink-faint" /> : <Avatar name={comment.author.name} src={comment.author.avatar} size="xs" aria-label="" className="mt-px" />}
          <div className="grid min-w-0 flex-1 gap-0.5">
            {comment.deleted ? (
              <p className="m-0 pt-0.5 text-body italic leading-5 text-ink-muted">{t.deletedText}</p>
            ) : (
              <>
                <header className="flex min-w-0 items-baseline gap-2">
                  <span className="truncate text-body font-medium leading-5 text-ink">{comment.author.name}</span>
                  <span className="shrink-0 text-caption leading-4 text-ink-muted">
                    {comment.createdAt}
                    {comment.edited && ` · ${t.edited}`}
                  </span>
                </header>
                {/* Editing swaps the body for a composer in place; the two cross-fade while the height springs. */}
                <AutoHeight reduce={reduce} morphKey={editing ? "edit" : confirming ? "confirm" : "view"} className="-m-1" innerClassName="p-1">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {editing ? (
                      <motion.div key="edit" {...swap}>
                        <Composer
                          people={mentionable}
                          initial={comment.body}
                          placeholder={t.editComment}
                          submitLabel={t.save}
                          cancelLabel={t.cancel}
                          autoFocus
                          compact
                          onSubmit={(body) => edit(comment.id, body)}
                          onCancel={() => {
                            setUi((current) => ({ ...current, editing: null }));
                            requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-edit="${CSS.escape(comment.id)}"]`)?.focus({ preventScroll: true }));
                          }}
                        />
                      </motion.div>
                    ) : (
                      <motion.div key="view" {...swap}>
                        <p className="m-0 whitespace-pre-wrap text-body leading-5 text-ink-muted [overflow-wrap:anywhere] [text-wrap:pretty]">
                          {socialSplitMentions(
                            comment.body,
                            mentionable.map((person) => person.name),
                          ).map((part, index) =>
                            index % 2 ? (
                              <span key={index} className="font-medium text-signal-ink">
                                {part}
                              </span>
                            ) : (
                              part
                            ),
                          )}
                        </p>
                        <div className="mt-1.5 flex min-h-7 flex-wrap items-center gap-x-2 gap-y-1">
                          <Reactions size="sm" options={reactions} value={entries} onValueChange={(_, change) => react(comment.id, change.id, change.reacted)} aria-label={t.reactionsTo(comment.author.name)} labels={{ add: t.addReaction }} />
                          <AnimatePresence mode="wait" initial={false}>
                            {confirming ? (
                              <motion.div
                                key="confirm"
                                role="group"
                                aria-label={t.deleteConfirm}
                                className="flex flex-wrap items-center gap-0.5"
                                initial={reduce ? { opacity: 0 } : { opacity: 0, x: 6 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.fast } }}
                                transition={{ duration: reduce ? 0 : durations.base, ease: easings.out }}
                                onKeyDown={(event) => {
                                  if (event.key !== "Escape") return;
                                  event.stopPropagation();
                                  setUi((current) => ({ ...current, confirming: null }));
                                  requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-delete="${CSS.escape(comment.id)}"]`)?.focus({ preventScroll: true }));
                                }}
                              >
                                <span className="me-1 text-caption leading-4 text-ink">{t.deleteConfirm}</span>
                                <Button variant="ghost" size="xs" onClick={() => setUi((current) => ({ ...current, confirming: null }))}>
                                  {t.cancel}
                                </Button>
                                <Button variant="destructive" size="xs" autoFocus onClick={() => remove(comment.id)}>
                                  {t.delete}
                                </Button>
                              </motion.div>
                            ) : (
                              /* Actions wait quietly and come forward on hover or focus; touch screens always show them. */
                              <motion.div
                                key="actions"
                                className="flex items-center gap-0.5 transition-opacity duration-150 pointer-fine:opacity-0 pointer-fine:group-focus-within/comment:opacity-100 pointer-fine:group-hover/comment:opacity-100 motion-reduce:transition-none"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.fast } }}
                                transition={{ duration: reduce ? 0 : durations.fast }}
                              >
                                <Button
                                  variant="ghost"
                                  size="xs"
                                  onClick={() => {
                                    setReplyTo({ id: comment.id, name: comment.author.name });
                                    setFocusKey((key) => key + 1);
                                  }}
                                >
                                  {t.reply}
                                </Button>
                                {mine && (
                                  <Button variant="ghost" size="xs" data-edit={comment.id} onClick={() => setUi((current) => ({ ...current, editing: comment.id, confirming: null }))}>
                                    {t.edit}
                                  </Button>
                                )}
                                {mine && (
                                  <Button variant="ghost" size="xs" data-delete={comment.id} onClick={() => setUi((current) => ({ ...current, confirming: comment.id, editing: null }))}>
                                    {t.delete}
                                  </Button>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </AutoHeight>
              </>
            )}

            {replies.length > 0 && (
              <button
                type="button"
                aria-expanded={!collapsed}
                onClick={() => setUi((current) => ({ ...current, collapsed: { ...current.collapsed, [comment.id]: !collapsed } }))}
                className={`-ms-1.5 mt-0.5 inline-flex h-7 w-fit items-center gap-1.5 rounded-full ps-1.5 pe-2 text-caption font-medium leading-4 text-ink-muted transition-colors duration-150 hover:bg-tint hover:text-ink ${focusRing}`}
              >
                <motion.span aria-hidden className="grid place-items-center" initial={false} animate={{ rotate: collapsed ? 0 : 90 }} transition={reduce ? { duration: 0 } : springs.snap}>
                  <ChevronRight className="size-3.5" strokeWidth={1.75} />
                </motion.span>
                {collapsed ? t.showReplies(socialTreeCount(replies)) : t.hideReplies}
                {collapsed && repliers.length > 0 && (
                  <span aria-hidden className="ps-1">
                    <AvatarGroup size="xs" max={3} people={repliers.map((person) => ({ name: person.name, src: person.avatar }))} />
                  </span>
                )}
              </button>
            )}
          </div>
        </article>

        <AnimatePresence initial={false}>
          {replies.length > 0 && !collapsed && (
            <motion.div key="replies" className="overflow-clip" {...grow}>
              {/* Replies hang from a quiet rail under their parent's avatar. */}
              <ul className="relative m-0 ms-[1.375rem] grid list-none p-0 ps-2 before:absolute before:bottom-4 before:start-0 before:top-0.5 before:w-px before:bg-line">
                <AnimatePresence initial={false}>{replies.map((reply) => renderComment(reply, depth + 1))}</AnimatePresence>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.li>
    );
  };

  const face = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0, transition: { duration: reduce ? 0 : durations.fast } },
    transition: { duration: reduce ? 0 : durations.base, ease: easings.out },
  };

  return (
    <section {...cardSkin?.host} aria-labelledby={title ? headingId : undefined} aria-label={title ? undefined : t.thread} {...rest} ref={useMergedRefs(root, ref)} className={`w-full min-w-0 rounded-panel bg-panel text-ink shadow-resting ${className}`}>
      {cardSkin?.layer}
      <AutoHeight reduce={reduce} morphKey={isResolved ? "resolved" : "thread"} className="rounded-[inherit]">
        <AnimatePresence mode="popLayout" initial={false}>
          {isResolved ? (
            <motion.div key="resolved" className="flex items-center gap-3 py-2.5 ps-3.5 pe-2.5" {...face}>
              <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-positive-wash text-positive-ink">
                <Check className="size-3.5" strokeWidth={2} />
              </span>
              <span className="grid min-w-0 flex-1">
                {title ? (
                  <Heading id={headingId} className="m-0 truncate text-body font-medium leading-5 text-ink">
                    {t.resolved} · <span className="font-normal text-ink-muted">{title}</span>
                  </Heading>
                ) : (
                  <span className="truncate text-body font-medium leading-5 text-ink">{t.resolved}</span>
                )}
                <span className="text-caption leading-4 tabular-nums text-ink-muted">
                  {t.commentCount(total)} · {t.peopleCount(participants.length)}
                </span>
              </span>
              {participants.length > 0 && (
                <span aria-hidden className="hidden min-[420px]:block">
                  <AvatarGroup size="xs" max={3} people={participants.map((person) => ({ name: person.name, src: person.avatar }))} />
                </span>
              )}
              <Button variant="outline" size="sm" data-reopen leadingIcon={<RotateCcw />} onClick={() => resolve(false)}>
                {t.reopen}
              </Button>
            </motion.div>
          ) : (
            <motion.div key="thread" className="grid" {...face}>
              <header className="flex items-center justify-between gap-3 pb-2 ps-[1.125rem] pe-3 pt-3">
                <div className="grid min-w-0">
                  {title && (
                    <Heading id={headingId} className="m-0 truncate text-body font-medium leading-5 text-ink">
                      {title}
                    </Heading>
                  )}
                  <span className="text-caption leading-4 tabular-nums text-ink-muted">{t.commentCount(total)}</span>
                </div>
                <Button variant="outline" size="sm" data-resolve disabled={!total} leadingIcon={<Check className="text-positive-ink" />} onClick={() => resolve(true)}>
                  {t.resolve}
                </Button>
              </header>

              {list.length > 0 ? (
                <ul className="m-0 grid list-none px-2 py-0">
                  <AnimatePresence initial={false}>{list.map((comment) => renderComment(comment, 0))}</AnimatePresence>
                </ul>
              ) : (
                <p className="m-0 px-[1.125rem] pb-4 pt-2 text-body leading-5 text-ink-muted">{t.empty}</p>
              )}

              <div data-composer className="mt-1 grid border-t border-line-soft px-3 pb-3 pt-2.5">
                <AnimatePresence initial={false}>
                  {replyTo && (
                    <motion.div key="replying" className="overflow-clip" {...grow}>
                      <span className="flex items-center gap-1.5 pb-2 ps-0.5 text-caption leading-4 text-ink-muted min-[420px]:ps-[2.125rem]">
                        <CornerDownRight className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
                        <span className="min-w-0 truncate">{highlight(t.replyingTo(replyTo.name), replyTo.name)}</span>
                        <IconButton variant="ghost" size="xs" aria-label={t.cancelReply} onClick={() => setReplyTo(null)}>
                          <X />
                        </IconButton>
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
                <Composer
                  people={mentionable}
                  placeholder={placeholder}
                  submitLabel={t.send}
                  cancelLabel={t.cancel}
                  focusKey={focusKey}
                  onSubmit={addReply}
                  onCancel={replyTo ? () => setReplyTo(null) : undefined}
                  leading={<Avatar name={currentUser.name} src={currentUser.avatar} size="xs" aria-label="" className="mt-2" />}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </AutoHeight>
    </section>
  );
}
