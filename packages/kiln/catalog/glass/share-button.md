# Share button

Liquid Glass theme · Actions · component · ported from beUI (MIT)

A share button that fans out a few round options, like copy link or email, and confirms the one you pick.

```tsx
import { ShareButton } from "@kilnui/react/glass";
```

Search words: share menu, share sheet, copy link, radial menu, fan menu, speed dial, social share.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { ShareButton, type ShareButtonAction } from "@kilnui/react/glass";
import { AtSign, Link, Mail } from "lucide-react";

// Stands in for a network call in these examples.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const SHARE_ACTIONS: ShareButtonAction[] = [
  { id: "copy", label: "Copy link", doneLabel: "Link copied", icon: <Link /> },
  { id: "email", label: "Email", doneLabel: "Email draft opened", icon: <Mail /> },
  { id: "message", label: "Message", doneLabel: "Message drafted", icon: <AtSign /> },
];

export default function ShareButtonDemo() {
  return (
    // Leaves room above the button for the fan of options.
    <div className="flex min-h-56 w-full max-w-xs flex-col justify-between gap-3 rounded-panel bg-panel p-4 shadow-resting">
      <div>
        <p className="text-body font-medium text-ink">Cardamom buns</p>
        <p className="text-caption text-ink-muted">Makes 12 · 3 h, mostly rising</p>
      </div>
      <div className="flex justify-center">
        <ShareButton
          actions={SHARE_ACTIONS}
          label="Share recipe"
          onAction={async (id) => {
            if (id === "copy") await navigator.clipboard.writeText("https://recipes.example/r/cardamom-buns");
            else await wait(400);
          }}
        />
      </div>
    </div>
  );
}
```

## API

### ShareButton

A share button that fans out. Pressing it turns the share mark into a close mark and springs the actions out on an
arc, one after another; pointing at or focusing one lifts it and shows its name. Picking one turns its bubble into a
check, then the fan folds back into the button. What an action does is up to `onAction`.

`ShareButton(props: ShareButtonProps)`. Defaults: `actions = DEFAULT_ACTIONS`, `defaultOpen = false`, `label = "Share"`, `side = "top"`, `size = "md"`, `className = ""`.

```ts
export interface ShareButtonProps extends NativeDiv {
  /** The bubbles, from the left. Default: Copy link, Email and Message. */
  actions?: ShareButtonAction[];
  /**
   * Called with the picked action's id. The button shares nothing itself: copy the link, open a composer or call your
   * API here, e.g. `(id) => (id === "copy" ? navigator.clipboard.writeText(url) : openComposer(id))`. Return a promise
   * to show the check once it settles; if it rejects, the fan stays open.
   */
  onAction?: (id: string) => unknown;
  /** Whether the fan is open, for controlled use. */
  open?: boolean;
  /** Whether it starts open when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the fan opens or closes, e.g. `setOpen`. */
  onOpenChange?: (open: boolean) => void;
  /** The trigger's name, e.g. "Share this report". */
  label?: string;
  /** The fan opens above the trigger, or below it near the top of a screen. */
  side?: ShareButtonSide;
  /** The trigger and bubbles: 32, 36 or 40 px. */
  size?: ShareButtonSize;
  /** The words it writes itself, to translate them, e.g. `{ options: "Optionen: {label}" }`. */
  labels?: Partial<ShareButtonLabels>;
  /** The root element, for measuring or focus. */
  ref?: Ref<HTMLDivElement>;
}
```

### Types

```ts
export type ShareButtonSize = "sm" | "md" | "lg";

export type ShareButtonSide = "top" | "bottom";

export interface ShareButtonAction {
  /** Passed to `onAction` when the bubble is picked, e.g. "copy". */
  id: string;
  /** The bubble's name, shown beside it on hover or focus, e.g. "Copy link". */
  label: string;
  /** The glyph in the bubble, e.g. `<Link />`. Sized for you. */
  icon: ReactNode;
  /** The name once the action is done, e.g. "Copied". It is announced too. */
  doneLabel?: string;
}

/** Every word Share button writes itself. The actions' own words are in `actions`. */
export interface ShareButtonLabels {
  /** Names the open fan; `{label}` is the trigger's name: "{label} options". */
  options: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/actions/share-button. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/actions/share-button.tsx`.
