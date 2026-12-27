/*!
 * Kiln · Porcelain · Shortcut recorder
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/shortcut-recorder/shortcut-recorder.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of the CSS module, Kiln's Kbd and Icon button, Kiln's motion tokens and
 * reduced-motion hook, a `reserved` list that blocks browser and system combinations (bindings already in use still ask),
 * Shift+Tab leaves while recording, the helpers renamed after the component, and form props (it posts the shortcut under
 * `name`). The cheatsheet (ShortcutList) is not ported.
 */
"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentProps, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, springs } from "../../../../core/motion.js";
import { Kbd } from "../data-display/kbd.js";
import { IconButton } from "../actions/icon-button.js";
import { FormValue, useFormReset } from "../../../../core/form-fields.js";
import { useMergedRefs } from "../../../../core/refs.js";
import { fillLabel } from "../../../../core/controls.js";

/* A shortcut is a string such as "mod+shift+k". `mod` is ⌘ on Apple platforms and Ctrl elsewhere, so one binding reads
   right everywhere. Keys come from the physical key where it matters, so ⌥K records as "alt+k", not "˚". */

export type ShortcutRecorderPlatform = "mac" | "other";

export interface ShortcutRecorderKey {
  /** What the key cap shows, e.g. "⌘" or "Ctrl". */
  label: string;
  /** The physical key, e.g. "meta" or "k". */
  id: string;
  /** What a screen reader says, e.g. "Command". */
  spoken: string;
}

export interface ShortcutRecorderBinding {
  /** The combination, e.g. "mod+k". */
  shortcut: string;
  /** What it does, e.g. "Open the command menu". */
  label: string;
}

const MODIFIER_ORDER = ["mod", "ctrl", "alt", "shift", "meta"] as const;
type Modifier = (typeof MODIFIER_ORDER)[number];
const isModifier = (part: string): part is Modifier => (MODIFIER_ORDER as readonly string[]).includes(part);

const CODE_KEYS: Record<string, string> = {
  Comma: ",", Period: ".", Slash: "/", Semicolon: ";", Quote: "'", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Minus: "-", Equal: "=", Backquote: "`",
  Space: "space", Enter: "enter", NumpadEnter: "enter", Escape: "escape", Backspace: "backspace", Delete: "delete", Tab: "tab",
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", Home: "home", End: "end", PageUp: "pageup", PageDown: "pagedown",
};
const MODIFIER_KEYS: Record<string, string> = { Meta: "meta", OS: "meta", Control: "ctrl", Alt: "alt", AltGraph: "alt", Shift: "shift" };

type KeyFields = Pick<KeyboardEvent, "key" | "code">;
type ChordFields = Pick<KeyboardEvent, "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">;

/** The physical key of an event: "k", "1", "enter", "meta"… or null for keys that never make a shortcut, such as Caps Lock. */
function keyId({ code, key }: KeyFields): string | null {
  if (MODIFIER_KEYS[key]) return MODIFIER_KEYS[key];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return code.slice(6);
  if (CODE_KEYS[code]) return CODE_KEYS[code];
  if (/^F\d{1,2}$/.test(key)) return key.toLowerCase();
  if (/^(CapsLock|Fn|Dead|Unidentified|Process)$/.test(key)) return null;
  return key.length === 1 ? key.toLowerCase() : null;
}

function splitShortcut(shortcut: string) {
  const parts = shortcut.toLowerCase().split("+").map((part) => part.trim()).filter(Boolean);
  const key = parts.filter((part) => !isModifier(part)).pop() ?? "";
  return { mods: new Set(parts.filter(isModifier)), key };
}

/** One spelling per combination, with the modifiers in a fixed order: on a Mac Command is `mod`, elsewhere Ctrl is. */
export function shortcutRecorderNormalize(shortcut: string, platform: ShortcutRecorderPlatform) {
  const { mods, key } = splitShortcut(shortcut);
  if (platform === "mac" && mods.delete("meta")) mods.add("mod");
  if (platform === "other" && mods.delete("ctrl")) mods.add("mod");
  return [...MODIFIER_ORDER.filter((mod) => mods.has(mod)), key].filter(Boolean).join("+");
}

