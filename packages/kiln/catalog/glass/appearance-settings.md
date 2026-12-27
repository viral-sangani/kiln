# Appearance settings

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A settings section for logo, brand colour, theme and density, with layout toggles and Save and Reset that follow unsaved changes.

```tsx
import { AppearanceSettings } from "@kilnui/react/glass/blocks";
```

Search words: settings page, preferences, theme picker, dark mode setting, branding, customization, color picker.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import {
  AppearanceSettings,
  type AppearanceSettingsValue,
  type AppearanceSwatch,
  type AppearanceToggle,
} from "@kilnui/react/glass/blocks";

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

`AppearanceSettings(props: AppearanceSettingsProps)`. Defaults: `title = "Appearance"`, `headingLevel = 2`, `swatches = []`, `toggles = []`, `maxLogoBytes = 2 * 1024 * 1024`, `locale = "en-US"`, `className = ""`.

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
  /** BCP 47 locale for the file size it writes, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** The words it writes itself, e.g. `{ save: "Änderungen speichern", reset: "Zurücksetzen" }`. See `AppearanceSettingsLabels`. */
  labels?: Partial<AppearanceSettingsLabels>;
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

/** Every word Appearance settings writes itself, for translation. */
export interface AppearanceSettingsLabels {
  // Header and footer
  /** The badge beside the heading while there are edits: "Unsaved changes". */
  unsavedBadge: string;
  /** The footer's line while there are edits: "You have unsaved changes". */
  unsaved: string;
  /** The footer's line after a save: "Changes saved". */
  changesSaved: string;
  /** "Reset". */
  reset: string;
  /** "Save changes". */
  save: string;
  /** Shown on the save button just after a save: "Saved". */
  saved: string;
  /** When `onSave` rejects without a message: "Your changes weren't saved. Try again.". */
  saveFailed: string;
  // Logo
  /** "Company logo". */
  logoTitle: string;
  /** "Shown in the sidebar and on emails. PNG, JPG, SVG or WebP.". */
  logoDescription: string;
  /** The logo image's alt text: "Current logo". */
  currentLogo: string;
  /** While a file is dragged over: "Drop to upload". */
  dropToUpload: string;
  /** With a logo: "Replace your logo". */
  replaceLogo: string;
  /** Without one: "Drop a logo here". */
  dropLogo: string;
  /** Under it; `{size}` is the largest file in MB: "Square works best, at least 128 px. Up to {size} MB.". */
  logoHint: string;
  /** "Remove". */
  remove: string;
  /** The upload button with a logo: "Replace". */
  replace: string;
  /** The upload button without one: "Upload logo". */
  uploadLogo: string;
  /** The file is not an image: "Choose an image file: PNG, JPG, SVG or WebP.". */
  notImage: string;
  /** The file is too big: "Choose an image under {size} MB.". */
  tooLarge: string;
  /** When `onLogoSelect` rejects without a message: "That upload didn't work. Try again.". */
  uploadFailed: string;
  // Brand colour
  /** "Brand colour". */
  brandTitle: string;
  /** "Tints the sidebar mark, links and buttons in emails.". */
  brandDescription: string;
  /** The hex field's label: "Custom colour". */
  customColour: string;
  /** The hex field's error: "Use six hex digits, like 2C68F6.". */
  hexInvalid: string;
  // Theme and density
  /** The heading, and the cards' name: "Interface theme". */
  themeTitle: string;
  /** "Light, Dark, or whatever each person's system uses.". */
  themeDescription: string;
  /** "Light". */
  light: string;
  /** "Dark". */
  dark: string;
  /** "System". */
  system: string;
  /** The heading, and the cards' name: "Table density". */
  densityTitle: string;
  /** "How much room each table row gets.". */
  densityDescription: string;
  /** "Comfortable". */
  comfortable: string;
  /** "Compact". */
  compact: string;
  // Layout
  /** "Layout". */
  layoutTitle: string;
  /** "Small changes to how the app is laid out.". */
  layoutDescription: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/appearance-settings. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/appearance-settings.tsx`.
