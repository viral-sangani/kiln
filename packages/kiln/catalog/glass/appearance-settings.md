# Appearance settings

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A settings section for logo, brand colour, theme and density, with layout toggles and Save and Reset that follow unsaved changes.

```tsx
import { AppearanceSettings } from "@kiln/ui/glass/blocks";
```

Search words: settings page, preferences, theme picker, dark mode setting, branding, customization, color picker.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import {
  AppearanceSettings,
  type AppearanceSettingsValue,
  type AppearanceSwatch,
  type AppearanceToggle,
} from "@kiln/ui/glass/blocks";

const authPause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const APPEARANCE_SWATCHES: AppearanceSwatch[] = [
  { value: "#2C68F6", label: "Blue" },
  { value: "#6E56CF", label: "Violet" },
  { value: "#D6406A", label: "Rose" },
  { value: "#D9692B", label: "Orange" },
  { value: "#24965E", label: "Green" },
  { value: "#2B2F36", label: "Graphite" },
];

const APPEARANCE_TOGGLES: AppearanceToggle[] = [
  { id: "sidebar", label: "Open with the sidebar showing", description: "Every page starts with the navigation visible." },
  { id: "avatars", label: "Show teammates' avatars", description: "In lists, tables and comment threads." },
  { id: "motion", label: "Reduce interface motion", description: "Swap slides and springs for quick fades." },
];

const APPEARANCE_START: AppearanceSettingsValue = {
  logo: null,
  brandColor: "#2C68F6",
  theme: "system",
  density: "comfortable",
  toggles: { sidebar: true, avatars: true, motion: false },
};

export default function AppearanceSettingsDemo() {
  return (
    <AppearanceSettings
      headingLevel={3}
      description="How Juniper looks for everyone at Alder Street Clinic."
      defaultValue={APPEARANCE_START}
      swatches={APPEARANCE_SWATCHES}
      toggles={APPEARANCE_TOGGLES}
      onSave={() => authPause(800)}
    />
  );
}
```

## API

### AppearanceSettings

`AppearanceSettings(props: AppearanceSettingsProps)`. Defaults: `title = "Appearance"`, `headingLevel = 2`, `swatches = []`, `toggles = []`, `maxLogoBytes = 2 * 1024 * 1024`, `className = ""`.

```ts
export interface AppearanceSettingsProps extends Omit<ComponentProps<"section">, "action" | "defaultValue" | "onReset" | "title" | "value"> {
  /** The heading (default "Appearance"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "How Northwind looks to everyone in it." */
  description?: ReactNode;
  /** One control at the top right, e.g. a "View docs" link. */
  action?: ReactNode;
  /** Heading level for the title; each row's heading is one level below (default 2). */
  headingLevel?: HeadingLevel;
  /** The saved settings it opens with. Save makes the edited settings the new saved ones; Reset goes back to them. */
  defaultValue?: AppearanceSettingsValue;
  /** The edited settings, when you control them (e.g. to preview the theme live). */
  value?: AppearanceSettingsValue;
  /** Called on every edit, before Save. */
  onValueChange?: (value: AppearanceSettingsValue) => void;
  /** Brand colours to pick from. Any hex can also be typed in. */
  swatches?: AppearanceSwatch[];
  /** On/off settings listed after the pictures, e.g. a transparent sidebar. */
  toggles?: AppearanceToggle[];
  /** Called by Save with the edited settings. Return a promise to show the pending state; a rejection shows its message. */
  onSave?: (value: AppearanceSettingsValue) => void | Promise<unknown>;
  /** Called by Reset, after the edits are dropped. */
  onReset?: () => void;
  /**
   * Turns a picked logo file into the URL to show and save, e.g. after uploading it. Defaults to a local object URL.
   * Return a promise while it uploads; a rejection shows its message under the logo.
   */
  onLogoSelect?: (file: File) => string | Promise<string>;
  /** The largest logo file accepted, in bytes (default 2 MB). */
  maxLogoBytes?: number;
}
```

### Types

```ts
export type AppearanceTheme = "light" | "dark" | "system";

export type AppearanceDensity = "comfortable" | "compact";

export interface AppearanceSettingsValue {
  /** The logo's image URL, or null for none. */
  logo: string | null;
  /** A six-digit hex colour with its #, e.g. "#2C68F6". */
  brandColor: string;
  theme: AppearanceTheme;
  /** How tightly tables are drawn. */
  density: AppearanceDensity;
  /** Each toggle's state by its id, e.g. `{ transparentSidebar: true }`. */
  toggles: Record<string, boolean>;
}

export interface AppearanceSwatch {
  /** A six-digit hex colour with its #, e.g. "#2563EB". */
  value: string;
  /** Its name, read out for the swatch, e.g. "Blue". */
  label: string;
}

export interface AppearanceToggle {
  /** The key in `value.toggles`, e.g. "transparentSidebar". */
  id: string;
  /** e.g. "Transparent sidebar". */
  label: string;
  /** e.g. "Let the page show through the desktop sidebar." */
  description?: ReactNode;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/appearance-settings. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/appearance-settings.tsx`.
