# Bottom sheet

Liquid Glass theme · Overlays · component · ported from Arc (MIT)

A mobile sheet that rises from the bottom, rests at snap points and closes with a flick down.

```tsx
import { BottomSheet } from "@kiln/ui/glass";
```

Search words: action sheet, mobile drawer, bottom drawer, vaul, swipe up panel, snap points, detents.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import { useState } from "react";
import { BottomSheet } from "@kiln/ui/glass";
import { Checkbox, FilterChips } from "@kiln/ui/glass";
import { SlidersHorizontal } from "lucide-react";

/* Bottom sheet: filters for a list of stays. It opens at half height; drag it, or press the handle, to see all of
   it. Show closes it through `close`. */
const STAY_TYPES = [
  { value: "home", label: "Entire home" },
  { value: "room", label: "Private room" },
  { value: "hotel", label: "Hotel" },
];

const AMENITIES = ["Wi-Fi", "Kitchen", "Washer", "Free parking", "Air conditioning", "Workspace", "Pool", "EV charger"];

export default function BottomSheetDemo() {
  const [types, setTypes] = useState<string[]>(["home"]);
  const [amenities, setAmenities] = useState<string[]>(["Wi-Fi"]);
  const count = 140 - types.length * 12 - amenities.length * 9;
  return (
    <div className="flex flex-col items-center gap-3">
      <BottomSheet
        trigger={
          <Button variant="secondary" leadingIcon={<SlidersHorizontal />}>
            Filters
          </Button>
        }
        title="Filters"
        description={`${count} stays match`}
      >
        {({ close }) => (
          <div className="flex flex-col gap-6">
            <FilterChips aria-label="Type of place" options={STAY_TYPES} value={types} onValueChange={setTypes} multiple />
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-label font-medium text-ink-muted">Amenities</legend>
              {AMENITIES.map((a) => (
                <Checkbox
                  key={a}
                  label={a}
                  checked={amenities.includes(a)}
                  onCheckedChange={(on) => setAmenities(on ? [...amenities, a] : amenities.filter((x) => x !== a))}
                />
              ))}
            </fieldset>
            <Button size="lg" onClick={close}>
              Show {count} stays
            </Button>
          </div>
        )}
      </BottomSheet>
      <p aria-live="polite" className="text-label text-ink-muted">
        {types.length + amenities.length} filters on
      </p>
    </div>
  );
}
```

## API

### BottomSheet

`BottomSheet(props: BottomSheetProps)`. Defaults: `defaultOpen = false`, `snapPoints = [0.5, 0.92]`, `defaultSnap = 0`, `dismissOnEscape = true`, `dismissOnBackdrop = true`, `className = ""`.

```ts
export interface BottomSheetProps extends NativeDialog {
  /** The button that opens it, e.g. `<Button>Share</Button>`. Leave it out and drive `open` yourself. */
  trigger?: ModalTrigger;
  /** The heading, which also names the sheet, e.g. "Trip details". */
  title: ReactNode;
  /** A sentence under the title that screen readers announce with it. */
  description?: ReactNode;
  /** The content. It scrolls once the sheet is at its tallest snap point. Pass a function to get `close` and `snapTo`. */
  children?: ReactNode | ((api: BottomSheetApi) => ReactNode);
  /** Heights it rests at, as fractions of the screen height, e.g. [0.5, 0.92]. It never grows past the largest. */
  snapPoints?: number[];
  /** Controlled snap point: an index into the sorted `snapPoints`. */
  snap?: number;
  /** The snap point it opens at, uncontrolled. Defaults to the smallest. */
  defaultSnap?: number;
  /** Called with the new index when a drag, the handle or the keyboard moves it to another snap point. */
  onSnapChange?: (index: number) => void;
  /** Controlled open state. */
  open?: boolean;
  /** Open on first render, uncontrolled. */
  defaultOpen?: boolean;
  /** Called with false when a drag down, Escape, the backdrop or the close button closes it, and with true when the trigger opens it. */
  onOpenChange?: (open: boolean) => void;
  /** Where focus lands when it opens. Defaults to the sheet itself, so its content below the fold is not scrolled to. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Escape closes it. */
  dismissOnEscape?: boolean;
  /** A press on the dimmed page above it closes it. */
  dismissOnBackdrop?: boolean;
  /** The words it writes itself, e.g. { close: "Fermer" }. */
  labels?: Partial<BottomSheetLabels>;
  /** The <dialog> element (a full-viewport box). Other props, such as `aria-*` and `data-*`, go on it too. */
  ref?: Ref<HTMLDialogElement>;
  /** Classes for the sheet. */
  className?: string;
}
```

### Types

```ts
export interface BottomSheetApi {
  /** Closes the sheet; focus goes back to whatever opened it. */
  close: () => void;
  /** Moves the sheet to a snap point by index, e.g. `snapTo(1)` to open it all the way. */
  snapTo: (index: number) => void;
}

/** The words Bottom sheet writes itself. */
export interface BottomSheetLabels {
  /** Names the close button. */
  close: string;
  /** Names the drag handle, which also resizes it with the arrow keys. */
  handle: string;
  /** How the handle is described to screen readers. */
  handleHint: string;
  /** Read out when it rests at its tallest. */
  expanded: string;
  /** Read out when it rests at its lowest. */
  collapsed: string;
  /** Read out when it rests in between, e.g. (percent) => `Sheet at ${percent} percent height`. */
  at: (percent: number) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/overlays/bottom-sheet. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/overlays/bottom-sheet.tsx`.
