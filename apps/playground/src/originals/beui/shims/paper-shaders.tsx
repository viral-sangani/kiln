/*
 * beUI's shader background and its cylinder carousel's slides draw with Paper Shaders (@paper-design/shaders-react,
 * Apache-2.0, Copyright 2026 Paper; "Powered by Paper Shaders: https://shaders.paper.design"). This passes the real
 * components through, from the version pinned in apps/playground/package.json, with one change: Paper throws from an
 * effect when the browser has no WebGL 2, which no error boundary can catch. So where WebGL 2 is missing (jsdom, some
 * locked-down browsers) each shader is replaced by a still gradient of the colours it was given, labelled as a
 * stand-in, rather than an empty box or an uncaught error.
 *
 * beUI pins Paper Shaders 0.0.76, which was PolyForm Shield licensed; the playground uses 0.0.82, the Apache-2.0
 * release whose exports beUI's preview uses unchanged. See docs/beui-license-review.md.
 */
import {
  ColorPanels as PaperColorPanels,
  Dithering as PaperDithering,
  DotGrid as PaperDotGrid,
  DotOrbit as PaperDotOrbit,
  GodRays as PaperGodRays,
  GrainGradient as PaperGrainGradient,
  MeshGradient as PaperMeshGradient,
  Metaballs as PaperMetaballs,
  NeuroNoise as PaperNeuroNoise,
  PerlinNoise as PaperPerlinNoise,
  PulsingBorder as PaperPulsingBorder,
  SimplexNoise as PaperSimplexNoise,
  SmokeRing as PaperSmokeRing,
  Spiral as PaperSpiral,
  StaticMeshGradient as PaperStaticMeshGradient,
  StaticRadialGradient as PaperStaticRadialGradient,
  Swirl as PaperSwirl,
  Voronoi as PaperVoronoi,
  Warp as PaperWarp,
  Water as PaperWater,
  Waves as PaperWaves,
} from "@paper-design/shaders-react";
import type { ComponentType, CSSProperties, Ref } from "react";

export type * from "@paper-design/shaders-react";

let webgl2: boolean | undefined;

/** Whether this browser can open a WebGL 2 context. Checked once, with a context that is released straight away. */
export function hasWebGL2(): boolean {
  if (webgl2 !== undefined) return webgl2;
  if (typeof document === "undefined" || typeof WebGL2RenderingContext === "undefined") return (webgl2 = false);
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    webgl2 = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl2 = false;
  }
  return webgl2;
}

type ShaderProps = {
  className?: string;
  style?: CSSProperties;
  colors?: string[];
  colorBack?: string;
  colorFront?: string;
  colorMid?: string;
  colorFill?: string;
  colorStroke?: string;
  colorHighlight?: string;
  ref?: Ref<HTMLDivElement>;
  [prop: string]: unknown;
};

/** A still gradient of the shader's colours, marked as a stand-in. */
function StillShader(props: ShaderProps) {
  const { ref, className, style, colors = [], colorBack, colorFront, colorMid, colorFill, colorStroke, colorHighlight } = props;
  const stops = [colorBack, ...colors, colorMid, colorFront, colorFill, colorStroke, colorHighlight].filter(
    (c): c is string => typeof c === "string" && c.length > 0,
  );
  const background =
    stops.length > 1 ? `linear-gradient(135deg, ${stops.join(", ")})` : (stops[0] ?? "transparent");
  return (
    <div
      ref={ref}
      className={className}
      data-shader-fallback=""
      style={{ ...style, background, display: "grid", placeItems: "center" }}
    >
      <span
        style={{
          padding: "2px 8px",
          borderRadius: 999,
          background: "rgb(0 0 0 / 0.72)",
          color: "#fff",
          font: "500 11px/16px system-ui, sans-serif",
        }}
      >
        Still stand-in: WebGL 2 is unavailable
      </span>
    </div>
  );
}

function withFallback(Shader: ComponentType<never>, name: string) {
  const Real = Shader as unknown as ComponentType<ShaderProps>;
  const Guarded = (props: ShaderProps) => (hasWebGL2() ? <Real {...props} /> : <StillShader {...props} />);
  Guarded.displayName = name;
  return Guarded;
}

export const ColorPanels = withFallback(PaperColorPanels, "ColorPanels");
export const Dithering = withFallback(PaperDithering, "Dithering");
export const DotGrid = withFallback(PaperDotGrid, "DotGrid");
export const DotOrbit = withFallback(PaperDotOrbit, "DotOrbit");
export const GodRays = withFallback(PaperGodRays, "GodRays");
export const GrainGradient = withFallback(PaperGrainGradient, "GrainGradient");
export const MeshGradient = withFallback(PaperMeshGradient, "MeshGradient");
export const Metaballs = withFallback(PaperMetaballs, "Metaballs");
export const NeuroNoise = withFallback(PaperNeuroNoise, "NeuroNoise");
export const PerlinNoise = withFallback(PaperPerlinNoise, "PerlinNoise");
export const PulsingBorder = withFallback(PaperPulsingBorder, "PulsingBorder");
export const SimplexNoise = withFallback(PaperSimplexNoise, "SimplexNoise");
export const SmokeRing = withFallback(PaperSmokeRing, "SmokeRing");
export const Spiral = withFallback(PaperSpiral, "Spiral");
export const StaticMeshGradient = withFallback(PaperStaticMeshGradient, "StaticMeshGradient");
export const StaticRadialGradient = withFallback(PaperStaticRadialGradient, "StaticRadialGradient");
export const Swirl = withFallback(PaperSwirl, "Swirl");
export const Voronoi = withFallback(PaperVoronoi, "Voronoi");
export const Warp = withFallback(PaperWarp, "Warp");
export const Water = withFallback(PaperWater, "Water");
export const Waves = withFallback(PaperWaves, "Waves");