/** Reads a keydown into a shortcut string such as "mod+shift+k", or null while only modifiers are down. */
export function shortcutRecorderFromEvent(event: ChordFields, platform: ShortcutRecorderPlatform) {
  const key = keyId(event);
  if (!key || ["meta", "ctrl", "alt", "shift"].includes(key)) return null;
  const mods: string[] = [];
  if (platform === "mac" ? event.metaKey : event.ctrlKey) mods.push("mod");
  if (platform === "mac" && event.ctrlKey) mods.push("ctrl");
  if (event.altKey) mods.push("alt");
  if (event.shiftKey) mods.push("shift");
  if (platform === "other" && event.metaKey) mods.push("meta");
  return shortcutRecorderNormalize([...mods, key].join("+"), platform);
}

/** True when a keydown is this shortcut: use it to run the action a recorded shortcut is bound to. */
export function shortcutRecorderMatches(event: ChordFields, shortcut: string, platform: ShortcutRecorderPlatform) {
  const pressed = shortcutRecorderFromEvent(event, platform);
  return !!pressed && pressed === shortcutRecorderNormalize(shortcut, platform);
}

/** The names of keys: what a cap shows where it is a word (`cap…`), and what screen readers say. */
export interface ShortcutRecorderKeyLabels {
  // Spoken
  /** "Control" */
  control: string;
  /** "Option": ⌥ on a Mac. */
  option: string;
  /** "Shift" */
  shift: string;
  /** "Command" */
  command: string;
  /** "Alt" */
  alt: string;
  /** "Windows": the Windows key. */
  windows: string;
  /** "Return": ↵ on a Mac. */
  return: string;
  /** "Delete": ⌫ on a Mac, and Del elsewhere. */
  delete: string;
  /** "Forward delete": ⌦ on a Mac. */
  forwardDelete: string;
  /** "Tab" */
  tab: string;
  /** "Escape" */
  escape: string;
  /** "Space" */
  space: string;
  /** "Enter" */
  enter: string;
  /** "Backspace" */
  backspace: string;
  /** "Up arrow" */
  up: string;
  /** "Down arrow" */
  down: string;
  /** "Left arrow" */
  left: string;
  /** "Right arrow" */
  right: string;
  /** "Home" */
  home: string;
  /** "End" */
  end: string;
  /** "Page up" */
  pageUp: string;
  /** "Page down" */
  pageDown: string;
  /** "Comma" */
  comma: string;
  /** "Period" */
  period: string;
  /** "Slash" */
  slash: string;
  /** "Semicolon" */
  semicolon: string;
  /** "Quote" */
  quote: string;
  /** "Left bracket" */
  leftBracket: string;
  /** "Right bracket" */
  rightBracket: string;
  /** "Backslash" */
  backslash: string;
  /** "Minus" */
  minus: string;
  /** "Equals" */
  equals: string;
  /** "Backtick" */
  backtick: string;

  // Shown on caps, away from a Mac unless noted
  /** "Ctrl" */
  capControl: string;
  /** "Alt" */
  capAlt: string;
  /** "Shift" */
  capShift: string;
  /** "Win" */
  capWindows: string;
  /** "Space" */
  capSpace: string;
  /** "Enter" */
  capEnter: string;
  /** "Esc" */
  capEscape: string;
  /** "esc": Escape's cap on a Mac. */
  capEscapeMac: string;
  /** "Backspace" */
  capBackspace: string;
  /** "Del" */
  capDelete: string;
  /** "Tab" */
  capTab: string;
  /** "Home" */
  capHome: string;
  /** "End" */
  capEnd: string;
  /** "PgUp" */
  capPageUp: string;
  /** "PgDn" */
  capPageDown: string;
}

