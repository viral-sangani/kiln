# Shortcut recorder

Liquid Glass theme · Text entry · component · ported from Arc (MIT)

Records a key combination for a settings page, shows it as key caps and warns about clashes and reserved keys.

```tsx
import { ShortcutRecorder, shortcutRecorderNormalize, shortcutRecorderFromEvent, shortcutRecorderMatches, shortcutRecorderKeys, shortcutRecorderFormat, shortcutRecorderPlatform, shortcutRecorderReserved } from "@kiln/ui/glass";
```

Search words: hotkey input, keyboard shortcut, keybinding, key combo, accelerator, hotkey recorder.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { useState } from "react";
import { ShortcutRecorder, type ShortcutRecorderBinding } from "@kiln/ui/glass";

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

/** Key caps for a shortcut in platform order: ⌃ ⌥ ⇧ ⌘ on a Mac, Ctrl Alt Shift Win elsewhere. */
function shortcutRecorderKeys(shortcut: string, platform: ShortcutRecorderPlatform): ShortcutRecorderKey[]

/** "⌘⇧K" on a Mac and "Ctrl+Shift+K" elsewhere, plus a spoken form ("Command Shift K") for screen readers. */
function shortcutRecorderFormat(shortcut: string, platform: ShortcutRecorderPlatform)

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
```

Live demo: https://kiln.sidemaxx.ing/glass/text-entry/shortcut-recorder. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/text-entry/shortcut-recorder.tsx`.
