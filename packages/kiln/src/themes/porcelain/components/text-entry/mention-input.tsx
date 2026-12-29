/*!
 * Kiln · Porcelain · Mention input
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/mention-input/mention-input.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module, Kiln's Avatar, Kiln's motion tokens and reduced-motion
 * hook, the suggestions positioned at the caret with Floating UI and mounted through the layer host, a label and hint,
 * a value / defaultValue / onValueChange pair, ref as a prop with the actions on `actionsRef`, `mentionInputParse` to read
 * stored text back, the height following the text without a spring, and the helpers renamed after the component.
 */
"use client";

import { useSkin } from "../../../../core/skin.js";
import {
  useCallback,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
  type UIEvent,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { autoUpdate, flip, FloatingPortal, offset, shift, useFloating, useFloatingNodeId } from "@floating-ui/react";
import { Hash } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, springs } from "../../../../core/motion.js";
import { useLayerHost } from "../../../../core/layer.js";
import { fillLabel } from "../../../../core/controls.js";
import { formatNumber } from "../../../../core/dates.js";
import { Avatar } from "../data-display/avatar.js";

export type MentionInputKind = "person" | "channel";

export interface MentionInputPerson {
  id: string;
  name: string;
  /** One short line under the name, e.g. "Design lead". */
  role?: string;
  /** Portrait URL. Initials show when it is missing. */
  avatar?: string;
}

export interface MentionInputChannel {
  id: string;
  name: string;
  /** One short line under the name, e.g. "Release planning". */
  description?: string;
  /** Member count shown at the end of the row, e.g. 42. */
  members?: number;
}

/** A mention inside `text`. `start` and `end` are character offsets; the text between them is `@label` or `#label`. */
export interface MentionInputMention {
  kind: MentionInputKind;
  id: string;
  label: string;
  start: number;
  end: number;
}

export interface MentionInputValue {
  text: string;
  mentions: MentionInputMention[];
}

export interface MentionInputActions {
  focus: () => void;
  /** Inserts text at the caret, as if typed. */
  insert: (text: string) => void;
  /** Types `@` or `#` at the caret so the suggestions open, adding a space first when needed. */
  openSuggestions: (kind: MentionInputKind) => void;
  clear: () => void;
}

/** Every word MentionInput writes itself. `{query}` is filled in. */
export interface MentionInputLabels {
  /** "People": the list of people. */
  people: string;
  /** "Channels": the list of channels. */
  channels: string;
  /** "3 people. Up and down to choose, Enter to insert.": announced while people are suggested. */
  peopleFound: (count: number) => string;
  /** "3 channels. Up and down to choose, Enter to insert.": announced while channels are suggested. */
  channelsFound: (count: number) => string;
  /** "No matches": announced when nothing matches. */
  noMatches: string;
  /** "No people match “{query}”": shown when no person matches. */
  noPeople: string;
  /** "No channels match “{query}”": shown when no channel matches. */
  noChannels: string;
}

const DEFAULT_LABELS: MentionInputLabels = {
  people: "People",
  channels: "Channels",
  peopleFound: (n) => `${n} ${n === 1 ? "person" : "people"}. Up and down to choose, Enter to insert.`,
  channelsFound: (n) => `${n} ${n === 1 ? "channel" : "channels"}. Up and down to choose, Enter to insert.`,
  noMatches: "No matches",
  noPeople: "No people match “{query}”",
  noChannels: "No channels match “{query}”",
};

type NativeTextarea = Omit<ComponentProps<"textarea">, "value" | "defaultValue" | "onChange" | "rows" | "children" | "onSubmit">;

