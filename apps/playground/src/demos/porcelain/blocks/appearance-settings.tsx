"use client";

import {
  AppearanceSettings,
  type AppearanceSettingsValue,
  type AppearanceSwatch,
  type AppearanceToggle,
} from "@kilnui/react/porcelain/blocks";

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
