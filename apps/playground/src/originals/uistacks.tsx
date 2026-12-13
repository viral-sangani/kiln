/*
 * The UI Stacks originals that Kiln's Porcelain components were ported from, keyed by Kiln slug, to compare side by
 * side. The components are unmodified copies (MIT, commit 71248f2; see uistacks/LICENSE) with their own tokens and
 * utilities, scoped under `.uistacks-original` (uistacks/uistacks.css). Each uistacks/previews/<slug>.tsx replays
 * Kiln's demo scene.
 *
 * This module is only the list of slugs. A preview's code and the originals' stylesheet load when someone picks
 * UI Stacks on a component page.
 */
import type { ComponentType } from "react";

type Preview = ComponentType<{ dark: boolean }>;

const scenes = import.meta.glob<ComponentType>("./uistacks/previews/*.tsx", { import: "default" });

/** Scenes that are scaled down on the narrowest phones (see uistacks/wrapper.tsx). */
const NARROW = new Set(["approval-request", "compare-bars", "otp-input", "pagination", "split-button", "tooltip"]);

export const previews: Record<string, { load: () => Promise<Preview> }> = Object.fromEntries(
  Object.entries(scenes).map(([path, scene]) => {
    const slug = path.slice(path.lastIndexOf("/") + 1, -".tsx".length);
    return [
      slug,
      {
        load: async () => {
          const [{ original, fitted }, Scene] = await Promise.all([import("./uistacks/wrapper"), scene()]);
          return (NARROW.has(slug) ? fitted : original)(Scene);
        },
      },
    ];
  }),
);