export interface MentionInputProps extends NativeTextarea {
  /** The visible label, e.g. "Comment". Without one, pass `aria-label`. */
  label?: ReactNode;
  /** Helper text under the field, e.g. "Type @ to mention a teammate." */
  hint?: ReactNode;
  /** The text and its mentions. */
  value?: MentionInputValue;
  /** The starting text when uncontrolled, e.g. { text: "", mentions: [] }. */
  defaultValue?: MentionInputValue;
  /** Called on every edit with the text and the mentions it holds. */
  onValueChange?: (value: MentionInputValue) => void;
  /** People offered after `@`. Leave it out to turn person mentions off. */
  people?: MentionInputPerson[];
  /** Channels offered after `#`. Leave it out to turn channel mentions off. */
  channels?: MentionInputChannel[];
  /** Called when a suggestion becomes a mention, e.g. to notify that person. */
  onMentionAdd?: (mention: MentionInputMention) => void;
  /** With `submitOnEnter`, Enter calls this and Shift+Enter adds a line. */
  onSubmit?: (value: MentionInputValue) => void;
  /** Enter submits instead of adding a line, as in a chat composer. */
  submitOnEnter?: boolean;
  /** Rows shown when empty. 2 by default. */
  minRows?: number;
  /** The field grows to this many rows, then scrolls. 8 by default. */
  maxRows?: number;
  /** Preferred side of the caret for the suggestions; they flip to the other side when there is no room there. */
  side?: "top" | "bottom";
  /** The longest suggestion list, e.g. 6. */
  maxSuggestions?: number;
  /** Imperative actions: focus, insert, openSuggestions and clear, e.g. for an "@" button in a toolbar. */
  actionsRef?: Ref<MentionInputActions>;
  /** Every word the field writes itself, e.g. `{ people: "Personnes", noMatches: "Aucun résultat" }`. */
  labels?: Partial<MentionInputLabels>;
  /** The language channel member counts are written in, e.g. "ar-EG" (default "en-US"). */
  locale?: string;
  /** Classes for the wrapper. */
  className?: string;
}

type Suggestion = { kind: "person"; item: MentionInputPerson } | { kind: "channel"; item: MentionInputChannel };
type Trigger = { kind: MentionInputKind; start: number; query: string };

const EMPTY: MentionInputValue = { text: "", mentions: [] };
const SYMBOL: Record<MentionInputKind, string> = { person: "@", channel: "#" };
const LINE = 24;
const PAD_Y = 8;

const tokenText = (kind: MentionInputKind, label: string) => `${SYMBOL[kind]}${label}`;

/** Turns a value into storage-friendly text: `<@id>` for people and `<#id>` for channels by default. */
export function mentionInputSerialize(value: MentionInputValue, format: (mention: MentionInputMention) => string = (m) => `<${SYMBOL[m.kind]}${m.id}>`) {
  let out = "";
  let at = 0;
  for (const mention of [...value.mentions].sort((a, b) => a.start - b.start)) {
    out += value.text.slice(at, mention.start) + format(mention);
    at = mention.end;
  }
  return out + value.text.slice(at);
}

