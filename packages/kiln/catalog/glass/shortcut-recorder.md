# Shortcut recorder

Liquid Glass theme · Text entry · component · ported from Arc (MIT)

Records a key combination for a settings page, shows it as key caps and warns about clashes and reserved keys.

```tsx
import { ShortcutRecorder } from "@kilnui/react/glass";
```

Search words: hotkey input, keyboard shortcut, keybinding, key combo, accelerator, hotkey recorder.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { ShortcutRecorder, type ShortcutRecorderBinding } from "@kilnui/react/glass";

const APP_SHORTCUTS: ShortcutRecorderBinding[] = [
  { shortcut: "mod+f", label: "Search parts" },
  { shortcut: "mod+shift+n", label: "New repair ticket" },
];

export default function ShortcutRecorderDemo() {
  const [palette, setPalette] = useState<string | null>("mod+k");
  const [focusMode, setFocusMode] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <ShortcutRecorder label="Open command menu" value={palette} onValueChange={setPalette} resetValue="mod+k" bindings={APP_SHORTCUTS} />
      <ShortcutRecorder label="Mark repair ready" value={focusMode} onValueChange={setFocusMode} bindings={APP_SHORTCUTS} hint="Click, then press the keys. Esc cancels." />
    </div>
  );
}
```

## API

### ShortcutRecorder

`ShortcutRecorder(props: ShortcutRecorderProps)`. Defaults: `hideLabel = false`, `defaultValue = null`, `bindings = []`, `reserved = shortcutRecorderReserved`, `requireModifier = true`, `placeholder = "Record shortcut"`, `disabled = false`, `className = ""`.

```ts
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
```

### Also exported

```ts
/** One spelling per combination, with the modifiers in a fixed order: on a Mac Command is `mod`, elsewhere Ctrl is. */
function shortcutRecorderNormalize(shortcut: string, platform: ShortcutRecorderPlatform)

/** Reads a keydown into a shortcut string such as "mod+shift+k", or null while only modifiers are down. */
function shortcutRecorderFromEvent(event: ChordFields, platform: ShortcutRecorderPlatform)

/** True when a keydown is this shortcut: use it to run the action a recorded shortcut is bound to. */
function shortcutRecorderMatches(event: ChordFields, shortcut: string, platform: ShortcutRecorderPlatform)

/** Key caps for a shortcut in platform order: ⌃ ⌥ ⇧ ⌘ on a Mac, Ctrl Alt Shift Win elsewhere. `labels` replaces the keys' names. */
function shortcutRecorderKeys(shortcut: string, platform: ShortcutRecorderPlatform, labels?: Partial<ShortcutRecorderKeyLabels>): ShortcutRecorderKey[]

/** "⌘⇧K" on a Mac and "Ctrl+Shift+K" elsewhere, plus a spoken form ("Command Shift K") for screen readers. `labels` replaces the keys' names. */
function shortcutRecorderFormat(shortcut: string, platform: ShortcutRecorderPlatform, labels?: Partial<ShortcutRecorderKeyLabels>)

/** The viewer's platform: "mac" on Apple devices, "other" elsewhere. Call it in the browser (it reads `navigator`). */
function shortcutRecorderPlatform(): ShortcutRecorderPlatform

/** Combinations the browser or the system keeps for itself. A recorder refuses them unless you pass your own `reserved`. */
const shortcutRecorderReserved: ShortcutRecorderBinding[] = [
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
]
```

### Types

```ts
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
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/shortcut-recorder. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/shortcut-recorder.tsx`.
