# Reaction picker

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

One reaction button that opens a tray of choices and flies the picked one back into the button, Facebook style.

```tsx
import { ReactionPickerGlyph, ReactionPickerTray, ReactionPicker, REACTION_PICKER_OPTIONS } from "@kiln/ui/glass";
```

Search words: like button, react, emoji picker, facebook reactions, reaction tray, love haha, social.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { ReactionPicker } from "@kiln/ui/glass";
import { useState } from "react";

// ─── Reaction picker ────────────────────────────────────────────────────────────────────────────
export default function ReactionPickerDemo() {
  const [reaction, setReaction] = useState<string | null>(null);
  return (
    <article className="flex w-full max-w-sm flex-col gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <p className="text-body leading-5 text-ink">Our studio moves to the riverside building on Monday. Coffee is on us all week.</p>
      <div className="flex items-center justify-between gap-3">
        {/* `count` is everyone else's reactions; the viewer's own is added on top. */}
        <ReactionPicker value={reaction} onValueChange={setReaction} count={86} describeCount={(n) => `${n} reactions`} />
        <span className="text-caption leading-4 text-ink-muted">14 comments</span>
      </div>
    </article>
  );
}
```

## API

### ReactionPickerGlyph

A glyph box: an svg icon at `px`, an emoji at the matching text size.

`ReactionPickerGlyph(props: { icon: ReactNode; size?: 16 | 20; className?: string })`. Defaults: `size = 20`, `className = ""`.

### ReactionPickerTray

The floating row of reactions that Reaction picker and Reactions open: each one rises in turn, a highlight glides
(and stretches) to the hovered or focused one, which lifts while its neighbours lean in, and the caption under the row
names it. ←/→ (or ↑/↓), Home and End move; Enter or Space picks; Escape closes and returns focus to the anchor.

`ReactionPickerTray(props: ReactionPickerTrayProps)`. Defaults: `placement = "top"`, `label = "Reactions"`.

```ts
export interface ReactionPickerTrayProps {
  /** Whether the tray is showing. */
  open: boolean;
  /** Called with false when a press outside, Escape or Tab closes it. A pick does not call it; close it in `onPick`. */
  onOpenChange: (open: boolean) => void;
  /** The button the tray grows from. It is the tray's anchor and gets focus back after Escape. */
  anchor: RefObject<HTMLElement | null>;
  /** The reactions, in order. */
  options: ReactionPickerOption[];
  /** Whether the viewer already has this reaction: it shows as pressed, with a check in the caption. */
  isChosen: (id: string) => boolean;
  /** Called with the picked option and its glyph element (for a flight from it), e.g. to toggle it and close. */
  onPick: (option: ReactionPickerOption, glyph: HTMLElement | null) => void;
  /** Where the tray prefers to open; it flips when there is no room. */
  placement?: Placement;
  /** Names the tray, e.g. "Reactions". */
  label?: string;
  /** The tray's id, for the anchor's aria-controls. */
  id?: string;
}
```

### ReactionPicker

A reaction button for a post or message, one reaction per viewer. Pressing it grows a tray of reactions out of the
button; the one picked arcs down onto the button, which catches it with a squash and a burst while the count rolls.
Picking the same one again takes it back. With reduced motion the tray fades and the button changes in place.

`ReactionPicker(props: ReactionPickerProps)`. Defaults: `options = REACTION_PICKER_OPTIONS`, `defaultValue = null`, `count = 0`, `formatCount = microActionsFormatCount`, `` describeCount = (n) => `${microActionsFormatCount(n)} ${n === 1 ? "reaction" : "reactions"}` ``, `size = "md"`, `placement = "top"`, `defaultOpen = false`, `"aria-label" = "Add reaction"`, `className = ""`.

```ts
export interface ReactionPickerProps extends NativeButton {
  /** The reactions, in order. Defaults to like, love, haha, fire and party (REACTION_PICKER_OPTIONS). */
  options?: ReactionPickerOption[];
  /** The viewer's reaction id, or null for none, for controlled use, e.g. `value={post.myReaction}`. */
  value?: string | null;
  /** The starting reaction when uncontrolled, e.g. "love". */
  defaultValue?: string | null;
  /** Called with the picked id, or null when the viewer picks their own reaction again to take it back. */
  onValueChange?: (value: string | null) => void;
  /** Reactions from everyone else, e.g. 24. The viewer's own is added on top. */
  count?: number;
  /** Turns the count into text, e.g. `(n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))`. Default: 1,284. */
  formatCount?: (count: number) => string;
  /** Reads the count to screen readers as the button's description, e.g. `(n) => `${n} reactions``. */
  describeCount?: (count: number) => string;
  /** 32 or 36 px tall. */
  size?: ReactionPickerSize;
  /** Where the tray prefers to open; it flips when there is no room. */
  placement?: "top" | "bottom";
  /** Controlled tray state. */
  open?: boolean;
  /** The tray starts open, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the tray opens or closes, e.g. setOpen. */
  onOpenChange?: (open: boolean) => void;
  /** The button's name with nothing picked. Once picked it reads "Reacted with Love". */
  "aria-label"?: string;
}
```

### Also exported

```ts
/** The default set: like, love, haha, fire and party. */
const REACTION_PICKER_OPTIONS: ReactionPickerOption[] = [
  { id: "like", label: "Like", icon: <ThumbsUp /> },
  { id: "love", label: "Love", icon: <Heart /> },
  { id: "haha", label: "Haha", icon: <Laugh /> },
  { id: "fire", label: "Fire", icon: <Flame /> },
  { id: "party", label: "Party", icon: <PartyPopper /> },
]
```

### Types

```ts
/** One reaction people can pick. */
export interface ReactionPickerOption {
  /** Unique key, e.g. "love". It is the picker's value and the key in Reactions' list. */
  id: string;
  /** Its name, shown under the tray and read by screen readers, e.g. "Love". */
  label: string;
  /** The glyph: a 20 px icon such as <Heart />, or an emoji such as "🎉". */
  icon: ReactNode;
}

export type ReactionPickerSize = "sm" | "md";
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/reaction-picker.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/reaction-picker` in the playground.