const DEFAULT_KEY_LABELS: ShortcutRecorderKeyLabels = {
  control: "Control",
  option: "Option",
  shift: "Shift",
  command: "Command",
  alt: "Alt",
  windows: "Windows",
  return: "Return",
  delete: "Delete",
  forwardDelete: "Forward delete",
  tab: "Tab",
  escape: "Escape",
  space: "Space",
  enter: "Enter",
  backspace: "Backspace",
  up: "Up arrow",
  down: "Down arrow",
  left: "Left arrow",
  right: "Right arrow",
  home: "Home",
  end: "End",
  pageUp: "Page up",
  pageDown: "Page down",
  comma: "Comma",
  period: "Period",
  slash: "Slash",
  semicolon: "Semicolon",
  quote: "Quote",
  leftBracket: "Left bracket",
  rightBracket: "Right bracket",
  backslash: "Backslash",
  minus: "Minus",
  equals: "Equals",
  backtick: "Backtick",
  capControl: "Ctrl",
  capAlt: "Alt",
  capShift: "Shift",
  capWindows: "Win",
  capSpace: "Space",
  capEnter: "Enter",
  capEscape: "Esc",
  capEscapeMac: "esc",
  capBackspace: "Backspace",
  capDelete: "Del",
  capTab: "Tab",
  capHome: "Home",
  capEnd: "End",
  capPageUp: "PgUp",
  capPageDown: "PgDn",
};

const macKeys = (n: ShortcutRecorderKeyLabels): Record<string, [string, string]> => ({
  enter: ["↵", n.return],
  backspace: ["⌫", n.delete],
  delete: ["⌦", n.forwardDelete],
  tab: ["⇥", n.tab],
  escape: [n.capEscapeMac, n.escape],
});
const sharedKeys = (n: ShortcutRecorderKeyLabels): Record<string, [string, string]> => ({
  space: [n.capSpace, n.space], enter: [n.capEnter, n.enter], escape: [n.capEscape, n.escape], backspace: [n.capBackspace, n.backspace], delete: [n.capDelete, n.delete], tab: [n.capTab, n.tab],
  up: ["↑", n.up], down: ["↓", n.down], left: ["←", n.left], right: ["→", n.right], home: [n.capHome, n.home], end: [n.capEnd, n.end], pageup: [n.capPageUp, n.pageUp], pagedown: [n.capPageDown, n.pageDown],
  ",": [",", n.comma], ".": [".", n.period], "/": ["/", n.slash], ";": [";", n.semicolon], "'": ["'", n.quote], "[": ["[", n.leftBracket], "]": ["]", n.rightBracket], "\\": ["\\", n.backslash], "-": ["-", n.minus], "=": ["=", n.equals], "`": ["`", n.backtick],
});

/** Key caps for a shortcut in platform order: ⌃ ⌥ ⇧ ⌘ on a Mac, Ctrl Alt Shift Win elsewhere. `labels` replaces the keys' names. */
export function shortcutRecorderKeys(shortcut: string, platform: ShortcutRecorderPlatform, labels?: Partial<ShortcutRecorderKeyLabels>): ShortcutRecorderKey[] {
  const n = { ...DEFAULT_KEY_LABELS, ...labels };
  const { mods, key } = splitShortcut(shortcutRecorderNormalize(shortcut, platform));
  const keys: ShortcutRecorderKey[] = [];
  if (platform === "mac") {
    if (mods.has("ctrl")) keys.push({ label: "⌃", id: "ctrl", spoken: n.control });
    if (mods.has("alt")) keys.push({ label: "⌥", id: "alt", spoken: n.option });
    if (mods.has("shift")) keys.push({ label: "⇧", id: "shift", spoken: n.shift });
    if (mods.has("mod") || mods.has("meta")) keys.push({ label: "⌘", id: "meta", spoken: n.command });
  } else {
    if (mods.has("mod") || mods.has("ctrl")) keys.push({ label: n.capControl, id: "ctrl", spoken: n.control });
    if (mods.has("alt")) keys.push({ label: n.capAlt, id: "alt", spoken: n.alt });
    if (mods.has("shift")) keys.push({ label: n.capShift, id: "shift", spoken: n.shift });
    if (mods.has("meta")) keys.push({ label: n.capWindows, id: "meta", spoken: n.windows });
  }
  if (key) {
    const named = (platform === "mac" ? macKeys(n)[key] : undefined) ?? sharedKeys(n)[key];
    keys.push(named ? { label: named[0], id: key, spoken: named[1] } : { label: key.toUpperCase(), id: key, spoken: key.toUpperCase() });
  }
  return keys;
}

