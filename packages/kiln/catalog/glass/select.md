# Select

Liquid Glass theme · Choice · component · ported from Arc (MIT)

A button that opens a list of options and shows the one picked, with groups, descriptions, a placeholder and form support.

```tsx
import { Select } from "@kiln/ui/glass";
```

Search words: select, dropdown select, picker, native select, listbox, single select, option list, radix select.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { Button } from "@kiln/ui/glass";
import { useState } from "react";
import { Select, type SelectGroup, type SelectOption } from "@kiln/ui/glass";
import { Cloud, Server, Zap } from "lucide-react";

/* Select: where a new project deploys, and how long its logs are kept. */
const DEPLOY_REGIONS: (SelectOption | SelectGroup)[] = [
  { value: "auto", label: "Nearest to visitors", description: "Serves from the closest of all regions", icon: <Zap /> },
  {
    label: "Americas",
    options: [
      { value: "us-east", label: "US East", description: "Virginia", icon: <Server /> },
      { value: "us-west", label: "US West", description: "Oregon", icon: <Server /> },
      { value: "sa-east", label: "South America", description: "São Paulo · waitlist only", icon: <Server />, disabled: true },
    ],
  },
  {
    label: "Europe",
    options: [
      { value: "eu-west", label: "Europe West", description: "Ireland", icon: <Cloud /> },
      { value: "eu-central", label: "Europe Central", description: "Frankfurt", icon: <Cloud /> },
    ],
  },
];

const LOG_RETENTION: SelectOption[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
];

export default function SelectDemo() {
  const [region, setRegion] = useState("eu-west");
  const [retention, setRetention] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
      }}
    >
      <Select label="Region" name="region" options={DEPLOY_REGIONS} value={region} onValueChange={setRegion} hint="You can move the project later." />
      <Select
        label="Keep logs for"
        name="retention"
        size="sm"
        options={LOG_RETENTION}
        value={retention}
        onValueChange={setRetention}
        placeholder="Choose a period"
        required
        error={tried && !retention ? "Choose how long to keep logs." : undefined}
      />
      <Button type="submit" size="sm" className="self-start">
        Create project
      </Button>
    </form>
  );
}
```

## API

### Select

A button that opens a list of options and shows the one picked, like a native select (the WAI-ARIA select-only
combobox). ↑ ↓ Home End and typing a name move through the list; Enter, Space or Tab picks; Escape closes. For a
long list people search, use Combobox; for several picks, Multi-select. Other button props go to the field's button;
className goes to the wrapper.

`Select(props: SelectProps)`. Defaults: `defaultValue = ""`, `defaultOpen = false`, `placeholder = "Choose…"`, `size = "md"`, `required = false`, `listMaxHeight = 300`, `disabled = false`, `className = ""`.

```ts
export interface SelectProps extends NativeButton {
  /** Options, or groups of options under a heading. */
  options: (SelectOption | SelectGroup)[];
  /** Controlled value; "" shows the placeholder. */
  value?: string;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  /** Called with the picked value, e.g. setRegion. */
  onValueChange?: (value: string) => void;
  /** Controlled open state of the list. */
  open?: boolean;
  /** Starting open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Text above the field that names it, e.g. "Region". Without one, pass aria-label. */
  label?: ReactNode;
  /** Helper text under the field, e.g. "You can change this later". An error message takes its place. */
  hint?: ReactNode;
  /** Error message under the field, e.g. "Pick a region". Setting it turns the field red. */
  error?: ReactNode;
  /** Shown while nothing is picked, e.g. "Choose a region". */
  placeholder?: string;
  /** Height and text size, matching Input. */
  size?: SelectSize;
  /** Adds a hidden input so the value posts with a form, e.g. "region". */
  name?: string;
  /** Marks the field as required for screen readers. Check the value yourself before submitting. */
  required?: boolean;
  /** The list's height in px before it scrolls. */
  listMaxHeight?: number;
  /** Class for the wrapper that holds the label, the field and the message. */
  className?: string;
}
```

### Types

```ts
export type SelectSize = "sm" | "md" | "lg" | "xl";

export interface SelectOption {
  /** What the field holds and posts, e.g. "eu-west". */
  value: string;
  /** What people read, e.g. "Europe (Ireland)". Typeahead matches it. */
  label: string;
  /** A muted second line in the list, e.g. "Lowest latency for EU users". */
  description?: string;
  /** A 16 px icon before the label, in the list and in the field. */
  icon?: ReactNode;
  /** Shown dimmed and skipped. */
  disabled?: boolean;
}

export interface SelectGroup {
  /** A heading that also names the group, e.g. "Americas". */
  label: string;
  /** The group's options. */
  options: SelectOption[];
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/choice/select.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/choice/select` in the playground.