/** Reads text stored by `mentionInputSerialize` back into a value. Ids it cannot find stay as written. */
export function mentionInputParse(stored: string, sources: { people?: MentionInputPerson[]; channels?: MentionInputChannel[] }): MentionInputValue {
  let text = "";
  let at = 0;
  const mentions: MentionInputMention[] = [];
  for (const match of stored.matchAll(/<([@#])([^<>\s]+)>/g)) {
    const kind: MentionInputKind = match[1] === "@" ? "person" : "channel";
    const item = (kind === "person" ? sources.people : sources.channels)?.find((entry) => entry.id === match[2]);
    text += stored.slice(at, match.index);
    at = match.index + match[0].length;
    if (!item) {
      text += match[0];
      continue;
    }
    const token = tokenText(kind, item.name);
    mentions.push({ kind, id: item.id, label: item.name, start: text.length, end: text.length + token.length });
    text += token;
  }
  return { text: text + stored.slice(at), mentions };
}

/** Moves mentions along with an edit and drops any the edit touched. `hint` is the caret before the edit, which settles repeated characters. */
function reconcile(previous: MentionInputValue, text: string, hint: number): MentionInputMention[] {
  const a = previous.text;
  let prefix = 0;
  const maxPrefix = Math.min(a.length, text.length, Math.max(0, hint));
  while (prefix < maxPrefix && a[prefix] === text[prefix]) prefix++;
  let suffix = 0;
  while (suffix < a.length - prefix && suffix < text.length - prefix && a[a.length - 1 - suffix] === text[text.length - 1 - suffix]) suffix++;
  const oldEnd = a.length - suffix;
  const delta = text.length - a.length;
  return previous.mentions
    .flatMap((mention) => {
      if (mention.end <= prefix) return [mention];
      if (mention.start >= oldEnd) return [{ ...mention, start: mention.start + delta, end: mention.end + delta }];
      return [];
    })
    .filter((mention) => text.slice(mention.start, mention.end) === tokenText(mention.kind, mention.label));
}

function findTrigger(text: string, caret: number, mentions: MentionInputMention[], kinds: Record<MentionInputKind, boolean>): Trigger | null {
  for (let index = caret - 1; index >= 0 && index >= caret - 48; index--) {
    const char = text[index];
    if (char === "\n") return null;
    if (char !== "@" && char !== "#") continue;
    const kind: MentionInputKind = char === "@" ? "person" : "channel";
    if (!kinds[kind]) return null;
    if (index > 0 && !/[\s([{"']/.test(text[index - 1]!)) return null;
    if (mentions.some((mention) => index >= mention.start && index < mention.end)) return null;
    const query = text.slice(index + 1, caret);
    const shape = kind === "person" ? /^[^\s@#]*( [^\s@#]*)?$/ : /^[^\s@#]*$/;
    return shape.test(query) ? { kind, start: index, query } : null;
  }
  return null;
}

function rank(label: string, extra: string, query: string) {
  const name = label.toLowerCase();
  if (!query) return 1;
  if (name.startsWith(query)) return 4;
  if (name.split(/[\s\-_.]+/).some((word) => word.startsWith(query))) return 3;
  if (name.includes(query)) return 2;
  return extra.toLowerCase().includes(query) ? 1 : 0;
}

/** The matched part of a name reads in full contrast; the rest stays quieter. */
function Highlight({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent text-ink">{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

// The mirror and the textarea share every metric, so tokens sit exactly under their characters.
const metrics = "m-0 w-full border-0 px-3 py-2 text-body leading-6 whitespace-pre-wrap break-words [overflow-wrap:break-word] [tab-size:4]";

export function MentionInput({
  label,
  hint,
  value: valueProp,
  defaultValue,
  onValueChange,
  people,
  channels,
  onMentionAdd,
  onSubmit,
  submitOnEnter = false,
  placeholder,
  minRows = 2,
  maxRows = 8,
  side = "bottom",
  maxSuggestions = 6,
  disabled,
  id,
  actionsRef,
  labels,
  locale = "en-US",
  ref,
  className = "",
  "aria-describedby": describedBy,
  onFocus,
  onBlur,
  onKeyDown: onKeyDownProp,
  ...rest
}: MentionInputProps) {
  const fieldSkin = useSkin("field", "control");
  const menuSkin = useSkin("menu", "float");
  const text = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const uid = useId();
  const areaId = id ?? `${uid}-field`;
  const listId = `${uid}-list`;
  const hintId = `${uid}-hint`;
  const [inner, setInner] = useState<MentionInputValue>(defaultValue ?? EMPTY);
  const value = valueProp ?? inner;
  // The latest value, read by handlers that run between an edit and the next render.
  const live = useRef(value);
  useLayoutEffect(() => {
    live.current = value;
  });

  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const lastCaret = useRef(0);
  const pending = useRef<MentionInputMention | null>(null);
  const caretAfter = useRef<number | null>(null);

  const [caret, setCaret] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState<number | null>(null);
  const [active, setActive] = useState(0);

  const setArea = useCallback(
    (node: HTMLTextAreaElement | null) => {
      areaRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const commit = useCallback(
    (next: MentionInputValue) => {
      live.current = next;
      if (valueProp === undefined) setInner(next);
      onValueChange?.(next);
    },
    [onValueChange, valueProp],
  );

  const kinds = useMemo(() => ({ person: !!people?.length, channel: !!channels?.length }), [channels, people]);
  const trigger = useMemo(() => (caret === null ? null : findTrigger(value.text, caret, value.mentions, kinds)), [caret, kinds, value.mentions, value.text]);

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!trigger) return [];
    const query = trigger.query.toLowerCase().trim();
    const scored: { entry: Suggestion; score: number }[] =
      trigger.kind === "person"
        ? (people ?? []).map((item) => ({ entry: { kind: "person" as const, item }, score: rank(item.name, item.role ?? "", query) }))
        : (channels ?? []).map((item) => ({ entry: { kind: "channel" as const, item }, score: rank(item.name, item.description ?? "", query) }));
    return scored
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxSuggestions)
      .map((entry) => entry.entry);
  }, [channels, maxSuggestions, people, trigger]);

  // A sentence that simply continues after an unmatched name closes the list instead of showing an empty state.
  const open = focused && !disabled && !!trigger && trigger.start !== dismissed && (suggestions.length > 0 || !trigger.query.includes(" "));
  const activeIndex = Math.min(active, Math.max(0, suggestions.length - 1));
  const queryKey = trigger ? `${trigger.start}:${trigger.query}` : "";
  const [lastQueryKey, setLastQueryKey] = useState(queryKey);
  if (lastQueryKey !== queryKey) {
    setLastQueryKey(queryKey);
    setActive(0);
  }
  if (dismissed !== null && trigger?.start !== dismissed) setDismissed(null);

  /* The caret never rests inside a token: arrow keys hop over it, a click lands on the nearest edge. */
  const onSelect = () => {
    const area = areaRef.current;
    if (!area) return;
    let start = area.selectionStart;
    let end = area.selectionEnd;
    const collapsed = start === end;
    for (const mention of live.current.mentions) {
      if (collapsed && start > mention.start && start < mention.end) {
        const stepped = Math.abs(start - lastCaret.current) === 1;
        const forward = start > lastCaret.current;
        start = end = stepped ? (forward ? mention.end : mention.start) : start - mention.start < mention.end - start ? mention.start : mention.end;
      } else if (!collapsed) {
        if (start > mention.start && start < mention.end) start = mention.start;
        if (end > mention.start && end < mention.end) end = mention.end;
      }
    }
    if (start !== area.selectionStart || end !== area.selectionEnd) area.setSelectionRange(start, end, area.selectionDirection);
    lastCaret.current = area.selectionStart;
    setCaret(collapsed ? start : null);
  };

  const finishEdit = (text: string, hintAt: number) => {
    const mentions = reconcile(live.current, text, hintAt);
    const added = pending.current;
    pending.current = null;
    const kept = added && text.slice(added.start, added.end) === tokenText(added.kind, added.label);
    if (kept) mentions.push(added);
    mentions.sort((a, b) => a.start - b.start);
    commit({ text, mentions });
    if (kept) onMentionAdd?.(added);
  };

  const onInput = (event: ChangeEvent<HTMLTextAreaElement>) => {
    finishEdit(event.target.value, lastCaret.current);
    lastCaret.current = event.target.selectionStart;
    setCaret(event.target.selectionStart === event.target.selectionEnd ? event.target.selectionStart : null);
  };

  /** Types through the browser so the change joins the native undo stack; falls back to a direct edit where that is not supported. */
  const typeText = (text: string, from?: number, to?: number) => {
    const area = areaRef.current;
    if (!area) return;
    area.focus({ preventScroll: true });
    if (from !== undefined) area.setSelectionRange(from, to ?? from);
    lastCaret.current = area.selectionStart;
    let typed = false;
    try {
      typed = typeof document.execCommand === "function" && document.execCommand("insertText", false, text);
    } catch {
      typed = false;
    }
    if (typed) return;
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const current = live.current;
    caretAfter.current = start + text.length;
    finishEdit(current.text.slice(0, start) + text + current.text.slice(end), start);
  };
  // A direct edit re-renders the textarea with the new text; the caret lands after the insert once it has.
  useLayoutEffect(() => {
    const area = areaRef.current;
    const at = caretAfter.current;
    if (!area || at === null) return;
    caretAfter.current = null;
    area.setSelectionRange(at, at);
    lastCaret.current = at;
    setCaret(at);
  }, [value.text]);

  const choose = (suggestion: Suggestion | undefined) => {
    if (!suggestion || !trigger || caret === null) return;
    const name = suggestion.item.name;
    const token = tokenText(suggestion.kind, name);
    pending.current = { kind: suggestion.kind, id: suggestion.item.id, label: name, start: trigger.start, end: trigger.start + token.length };
    const after = value.text[caret];
    typeText(after === undefined || !/\s/.test(after) ? `${token} ` : token, trigger.start, caret);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDownProp?.(event);
    if (event.defaultPrevented) return;
    const area = event.currentTarget;
    lastCaret.current = area.selectionStart;
    const composing = event.nativeEvent.isComposing;
    if (open && !composing) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (suggestions.length) setActive((activeIndex + (event.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length);
        return;
      }
      if ((event.key === "Home" || event.key === "End") && suggestions.length && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        setActive(event.key === "Home" ? 0 : suggestions.length - 1);
        return;
      }
      if ((event.key === "Enter" || event.key === "Tab") && suggestions.length && !event.shiftKey) {
        event.preventDefault();
        choose(suggestions[activeIndex]);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setDismissed(trigger?.start ?? null);
        return;
      }
    }
    const start = area.selectionStart;
    const end = area.selectionEnd;
    if (start === end && !event.metaKey && (event.key === "Backspace" || event.key === "Delete")) {
      // Select the whole token and let the native delete run, so one keystroke removes it and undo restores it.
      const hit = live.current.mentions.find((m) => (event.key === "Backspace" ? start > m.start && start <= m.end : start >= m.start && start < m.end));
      if (hit) area.setSelectionRange(hit.start, hit.end);
      return;
    }
    if (event.key === "Enter" && submitOnEnter && !event.shiftKey && !composing) {
      event.preventDefault();
      if (live.current.text.trim()) onSubmit?.(live.current);
    }
  };

  useImperativeHandle(
    actionsRef,
    () => ({
      focus: () => areaRef.current?.focus(),
      insert: (text) => typeText(text),
      openSuggestions: (kind) => {
        const area = areaRef.current;
        if (!area) return;
        const inside = document.activeElement === area;
        const at = inside ? area.selectionStart : live.current.text.length;
        const before = live.current.text[at - 1];
        setDismissed(null);
        typeText(`${before && !/\s/.test(before) ? " " : ""}${SYMBOL[kind]}`, at, inside ? area.selectionEnd : at);
      },
      clear: () => {
        commit(EMPTY);
        setCaret(0);
      },
    }),
    // typeText reads refs only; commit carries the props it needs.
    [commit],
  );

  /* The suggestions hang from the trigger character, measured from a marker in the mirrored text. */
  // A node in the tree of the layer around it (core/layer-tree.tsx), so a popover holding this one counts it as inside.
  const layerNode = useFloatingNodeId();
  const { refs, floatingStyles, placement, update } = useFloating({
    nodeId: layerNode,
    open,
    placement: side === "top" ? "top-start" : "bottom-start",
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });
  useLayoutEffect(() => {
    if (!open) return;
    refs.setPositionReference({
      getBoundingClientRect: () => {
        const marker = backdropRef.current?.querySelector<HTMLElement>("[data-anchor]");
        return (marker ?? areaRef.current)?.getBoundingClientRect() ?? new DOMRect();
      },
      contextElement: areaRef.current ?? undefined,
    });
    update();
  }, [open, refs, update, trigger?.start, value.text]);
  const host = useLayerHost(areaRef, open);
  const above = placement.startsWith("top");

  const onScroll = (event: UIEvent<HTMLTextAreaElement>) => {
    const backdrop = backdropRef.current;
    if (backdrop) backdrop.style.transform = `translateY(${-event.currentTarget.scrollTop}px)`;
    if (open) update();
  };

  /* The mirror: the same text as the textarea, tokens drawn in place, and a marker at the open trigger. */
  const mirror = useMemo(() => {
    const parts: ReactNode[] = [];
    const markAt = open && trigger ? trigger.start : -1;
    let at = 0;
    const pushText = (from: number, to: number) => {
      if (markAt >= from && markAt < to) parts.push(value.text.slice(from, markAt), <span key="anchor" data-anchor="" />, value.text.slice(markAt, to));
      else parts.push(value.text.slice(from, to));
    };
    for (const mention of value.mentions) {
      pushText(at, mention.start);
      parts.push(
        <span
          key={`${mention.start}-${mention.id}`}
          data-kind={mention.kind}
          className={`-mx-[3px] rounded-mini px-[3px] py-px [box-decoration-break:clone] [-webkit-box-decoration-break:clone] ${
            mention.kind === "person" ? "bg-signal-wash text-signal-ink" : "bg-ink/7 text-ink"
          }`}
        >
          {value.text.slice(mention.start, mention.end)}
        </span>,
      );
      at = mention.end;
    }
    pushText(at, value.text.length);
    return parts;
  }, [open, trigger, value.mentions, value.text]);

  const optionId = (index: number) => `${uid}-option-${index}`;
  const countLabel = open ? (suggestions.length ? (trigger?.kind === "person" ? text.peopleFound : text.channelsFound)(suggestions.length) : text.noMatches) : "";
  const popIn = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: above ? 4 : -4 };
  const glide = reduce ? { duration: 0 } : springs.glide;
  const described = [hint ? hintId : null, describedBy].filter(Boolean).join(" ") || undefined;

  // Disabled dims the field and its label, not the hint under it.
  const dim = disabled ? "opacity-50" : "";
  return (
    <div className={`flex w-full min-w-0 flex-col ${className}`}>
      {label && (
        <label htmlFor={areaId} className={`mb-1.5 w-fit text-body font-medium leading-5 text-ink ${dim}`}>
          {label}
        </label>
      )}
      <div
        {...fieldSkin?.host}
        style={{ minHeight: LINE * minRows + PAD_Y * 2, maxHeight: LINE * Math.max(minRows, maxRows) + PAD_Y * 2 }}
        className={`relative overflow-hidden rounded-control bg-panel shadow-control transition-[background-color,box-shadow] duration-150 has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-signal has-[textarea:focus-visible]:ring-offset-2 has-[textarea:focus-visible]:ring-offset-page ${
          disabled ? `bg-inset ${dim}` : "hover:not-focus-within:bg-inset"
        }`}
      >
        {fieldSkin?.layer}
        <div ref={backdropRef} aria-hidden className={`${metrics} pointer-events-none text-ink`} style={{ minHeight: LINE * minRows + PAD_Y * 2 }}>
          {mirror}
          {"​"}
        </div>
        <textarea
          {...rest}
          ref={setArea}
          id={areaId}
          value={value.text}
          placeholder={placeholder}
          disabled={disabled}
          rows={minRows}
          spellCheck
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open && suggestions.length ? listId : undefined}
          aria-activedescendant={open && suggestions.length ? optionId(activeIndex) : undefined}
          aria-describedby={described}
          onChange={onInput}
          onSelect={onSelect}
          onKeyDown={onKeyDown}
          onScroll={onScroll}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            setCaret(null);
            onBlur?.(event);
          }}
          className={`${metrics} absolute inset-0 block h-full resize-none overflow-y-auto bg-transparent text-transparent caret-ink outline-none [-webkit-text-fill-color:transparent] [scrollbar-width:none] selection:bg-signal/25 placeholder:text-ink-faint placeholder:[-webkit-text-fill-color:var(--kiln-ink-faint)] disabled:cursor-not-allowed [&::-webkit-scrollbar]:hidden`}
        />
      </div>
      {hint && (
        <p id={hintId} className="pt-1.5 text-label leading-5 text-ink-muted">
          {hint}
        </p>
      )}
      <span className="sr-only" aria-live="polite">
        {countLabel}
      </span>
      {host.root && (
        <FloatingPortal root={host.root}>
          <AnimatePresence>
            {open && (
              <div key="suggestions" ref={refs.setFloating} style={floatingStyles} className={`z-50 w-[272px] max-w-[calc(100vw-16px)] ${host.dark ? "dark" : ""}`}>
                <motion.div
                  {...menuSkin?.host}
                  initial={popIn}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ ...popIn, transition: reduce ? { duration: 0 } : { duration: durations.fast } }}
                  transition={reduce ? { duration: durations.fast } : springs.snap}
                  style={{ transformOrigin: above ? "14px 100%" : "14px 0" }}
                  // Keeps focus in the field while the pointer picks a suggestion.
                  onMouseDown={(event) => event.preventDefault()}
                  className="overflow-hidden rounded-menu bg-panel p-2 text-ink shadow-floating dark:bg-float"
                >
                  {menuSkin?.layer}
                  {suggestions.length ? (
                    <ul id={listId} role="listbox" aria-label={trigger?.kind === "person" ? text.people : text.channels} className="m-0 grid list-none gap-0.5 p-0">
                      {suggestions.map((suggestion, index) => {
                        const on = index === activeIndex;
                        return (
                          <li
                            key={`${suggestion.kind}-${suggestion.item.id}`}
                            id={optionId(index)}
                            role="option"
                            aria-selected={on}
                            onPointerMove={() => {
                              if (!on) setActive(index);
                            }}
                            onClick={() => choose(suggestion)}
                            className="relative flex min-h-9 cursor-pointer items-center gap-2 rounded-[max(0px,calc(var(--kiln-radius-menu)-0.5rem))] px-2 py-1.5"
                          >
                            {on && <motion.span layoutId={`${uid}-highlight`} transition={glide} aria-hidden className="absolute inset-0 rounded-[inherit] bg-ink/5" />}
                            <span aria-hidden className="relative flex shrink-0">
                              {suggestion.kind === "person" ? (
                                <Avatar size="xs" name={suggestion.item.name} src={suggestion.item.avatar} />
                              ) : (
                                <span className="grid size-6 place-items-center text-ink-muted">
                                  <Hash className="size-4" strokeWidth={1.75} />
                                </span>
                              )}
                            </span>
                            <span className="relative grid min-w-0 flex-1">
                              <span className={`truncate text-body font-medium leading-5 ${on ? "text-ink" : "text-ink-muted"}`}>
                                <Highlight text={suggestion.item.name} query={trigger?.query.trim() ?? ""} />
                              </span>
                              {(suggestion.kind === "person" ? suggestion.item.role : suggestion.item.description) && (
                                <span className="truncate text-caption leading-4 text-ink-muted">
                                  {suggestion.kind === "person" ? suggestion.item.role : suggestion.item.description}
                                </span>
                              )}
                            </span>
                            {suggestion.kind === "channel" && suggestion.item.members !== undefined && (
                              <span className="relative shrink-0 text-caption tabular-nums text-ink-muted">{formatNumber(suggestion.item.members, locale)}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="m-0 px-2.5 py-2 text-body leading-5 text-ink-muted">
                      {fillLabel(trigger?.kind === "person" ? text.noPeople : text.noChannels, { query: trigger?.query ?? "" })}
                    </p>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </FloatingPortal>
      )}
    </div>
  );
}