/** "⌘⇧K" on a Mac and "Ctrl+Shift+K" elsewhere, plus a spoken form ("Command Shift K") for screen readers. `labels` replaces the keys' names. */
export function shortcutRecorderFormat(shortcut: string, platform: ShortcutRecorderPlatform, labels?: Partial<ShortcutRecorderKeyLabels>) {
  const keys = shortcutRecorderKeys(shortcut, platform, labels);
  return { text: keys.map((k) => k.label).join(platform === "mac" ? "" : "+"), spoken: keys.map((k) => k.spoken).join(" ") };
}

/** The viewer's platform: "mac" on Apple devices, "other" elsewhere. Call it in the browser (it reads `navigator`). */
export function shortcutRecorderPlatform(): ShortcutRecorderPlatform {
  if (typeof navigator === "undefined") return "mac";
  const hint = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? navigator.userAgent;
  return /mac|iphone|ipad|ipod/i.test(hint) ? "mac" : "other";
}

/** Combinations the browser or the system keeps for itself. A recorder refuses them unless you pass your own `reserved`. */
export const shortcutRecorderReserved: ShortcutRecorderBinding[] = [
  { shortcut: "mod+w", label: "Close tab" },
  { shortcut: "mod+t", label: "New tab" },
  { shortcut: "mod+n", label: "New window" },
  { shortcut: "mod+q", label: "Quit" },
  { shortcut: "mod+l", label: "Address bar" },
  { shortcut: "mod+r", label: "Reload" },
  { shortcut: "mod+shift+t", label: "Reopen tab" },
  { shortcut: "mod+c", label: "Copy" },
  { shortcut: "mod+v", label: "Paste" },
  { shortcut: "mod+x", label: "Cut" },
  { shortcut: "mod+z", label: "Undo" },
  { shortcut: "mod+a", label: "Select all" },
];

/** Every word ShortcutRecorder writes itself, the keys' names included. `{shortcut}` and `{name}` are filled in. */
export interface ShortcutRecorderLabels extends ShortcutRecorderKeyLabels {
  // The field
  /** "Recording": the field's spoken value while it records. */
  recording: string;
  /** "Press keys": shown while it records, before a key is down. */
  pressKeys: string;
  /** "Esc to cancel, Backspace to clear": the hint while it records. */
  recordingHint: string;
  /** "Reset to {shortcut}": the reset button. */
  resetTo: string;
  /** "none": `{shortcut}` in `resetTo` when it resets to no shortcut. */
  none: string;
  /** "Clear shortcut": the clear button. */
  clear: string;

  // Refused and taken shortcuts
  /** "Include ⌘, ⌃ or ⌥": shown on a Mac when a shortcut has no modifier. */
  includeModifierMac: string;
  /** "Include Command, Control or Option": the same, as screen readers hear it. */
  includeModifierMacSpoken: string;
  /** "Include Ctrl or Alt": shown and said elsewhere. */
  includeModifier: string;
  /** "{shortcut} is reserved for {name}. Try another.": shown and said for a reserved shortcut; `{name}` is bold. */
  reserved: string;
  /** "Already used by {name}": shown for a shortcut in `bindings`; `{name}` is bold. */
  alreadyUsed: string;
  /** "{shortcut} is used by {name}. Use it anyway, or cancel.": said for the same. */
  usedBy: string;
  /** "Use anyway" */
  useAnyway: string;
  /** "Cancel" */
  cancel: string;

  // Announcements
  /** "Recording. Press the new shortcut, or Escape to cancel." */
  recordingStarted: string;
  /** "Recording canceled" */
  recordingCanceled: string;
  /** "Shortcut set to {shortcut}" */
  shortcutSet: string;
  /** "Shortcut cleared" */
  shortcutCleared: string;
  /** "Kept the previous shortcut": after Cancel. */
  keptPrevious: string;
}

