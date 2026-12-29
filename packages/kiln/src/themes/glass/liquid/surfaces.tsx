"use client";

/*
 * Uses the MIT-licensed Liquid Glass UI engine (Bilal Abdullah Gürşen) and Glisse's rounded
 * bezel (Kelvin Zhang). The original card and button optics were adapted for Kiln's theme
 * tokens, text contrast and moving selections. See THIRD_PARTY_NOTICES.md.
 */

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { SkinContext, type Skin, type SkinPart } from "../../../core/skin.js";
import { GlassLayer, GlassSwap, followGlass, type GlassOptics } from "./glass-layer.js";

// No glass over plain content or semantic fills. Pressable primary actions use the
// host's own colour and a shaded bevel. Text-bearing panels use the denser frosted lens.
const GLASS_LOOKS: Record<SkinPart, ReadonlySet<string>> = {
  button: new Set(["primary", "danger", "secondary", "outline"]),
  "icon-button": new Set(["solid", "outline", "soft"]),
  card: new Set(["raised", "outlined"]),
  menu: new Set(["float"]),
  popover: new Set(["panel"]),
  dialog: new Set(["panel"]),
  field: new Set(["control", "picker"]),
  track: new Set(["segmented", "tabs"]),
  group: new Set(["control"]),
  lens: new Set(["selection", "thumb", "metric"]),
  panel: new Set(["panel", "bar", "rail"]),
};

const FLOATING: ReadonlySet<SkinPart> = new Set(["menu", "popover", "dialog"]);

// Tint floors are mirrored by the glass-clear-fill tokens for the contrast checks.
const CARD_TINT = 0.62;
const FLOAT_TINT = 0.9;

const CONTROL_OPTICS: GlassOptics = {
  refraction: 1.12,
  dispersion: 0.18,
  saturation: 1.45,
  frostEdge: 0.32,
  rim: 1.15,
  dark: { tint: 0.48 },
};
const FIXED_OPTICS: GlassOptics = { ...CONTROL_OPTICS, shadow: 0 };
// A track stays still. Its separate travelling lens supplies the only moving light.
// Only pages with an interactive track need the lens. The flat highlight stays
// visible while it loads, on the server and if the chunk is unavailable.
function MovingLens({ value }: { value?: string }) {
  const [lens, setLens] = useState<typeof import("./glass-lens.js") | null>(null);
  useEffect(() => {
    let mounted = true;
    import("./glass-lens.js").then((module) => {
      if (mounted) setLens(module);
    }, () => { /* Keep the CSS selection. */ });
    return () => { mounted = false; };
  }, []);
  return lens ? <lens.GlassLens value={value ?? null} surface="hybrid" /> : null;
}

const TRACK_OPTICS: GlassOptics = { pointerLight: false, shadow: 0 };
const FIELD_OPTICS: GlassOptics = { shadow: 0 };
const swap = (content: ReactNode) => <GlassSwap>{content}</GlassSwap>;

const CARD_OPTICS: GlassOptics = {
  bendMode: "bezel",
  refraction: 1.75,
  dispersion: 0.38,
  rimShine: 0.8,
  frostEdge: 0.28,
  saturation: 1.5,
  light: 0.45,
  cursorLight: true,
  shadow: 0,
  dark: { tintColor: "#282828", tint: 0.6, borderColor: "#ffffff", borderAlpha: 0.3, outlineColor: "#000000", outlineAlpha: 0.16 },
};
// A lens refracts the rail, the control stays still. Selection text needs a
// stronger backing than the small, unlabelled knobs on switches and sliders.
const LENS_OPTICS: GlassOptics = {
  ...FIXED_OPTICS,
  bendMode: "bezel",
  zoom: 1.05,
  rimShine: 0.94,
  refraction: 2,
  dispersion: 0.48,
  frostEdge: 0.18,
  dark: { tint: 0.68 },
};
// The large metric selector sits on an already frosted sheet. Keep the
// background visible without the magnification of a small moving thumb.
const METRIC_OPTICS: GlassOptics = {
  ...FIXED_OPTICS,
  bendMode: "bezel",
  zoom: 1,
  refraction: 0.7,
  rimShine: 0.32,
  dispersion: 0.1,
  light: 0.2,
  dark: { tint: 0.6, tintColor: "#282828" },
};
const THUMB_OPTICS: GlassOptics = {
  ...LENS_OPTICS,
  zoom: 1.18,
  borderColor: "#ffffff",
  borderAlpha: 0.85,
  outlineColor: "#000000",
  outlineAlpha: 0.34,
  dark: { tint: 0.34, borderColor: "#ffffff", borderAlpha: 0.8, outlineColor: "#000000", outlineAlpha: 0.5 },
};
const FLOAT_OPTICS: GlassOptics = { ...CARD_OPTICS, light: 0.24, dark: { ...CARD_OPTICS.dark, tint: 0.78 } };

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
  /** Components and blocks that share this glass renderer. */
  children?: ReactNode;
  /** Keep every component under it in its CSS look, e.g. on a page that scrolls heavy media. Default false. */
  disabled?: boolean;
}

/** Enables liquid material for the controls, panels and overlays beneath this provider. */
export function GlassSurfaces({ children, disabled = false }: GlassSurfacesProps) {
  const quiet = useQuiet();
  const off = disabled || quiet;
  const skin = useMemo<Skin>(
    () => ({
      wear(part, look, options) {
        if (!GLASS_LOOKS[part].has(look)) return null;
        const host = { "data-glass-host": "", "data-kiln-glass": part, "data-kiln-look": look };
        const moved = off ? undefined : followGlass;
        if (part === "track") {
          return {
            host,
            layer: (
              <>
                <GlassLayer surface="hybrid" optics={TRACK_OPTICS} swell={false} disabled={off} />
                {!off && !options.disabled && <MovingLens value={options.value} />}
              </>
            ),
          };
        }
        if (part === "lens") {
          if (look === "metric") {
            return { host, moved, layer: <GlassLayer material="clear" tint={CARD_TINT} blur={5} optics={METRIC_OPTICS} swell={false} disabled={off} /> };
          }
          const thumb = look === "thumb";
          return {
            host,
            moved,
            layer: (
              <GlassLayer
                material="clear"
                tint={thumb ? 0.3 : 0.78}
                blur={thumb ? 0 : 3}
                optics={thumb ? THUMB_OPTICS : LENS_OPTICS}
                swell={false}
                disabled={off}
              />
            ),
          };
        }
        if (part === "field" || part === "group") {
          return { host, moved, layer: <GlassLayer surface="hybrid" swell={false} disabled={off} optics={FIELD_OPTICS} /> };
        }
        if (part === "card" || part === "panel") {
          return { host, moved, layer: <GlassLayer material="clear" tint={CARD_TINT} blur={5} swell={false} disabled={off} optics={CARD_OPTICS} /> };
        }
        if (FLOATING.has(part)) {
          return { host, moved, layer: <GlassLayer material="clear" tint={FLOAT_TINT} blur={6} swell={false} slack={8} disabled={off} optics={FLOAT_OPTICS} /> };
        }
        const tinted = look === "primary" || look === "solid" || look === "danger";
        return {
          host,
          swap: off ? undefined : swap,
          layer: <GlassLayer material={tinted ? "tinted" : "clear"} surface="hybrid" swell={!options.disabled} disabled={off} />,
        };
      },
    }),
    [off],
  );
  return <SkinContext.Provider value={skin}>{children}</SkinContext.Provider>;
}
