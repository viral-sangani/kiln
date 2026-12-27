"use client";

/*
 * Kiln · Liquid Glass · GlassSurfaces: the theme's skin (core/skin.tsx). Under it, Button, IconButton, Card and the
 * floating panels draw Liquid Glass UI's WebGL2 glass (glass-layer.tsx, engine.ts, vendored, MIT): the backdrop is
 * painted into a texture (dom-snapshot.ts), bent at the rounded rim, frosted and tinted, lit along the rim towards the
 * pointer, and the glass swells under the pointer and grows when pressed on springs; a held button stretches after the
 * pointer like gel.
 *
 * Without WebGL2, under reduced transparency or forced colours, or before the first frame is drawn, each component
 * keeps its own CSS look (the frosted material in material.css), which is AA on its own.
 *
 * The card's tint, frost and saturation are Liquid Glass UI's GlassCard values (glass-card.tsx @ ce60ac1, Copyright (c)
 * 2026 Bilal Abdullah Gürşen, MIT), which take theirs from Glisse (github.com/0kzh/glisse, Copyright (c) 2026 Kelvin
 * Zhang, MIT). Changed for Kiln: the card bends with the engine's `bezel` mode, Glisse's rounded bezel, instead of
 * GlassCard's `radial` mode (see docs/liquid-glass-license-review.md), with a faint rim shine lit from the top left;
 * and the dark card's tint covers 70% instead of 62%, so Kiln's muted and faint inks stay AA over the darkest
 * backdrops the theme supports (scripts/check-contrast.mjs checks --kiln-glass-clear-fill-card).
 *
 * Dropdown menu, Popover and Dialog panels wear the card's glass, denser (FLOAT_TINT), still under the pointer, over
 * whatever their portal covers: the page, or a dialog's scrim. Their CSS drop shadow stays (material.css), and they
 * report their entrance and exit transforms and their positioner's moves (`moved`), so the glass is measured on every
 * frame while they travel and idles a quarter second after they rest (followGlass).
 */

import { useMemo, useSyncExternalStore, type ReactNode } from "react";
import { SkinContext, type Skin, type SkinPart } from "../../../core/skin.js";
import { GlassLayer, followGlass, type GlassOptics } from "./glass-layer.js";

/** Which looks of each part are glass. The rest (a primary fill, a ghost, a sunken well) keep their CSS look. */
const GLASS_LOOKS: Record<SkinPart, ReadonlySet<string>> = {
  button: new Set(["secondary", "outline"]),
  "icon-button": new Set(["outline", "soft"]),
  card: new Set(["raised", "outlined"]),
  menu: new Set(["float"]),
  popover: new Set(["panel"]),
  dialog: new Set(["panel"]),
};

/** The floating surfaces: menus, popovers and dialogs. */
const FLOATING: ReadonlySet<SkinPart> = new Set(["menu", "popover", "dialog"]);

/**
 * A control's glass. Dark: black over 60% of the backdrop, Liquid Glass UI's button. Light: white over 80%, so a
 * secondary button over a dark photo reads as a light, enabled control and not a grey, disabled one
 * (--kiln-glass-clear-fill, checked in both modes).
 */
const CONTROL_TINT = 0.8;
const CONTROL_OPTICS: GlassOptics = { dark: { tint: 0.6 } };
const CARD_TINT = 0.85;
/**
 * Menus, popovers and dialogs: white over 90% in Light, as dense as their CSS look, so small labels, shortcuts and
 * group headings stay AA; a dialog's glass also covers its scrim (--kiln-glass-clear-fill-float, checked over both).
 */
const FLOAT_TINT = 0.9;
const CARD_OPTICS: GlassOptics = {
  bendMode: "bezel",
  // The bevel: 0.3 of the shorter half-side, 36 px at most (the engine's default when left out); a gentle bend with a
  // little colour split, and a rim shine from the upper left with its echo lower right.
  refraction: 1.4,
  dispersion: 0.3,
  zoom: 1,
  rimShine: 0.55,
  borderColor: "#000000",
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: "#000000",
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  light: 0,
  cursorLight: false,
  shadow: 0,
  dark: { tintColor: "#282828", tint: 0.7, borderColor: "#ffffff", borderAlpha: 0.45, outlineColor: "#000000", outlineAlpha: 0.17 },
};
/**
 * How far a floating surface travels as it opens and closes (Kiln's entrances slide 4 to 8 px), in px each way. Its
 * glass pictures that much more of the page once and reads from it while it slides, instead of picturing the page
 * on every frame of the move, then takes one picture where it comes to rest.
 */
const FLOAT_TRAVEL = 8;
/** A floating surface: the card's bezel and rim, with Dark's tint as dense as its CSS look (#282828 over 78%). */
const FLOAT_OPTICS: GlassOptics = { ...CARD_OPTICS, dark: { ...CARD_OPTICS.dark, tint: 0.78 } };

const QUIET = "(prefers-reduced-transparency: reduce), (forced-colors: active)";
const subscribe = (change: () => void) => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(QUIET);
  query.addEventListener?.("change", change);
  return () => query.removeEventListener?.("change", change);
};
const quietNow = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(QUIET).matches;

/** True while the reader asks for reduced transparency or forced colours: the glass then stays off. */
function useQuiet(): boolean {
  return useSyncExternalStore(subscribe, quietNow, () => false);
}

export interface GlassSurfacesProps {
  children?: ReactNode;
  /** Keep every component under it in its CSS look, e.g. on a page that scrolls heavy media. Default false. */
  disabled?: boolean;
}

/**
 * Makes Button (secondary, outline), IconButton (outline, soft), Card (raised, outlined) and the panels of Dropdown
 * menu, Context menu, Popover and Dialog under it liquid glass, in blocks and your own markup alike. Render it once
 * near the root of the app; without it they keep the frosted CSS look.
 */
export function GlassSurfaces({ children, disabled = false }: GlassSurfacesProps) {
  const quiet = useQuiet();
  const off = disabled || quiet;
  const skin = useMemo<Skin>(
    () => ({
      wear(part, look) {
        if (!GLASS_LOOKS[part].has(look)) return null;
        const host = { "data-glass-host": "", "data-kiln-glass": part };
        if (part === "card") return { host, layer: <GlassLayer material="clear" tint={CARD_TINT} blur={3} swell={false} disabled={off} optics={CARD_OPTICS} /> };
        if (FLOATING.has(part)) {
          return {
            host,
            layer: <GlassLayer material="clear" tint={FLOAT_TINT} blur={3} swell={false} slack={FLOAT_TRAVEL} disabled={off} optics={FLOAT_OPTICS} />,
            moved: off ? undefined : followGlass,
          };
        }
        return { host, layer: <GlassLayer material="clear" tint={CONTROL_TINT} disabled={off} optics={CONTROL_OPTICS} /> };
      },
    }),
    [off],
  );
  return <SkinContext.Provider value={skin}>{children}</SkinContext.Provider>;
}