const DEFAULT_LABELS: ShortcutRecorderLabels = {
  ...DEFAULT_KEY_LABELS,
  recording: "Recording",
  pressKeys: "Press keys",
  recordingHint: "Esc to cancel, Backspace to clear",
  resetTo: "Reset to {shortcut}",
  none: "none",
  clear: "Clear shortcut",
  includeModifierMac: "Include ⌘, ⌃ or ⌥",
  includeModifierMacSpoken: "Include Command, Control or Option",
  includeModifier: "Include Ctrl or Alt",
  reserved: "{shortcut} is reserved for {name}. Try another.",
  alreadyUsed: "Already used by {name}",
  usedBy: "{shortcut} is used by {name}. Use it anyway, or cancel.",
  useAnyway: "Use anyway",
  cancel: "Cancel",
  recordingStarted: "Recording. Press the new shortcut, or Escape to cancel.",
  recordingCanceled: "Recording canceled",
  shortcutSet: "Shortcut set to {shortcut}",
  shortcutCleared: "Shortcut cleared",
  keptPrevious: "Kept the previous shortcut",
};

/** A label with `{name}` drawn bold, and its other slots filled in. */
function withName(template: string, name: ReactNode, values: Record<string, string>, className: string): ReactNode {
  const [before, ...after] = template.split("{name}");
  return (
    <>
      {fillLabel(before ?? "", values)}
      {after.length > 0 && <strong className={className}>{name}</strong>}
      {fillLabel(after.join("{name}"), values)}
    </>
  );
}

export interface ShortcutRecorderProps extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "ref" | "id"> {
  /** The visible label, e.g. "Open command menu". It also names the recorder. */
  label: ReactNode;
  /** Keep the label for screen readers only, e.g. in a table of shortcuts that has its own column of names. */
  hideLabel?: boolean;
  /** The shortcut, e.g. "mod+k", or null for none. */
  value?: string | null;
  /** The starting shortcut when uncontrolled, e.g. "mod+shift+p". */
  defaultValue?: string | null;
  /** Called with the new shortcut, or null when cleared. `replaced` is the binding it was taken from after "Use anyway", so you can unbind it. */
  onValueChange?: (value: string | null, details: { replaced?: ShortcutRecorderBinding }) => void;
  /** What the reset button restores, e.g. "mod+k". Defaults to `defaultValue`. */
  resetValue?: string | null;
  /** Shortcuts already in use in your app, e.g. [{ shortcut: "mod+f", label: "Search" }]. Recording one asks before taking it. */
  bindings?: ShortcutRecorderBinding[];
  /** Combinations that are refused outright. Defaults to `shortcutRecorderReserved` (⌘W, ⌘C…); pass [] to allow every one. */
  reserved?: ShortcutRecorderBinding[];
  /** Require ⌘, Ctrl or ⌥ (function keys are always allowed). On by default. */
  requireModifier?: boolean;
  /** Force the key caps for one platform, e.g. "other" for Ctrl. Detected by default. */
  platform?: ShortcutRecorderPlatform;
  /** Shown when there is no shortcut, e.g. "Record shortcut". */
  placeholder?: string;
  /** Helper text under the field, e.g. "Works anywhere in the app." */
  hint?: ReactNode;
  /** Greys it out; it can't record and posts nothing. */
  disabled?: boolean;
  /** The recorder button's id. */
  id?: string;
  /** Posts the shortcut under this name with its form, e.g. "mod+shift+p"; empty when there is none. */
  name?: string;
  /** The id of its form, when it sits outside it. */
  form?: string;
  /** Stops the form from being sent while there is no shortcut. */
  required?: boolean;
  /** Every word the recorder writes itself, the keys' names included, e.g. `{ pressKeys: "Appuyez sur des touches", command: "Commande" }`. */
  labels?: Partial<ShortcutRecorderLabels>;
  /** The recorder button. */
  ref?: Ref<HTMLButtonElement>;
}

type Pending = { shortcut: string; conflict: ShortcutRecorderBinding };
type Message = { tone: "hint" | "warning" | "error"; key: string; body: ReactNode };

const noSubscribe = () => () => {};
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";
const linkButton = `inline-flex min-h-7 items-center rounded-control-xs px-1.5 text-caption font-medium leading-4 transition-colors ${ring}`;

