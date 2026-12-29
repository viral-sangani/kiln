# Color picker

Liquid Glass theme · Choice · primitive · ported from Arc (MIT)

Picks a colour on a saturation area with hue and opacity sliders, hex, RGB or HSL fields, swatches and an eyedropper.

```tsx
import { ColorPicker } from "@kilnui/react/glass";
```

Search words: colour picker, color input, hex picker, swatches, eyedropper, HSL, RGB.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { useState } from "react";
import { ColorPicker, type ColorPickerSwatch } from "@kilnui/react/glass";

const LABEL_COLORS: ColorPickerSwatch[] = [
  { value: "#2F6BFF", label: "Blue" },
  { value: "#7C3AED", label: "Violet" },
  { value: "#E5484D", label: "Red" },
  { value: "#F59E0B", label: "Amber" },
  { value: "#12A594", label: "Teal" },
  { value: "#64748B", label: "Slate" },
];

export default function ColorPickerDemo() {
  const [label, setLabel] = useState("#12A594");
  const [accent, setAccent] = useState("#2F6BFF");
  return (
    <div className="flex w-full flex-wrap items-start gap-6">
      <div className="flex flex-col gap-2">
        <ColorPicker label="Label color" value={label} onValueChange={setLabel} swatches={LABEL_COLORS} alpha={false} />
        <p className="text-label text-ink-muted">Opens a panel; Escape closes it.</p>
      </div>
      <ColorPicker inline label="Accent" value={accent} onValueChange={setAccent} swatches={LABEL_COLORS} />
    </div>
  );
}
```

## API

### ColorPicker

`ColorPicker(props: ColorPickerProps)`. Defaults: `label = "Color"`, `defaultValue = "#2F6BFF"`, `alpha = true`, `inline = false`, `defaultOpen = false`, `defaultFormat = "hex"`, `disabled = false`, `className = ""`.

```ts
export interface ColorPickerProps extends NativeDiv {
  /** Names the trigger, the panel and its fields, e.g. "Brand color". */
  label?: string;
  /** The colour: hex, rgb(), hsl() or oklch(), e.g. "#2F6BFF". */
  value?: string;
  /** The starting colour when uncontrolled, e.g. "#2F6BFF". */
  defaultValue?: string;
  /** Called with the colour as hex, e.g. "#2F6BFF", or "#2F6BFF80" when it is not opaque. */
  onValueChange?: (hex: string) => void;
  /** Show the opacity slider and channel. On by default. */
  alpha?: boolean;
  /** Preset colours under the fields, e.g. ["#2F6BFF", { value: "#E5484D", label: "Tomato" }]. */
  swatches?: (string | ColorPickerSwatch)[];
  /** Show the picker in place instead of in a panel behind a trigger. */
  inline?: boolean;
  /** Whether the panel is open (anchored picker only). */
  open?: boolean;
  /** Open on mount when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the panel opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** The fields shown first: hex, RGB channels or HSL channels. Hex by default. */
  defaultFormat?: FieldFormat;
  /** Turns the picker off; a disabled picker posts nothing. */
  disabled?: boolean;
  /** Posts the colour under this name, as hex: "#2F6BFF", or "#2F6BFF80" when it is not opaque. */
  name?: string;
  /** The id of the form to post with, when the picker sits outside it. */
  form?: string;
  /** The words it writes itself, to translate them, e.g. `{ done: "Fertig", hue: "{label}: Farbton" }`. */
  labels?: Partial<ColorPickerLabels>;
  /** Classes for the wrapper. */
  className?: string;
}
```

### Also exported

```ts
/** "#2F6BFF", with two alpha digits when the colour is not opaque, e.g. "#2F6BFF80". */
function colorPickerToHex(hsva: ColorPickerHsva)

/** Writes a colour as hex, rgb(), hsl() or oklch(), in modern syntax with alpha as a percentage when it is not opaque. */
function colorPickerFormat(hsva: ColorPickerHsva, format: ColorPickerFormat)

/** Reads hex, rgb(), hsl() and oklch(), in modern or comma syntax. `hue` is kept for greys, which have none. Null for anything else. */
function colorPickerParse(input: string, hue = 0): ColorPickerHsva | null
```

### Types

```ts
export type ColorPickerFormat = "hex" | "rgb" | "hsl" | "oklch";

/** Hue in degrees (0 to 360); saturation, value (brightness) and alpha from 0 to 1. */
export interface ColorPickerHsva {
  h: number;
  s: number;
  v: number;
  a: number;
}

export interface ColorPickerSwatch {
  /** Any colour the picker reads, e.g. "#2F6BFF". */
  value: string;
  /** What a screen reader says, e.g. "Ocean". Defaults to the hex value. */
  label?: string;
}

/** Every word Color picker writes itself, besides `label`. `{label}` is the picker's label. */
export interface ColorPickerLabels {
  // The header
  /** Names the eyedropper button: "Pick a color from the screen". */
  pickFromScreen: string;
  /** Names the button that closes the panel: "Done". */
  done: string;
  /** Names the panel behind the trigger: "{label} picker". */
  picker: string;
  // The square and the sliders
  /** Names the saturation and brightness square: "{label} saturation and brightness". */
  area: string;
  /** What screen readers call the square: "2D slider". */
  areaRole: string;
  /** The square's value; `{saturation}` and `{brightness}` are percents: "Saturation {saturation}%, brightness {brightness}%". */
  areaValue: string;
  /** Names the hue slider: "{label} hue". */
  hue: string;
  /** The hue slider's value: "{degrees} degrees". */
  hueValue: string;
  /** Names the opacity slider: "{label} opacity". */
  opacity: string;
  /** The opacity slider's value: "{percent}%". */
  opacityValue: string;
  // The fields
  /** Names the button that switches the fields; `{format}` is the current one: "Format: {format}. Switch format". */
  format: string;
  /** The hex format: "Hex". */
  formatHex: string;
  /** The RGB format: "RGB". */
  formatRgb: string;
  /** The HSL format: "HSL". */
  formatHsl: string;
  /** Names the hex field: "{label} value". */
  value: string;
  /** Names the red field: "{label} red". */
  red: string;
  /** Names the green field: "{label} green". */
  green: string;
  /** Names the blue field: "{label} blue". */
  blue: string;
  /** Names the hue field: "{label} hue". */
  hueField: string;
  /** Names the saturation field: "{label} saturation". */
  saturation: string;
  /** Names the lightness field: "{label} lightness". */
  lightness: string;
  /** Names the opacity field: "{label} opacity percent". */
  opacityField: string;
  /** The letter under the red field: "R". */
  redShort: string;
  /** The letter under the green field: "G". */
  greenShort: string;
  /** The letter under the blue field: "B". */
  blueShort: string;
  /** The letter under the hue field: "H". */
  hueShort: string;
  /** The letter under the saturation field: "S". */
  saturationShort: string;
  /** The letter under the lightness field: "L". */
  lightnessShort: string;
  /** The letter under the opacity field: "A". */
  opacityShort: string;
  /** Shown when the typed colour can't be read: "Enter a hex, RGB, HSL or OKLCH color". */
  invalid: string;
  /** Names the preset colours: "Swatches". */
  swatches: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/choice/color-picker. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/color-picker.tsx`.