export function ShortcutRecorder({
  label,
  hideLabel = false,
  value,
  defaultValue = null,
  onValueChange,
  resetValue,
  bindings = [],
  reserved = shortcutRecorderReserved,
  requireModifier = true,
  platform: platformProp,
  placeholder = "Record shortcut",
  hint,
  disabled = false,
  id,
  name,
  form,
  required,
  labels,
  ref,
  className = "",
  ...rest
}: ShortcutRecorderProps) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const detected = useSyncExternalStore(noSubscribe, shortcutRecorderPlatform, () => "mac" as ShortcutRecorderPlatform);
  const platform = platformProp ?? detected;
  const uid = useId();
  const buttonId = id ?? `${uid}-button`;
  const labelId = `${uid}-label`;
  const messageId = `${uid}-message`;

  const [inner, setInner] = useState<string | null>(defaultValue);
  const current = value !== undefined ? value : inner;
  const restoreTo = resetValue !== undefined ? resetValue : defaultValue;

  const [recording, setRecording] = useState(false);
  // Modifiers held while recording, shown as caps as the chord builds.
  const [live, setLive] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [refused, setRefused] = useState<Pending | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);
  const [settled, setSettled] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const buttonRefs = useMergedRefs(buttonRef, ref);

  const spoken = (shortcut: string) => shortcutRecorderFormat(shortcut, platform, text).spoken;

  const commit = (next: string | null, replaced?: ShortcutRecorderBinding) => {
    setPending(null);
    setRefused(null);
    setNudge(null);
    if (value === undefined) setInner(next);
    onValueChange?.(next, { replaced });
    setSettled((n) => n + 1);
    setAnnouncement(next ? fillLabel(text.shortcutSet, { shortcut: shortcutRecorderFormat(next, platform, text).spoken }) : text.shortcutCleared);
  };

  // A form reset puts the starting shortcut back, when it keeps its own.
  useFormReset(
    buttonRef,
    () => {
      if (value === undefined) setInner(defaultValue);
      setPending(null);
      setRefused(null);
      setNudge(null);
      setRecording(false);
    },
    form
  );

  const start = () => {
    if (disabled) return;
    setPending(null);
    setRefused(null);
    setNudge(null);
    setLive([]);
    setRecording(true);
    setAnnouncement(text.recordingStarted);
  };
  const stop = () => {
    setRecording(false);
    setLive([]);
  };
  const cancel = () => {
    stop();
    setNudge(null);
    setAnnouncement(text.recordingCanceled);
  };

  const same = (a: string, b: string) => shortcutRecorderNormalize(a, platform) === shortcutRecorderNormalize(b, platform);

  const heldMods = (event: ReactKeyboardEvent) => {
    const mods: string[] = [];
    if (event.ctrlKey && platform === "mac") mods.push("ctrl");
    if (event.altKey) mods.push("alt");
    if (event.shiftKey) mods.push("shift");
    if (platform === "mac" ? event.metaKey : event.ctrlKey) mods.push("mod");
    if (platform === "other" && event.metaKey) mods.push("meta");
    return mods;
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!recording) {
      if ((event.key === "Backspace" || event.key === "Delete") && current) {
        event.preventDefault();
        commit(null);
      }
      return;
    }
    const bare = !event.metaKey && !event.ctrlKey && !event.altKey;
    // Tab and Shift+Tab leave the recorder as usual, so recording never traps the keyboard.
    if (event.key === "Tab" && bare) {
      stop();
      return;
    }
    // The chord belongs to the recorder: keep it from the page's own shortcuts, such as a ⌘K command menu.
    event.preventDefault();
    event.stopPropagation();
    if (bare && !event.shiftKey && event.key === "Escape") {
      cancel();
      return;
    }
    if (bare && !event.shiftKey && (event.key === "Backspace" || event.key === "Delete")) {
      stop();
      commit(null);
      return;
    }
    const shortcut = shortcutRecorderFromEvent(event.nativeEvent, platform);
    if (!shortcut) {
      setLive(heldMods(event));
      return;
    }
    const { mods, key } = splitShortcut(shortcut);
    const strong = mods.has("mod") || mods.has("ctrl") || mods.has("alt") || mods.has("meta");
    if (requireModifier && !strong && !/^f\d+$/.test(key)) {
      const words = platform === "mac" ? text.includeModifierMac : text.includeModifier;
      setNudge(words);
      setAnnouncement(platform === "mac" ? text.includeModifierMacSpoken : words);
      setLive(heldMods(event));
      return;
    }
    stop();
    if (current && same(current, shortcut)) {
      commit(current);
      return;
    }
    const blocked = reserved.find((b) => same(b.shortcut, shortcut));
    if (blocked) {
      setRefused({ shortcut, conflict: blocked });
      setAnnouncement(fillLabel(text.reserved, { shortcut: spoken(shortcut), name: blocked.label }));
      return;
    }
    const taken = bindings.find((b) => same(b.shortcut, shortcut));
    if (taken) {
      setPending({ shortcut, conflict: taken });
      setAnnouncement(fillLabel(text.usedBy, { shortcut: spoken(shortcut), name: taken.label }));
      return;
    }
    commit(shortcut);
  };
  const onKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (recording) setLive(heldMods(event));
  };

  // The finished caps stay lit for a moment after they land.
  useEffect(() => {
    if (!settled) return;
    const timer = setTimeout(() => setSettled(0), 700);
    return () => clearTimeout(timer);
  }, [settled]);

  const shown = pending?.shortcut ?? current;
  const keys = recording ? shortcutRecorderKeys(live.join("+"), platform, text) : shown ? shortcutRecorderKeys(shown, platform, text) : [];
  const state = recording ? "recording" : pending ? "conflict" : refused ? "refused" : "idle";
  const canReset = !recording && (pending !== null || (current ?? null) !== (restoreTo ?? null));
  const canClear = !recording && !!current && !pending;

  const message: Message | null = pending
    ? {
        tone: "warning",
        key: `c-${pending.shortcut}`,
        body: withName(text.alreadyUsed, pending.conflict.label, {}, "font-medium text-ink"),
      }
    : refused
      ? {
          tone: "error",
          key: `r-${refused.shortcut}`,
          body: withName(text.reserved, refused.conflict.label, { shortcut: shortcutRecorderFormat(refused.shortcut, platform, text).text }, "font-medium"),
        }
      : nudge
        ? { tone: "hint", key: `n-${nudge}`, body: nudge }
        : recording
          ? { tone: "hint", key: "rec", body: text.recordingHint }
          : hint
            ? { tone: "hint", key: "hint", body: hint }
            : null;

  const edge =
    state === "recording"
      ? "shadow-[0_0_0_1px_var(--kiln-signal)]"
      : state === "conflict"
        ? "shadow-[0_0_0_1px_var(--kiln-caution)]"
        : state === "refused"
          ? "shadow-[0_0_0_1px_var(--kiln-critical)]"
          : "shadow-control";
  const pop = reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 };
  const quick = { duration: durations.instant };
  // The caps' tooltips name symbol keys in the same words.
  const kbdLabels = { command: text.command, shift: text.shift, option: text.option, control: text.control, enter: text.enter, backspace: text.backspace, tab: text.tab, escape: text.escape, up: text.up, down: text.down, left: text.left, right: text.right };

  // Disabled dims the field and its label, not the message under it.
  const dim = disabled ? "opacity-50" : "";
  return (
    <div {...rest} className={`relative flex w-full min-w-0 flex-col ${className}`}>
      <span id={labelId} className={hideLabel ? "sr-only" : `mb-1.5 w-fit text-body font-medium leading-5 text-ink ${dim}`}>
        {label}
      </span>
      <div
        data-state={state}
        className={`flex h-9 min-w-0 items-center rounded-control bg-panel transition-[box-shadow,background-color] duration-150 has-[[data-recorder]:focus-visible]:ring-2 has-[[data-recorder]:focus-visible]:ring-signal has-[[data-recorder]:focus-visible]:ring-offset-2 has-[[data-recorder]:focus-visible]:ring-offset-page ${edge} ${
          disabled ? `bg-inset ${dim}` : ""
        }`}
      >
        <button
          ref={buttonRefs}
          id={buttonId}
          type="button"
          data-recorder=""
          disabled={disabled}
          aria-labelledby={`${labelId} ${buttonId}`}
          aria-describedby={message ? messageId : undefined}
          aria-pressed={recording}
          onClick={(event) => {
            if (!recording) start();
            // A press with the pointer stops recording; Enter or Space while recording was a key to record, not a click.
            else if (event.detail !== 0) cancel();
          }}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onBlur={() => {
            if (recording) {
              stop();
              setNudge(null);
            }
          }}
          className="flex h-full min-w-0 flex-1 cursor-pointer items-center rounded-control ps-2 pe-1.5 text-start outline-none disabled:cursor-not-allowed"
        >
          <span className="sr-only">{recording ? text.recording : shown ? spoken(shown) : placeholder}</span>
          <span aria-hidden className="flex min-w-0 items-center gap-1">
            {recording && (
              <motion.span
                className="mx-1 size-[7px] shrink-0 rounded-full bg-signal"
                animate={reduce ? { opacity: 1 } : { opacity: [1, 0.35, 1] }}
                transition={reduce ? quick : { duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
            <AnimatePresence initial={false} mode="popLayout">
              {keys.map((k, i) => (
                <motion.span
                  key={k.id}
                  layout={reduce ? false : "position"}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.72, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, transition: quick }}
                  transition={reduce ? { duration: 0 } : { ...springs.snap, delay: recording ? 0 : i * 0.035 }}
                  className="inline-flex"
                >
                  <Kbd size="md" pressed={recording || (settled > 0 && !pending)} labels={kbdLabels}>
                    {k.label}
                  </Kbd>
                </motion.span>
              ))}
              {keys.length === 0 && (
                <motion.span
                  key={recording ? "prompt" : "placeholder"}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: quick }}
                  transition={reduce ? quick : { duration: durations.fast }}
                  className={`truncate ps-1 text-body leading-5 ${recording ? "text-ink-muted" : "text-ink-faint"}`}
                >
                  {recording ? text.pressKeys : placeholder}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </button>

        <span className="flex shrink-0 items-center gap-0.5 pe-1">
          <AnimatePresence initial={false}>
            {canReset && (
              <motion.span key="reset" initial={pop} animate={{ opacity: 1, scale: 1 }} exit={{ ...pop, transition: quick }} transition={reduce ? { duration: 0 } : springs.snap} className="inline-flex">
                <IconButton
                  size="xs"
                  aria-label={fillLabel(text.resetTo, { shortcut: restoreTo ? spoken(restoreTo) : text.none })}
                  onClick={() => {
                    commit(restoreTo ?? null);
                    buttonRef.current?.focus();
                  }}
                >
                  <RotateCcw strokeWidth={1.5} />
                </IconButton>
              </motion.span>
            )}
            {canClear && (
              <motion.span key="clear" initial={pop} animate={{ opacity: 1, scale: 1 }} exit={{ ...pop, transition: quick }} transition={reduce ? { duration: 0 } : springs.snap} className="inline-flex">
                <IconButton
                  size="xs"
                  aria-label={text.clear}
                  onClick={() => {
                    commit(null);
                    buttonRef.current?.focus();
                  }}
                >
                  <X strokeWidth={1.5} />
                </IconButton>
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </div>

      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="slot"
            initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0 }}
            transition={reduce ? quick : springs.glide}
            className="overflow-hidden"
          >
            <div
              id={messageId}
              key={message.key}
              className={`flex flex-wrap items-center justify-between gap-x-3 pt-1.5 text-label leading-5 ${
                message.tone === "error" ? "text-critical-ink" : "text-ink-muted"
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {message.tone === "warning" && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-caution" />}
                <span>{message.body}</span>
              </span>
              {pending && (
                <span className="-my-1 flex items-center gap-1">
                  <button
                    type="button"
                    className={`${linkButton} text-ink underline decoration-line underline-offset-[3px] hover:decoration-current`}
                    onClick={() => {
                      commit(pending.shortcut, pending.conflict);
                      buttonRef.current?.focus();
                    }}
                  >
                    {text.useAnyway}
                  </button>
                  <button
                    type="button"
                    className={`${linkButton} text-ink-muted hover:text-ink`}
                    onClick={() => {
                      setPending(null);
                      setAnnouncement(text.keptPrevious);
                      buttonRef.current?.focus();
                    }}
                  >
                    {text.cancel}
                  </button>
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <FormValue name={name} form={form} value={current ?? ""} disabled={disabled} required={required} onMissing={() => buttonRef.current?.focus()} />
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
