/*!
 * Kiln · Porcelain · Shader background
 * Original Kiln work. beUI's shader-background wraps a third-party shader library; this one draws its own small
 * WebGL shader, coloured from the theme's tokens, with a token gradient where WebGL is missing.
 */
"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode, type Ref } from "react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export type ShaderBackgroundVariant = "mesh" | "waves" | "dots";
export type ShaderBackgroundPalette = "signal" | "ai" | "viz";

export interface ShaderBackgroundProps extends Omit<ComponentProps<"div">, "ref"> {
  /** What it draws: soft drifting blobs of colour ("mesh"), ribbons that sway across ("waves"), or a grid of dots swelling in a travelling wave ("dots"). */
  variant?: ShaderBackgroundVariant;
  /** Which tokens colour it: the accent family ("signal"), the AI accent ("ai"), or the first chart hues ("viz"). It follows Light and Dark and the accent dial. */
  palette?: ShaderBackgroundPalette;
  /** How strongly the colour shows over the panel, 0 to 1, e.g. 0.35. The default, 0.22, keeps secondary text at 4.5:1 over the strongest colour in both modes; go higher only behind large or bold type. */
  intensity?: number;
  /** Pace of the motion; 1 is a slow drift, 0 holds still, e.g. 0.5. Reduced motion always holds a still frame. */
  speed?: number;
  /** What sits on top of the background, e.g. a hero heading and its buttons. */
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/** The colours each palette reads, as text-colour utilities on hidden probes: three full-strength hues, which
 * `intensity` blends into the panel. Washes would vanish into a Light panel, so none are used. */
const PALETTES: Record<ShaderBackgroundPalette, [string, string, string]> = {
  signal: ["text-signal", "text-viz-3", "text-viz-1"],
  ai: ["text-ai", "text-signal", "text-viz-5"],
  viz: ["text-viz-1", "text-viz-2", "text-viz-3"],
};
const BASE = "text-panel";

/** Without WebGL (or before the first frame), a still gradient from the same family stands in. */
const FALLBACK: Record<ShaderBackgroundPalette, string> = {
  signal: "from-signal-wash via-panel to-signal-wash",
  ai: "from-ai-wash via-panel to-signal-wash",
  viz: "from-signal-wash via-panel to-ai-wash",
};

const VARIANT_INDEX: Record<ShaderBackgroundVariant, number> = { mesh: 0, waves: 1, dots: 2 };
/** Shader seconds per real second at speed 1: slow, so it reads as ambience rather than animation. */
const PACE = 0.35;
/** The frame reduced motion holds, chosen to show every colour. */
const STILL_TIME = 7;
/** Backing-store resolution cap. The shapes are soft, so more pixels only cost battery. */
const MAX_DPR = 1.5;

const VERTEX = `attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FRAGMENT = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_amount;
uniform float u_dpr;
uniform int u_variant;
uniform vec3 u_base;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec3 mesh(vec2 uv, float t) {
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 a = vec2(aspect * (0.22 + 0.16 * sin(t * 0.7)), 0.28 + 0.2 * cos(t * 0.5));
  vec2 b = vec2(aspect * (0.78 + 0.12 * cos(t * 0.6)), 0.62 + 0.2 * sin(t * 0.8));
  vec2 c = vec2(aspect * (0.5 + 0.22 * sin(t * 0.4 + 2.0)), 0.95 + 0.15 * cos(t * 0.9));
  float wa = exp(-dot(p - a, p - a) * 3.2);
  float wb = exp(-dot(p - b, p - b) * 2.8);
  float wc = exp(-dot(p - c, p - c) * 3.6);
  float total = wa + wb + wc + 0.0001;
  vec3 tint = (u_c1 * wa + u_c2 * wb + u_c3 * wc) / total;
  return mix(u_base, tint, clamp(total, 0.0, 1.0) * u_amount);
}

vec3 waves(vec2 uv, float t) {
  vec3 col = u_base;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float y = 0.3 + fi * 0.2 + 0.08 * sin(uv.x * (2.6 + fi) + t * (0.7 + fi * 0.25) + fi * 1.7);
    float ribbon = 1.0 - smoothstep(0.0, 0.17, abs(uv.y - y));
    vec3 c = i == 0 ? u_c1 : (i == 1 ? u_c2 : u_c3);
    col = mix(col, c, ribbon * u_amount);
  }
  return col;
}

vec3 dots(vec2 uv, float t) {
  float size = 16.0 * u_dpr;
  vec2 cell = floor(gl_FragCoord.xy / size);
  vec2 local = fract(gl_FragCoord.xy / size) - 0.5;
  vec2 at = (cell + 0.5) * size / u_res;
  float wave = sin(at.x * 5.0 + at.y * 3.0 - t * 1.6) * 0.5 + 0.5;
  float r = mix(0.1, 0.34, wave);
  float edge = 1.5 / size;
  float dotMask = 1.0 - smoothstep(r - edge, r, length(local));
  vec3 c = mix(mix(u_c1, u_c2, at.x), u_c3, wave * (1.0 - at.y));
  return mix(u_base, c, dotMask * u_amount);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  uv.y = 1.0 - uv.y;
  vec3 col = u_variant == 0 ? mesh(uv, u_time) : (u_variant == 1 ? waves(uv, u_time) : dots(uv, u_time));
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

type Rgb = [number, number, number];

/** Turns any CSS colour the browser resolved (oklch, color(), rgb) into sRGB 0..1, by painting one pixel. */
let pixel: CanvasRenderingContext2D | null | undefined;
function toRgb(colour: string): Rgb | null {
  if (pixel === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    pixel = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!pixel || !colour) return null;
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = "#000";
  pixel.fillStyle = colour;
  pixel.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = pixel.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

interface Program {
  gl: WebGLRenderingContext;
  uniforms: Record<"res" | "time" | "amount" | "dpr" | "variant" | "base" | "c1" | "c2" | "c3", WebGLUniformLocation | null>;
}

function compile(gl: WebGLRenderingContext): Program | null {
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = shader(gl.VERTEX_SHADER, VERTEX);
  const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  // One triangle that covers the whole viewport.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  return {
    gl,
    uniforms: {
      res: at("u_res"),
      time: at("u_time"),
      amount: at("u_amount"),
      dpr: at("u_dpr"),
      variant: at("u_variant"),
      base: at("u_base"),
      c1: at("u_c1"),
      c2: at("u_c2"),
      c3: at("u_c3"),
    },
  };
}

/**
 * A quiet, slowly moving background drawn by a small WebGL shader: drifting colour blobs, swaying ribbons or a dot
 * grid. Its colours come from the theme's tokens, so it follows Light and Dark and the accent dial. It is decoration
 * only (hidden from screen readers), pauses off screen and in background tabs, holds a still frame under reduced
 * motion, and falls back to a token gradient without WebGL. Content goes in as children, on top.
 */
export function ShaderBackground({
  variant = "mesh",
  palette = "signal",
  intensity = 0.22,
  speed = 1,
  children,
  className = "",
  ref,
  ...rest
}: ShaderBackgroundProps) {
  const reduce = useReduceMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const probesRef = useRef<HTMLSpanElement | null>(null);
  const programRef = useRef<Program | null>(null);
  const timeRef = useRef(STILL_TIME);
  const [drawing, setDrawing] = useState(false);
  const amount = Math.min(1, Math.max(0, intensity));
  const still = reduce || speed === 0;

  const live = useRef({ variant, amount, still });
  useLayoutEffect(() => {
    live.current = { variant, amount, still };
  });

  /** Reads the probes' resolved colours into the shader. */
  const loadColours = () => {
    const program = programRef.current;
    const probes = probesRef.current?.children;
    if (!program || !probes) return;
    const [base, c1, c2, c3] = Array.from(probes, (probe) => toRgb(getComputedStyle(probe).color) ?? ([1, 1, 1] as Rgb));
    const { gl, uniforms } = program;
    gl.uniform3fv(uniforms.base, base ?? [1, 1, 1]);
    gl.uniform3fv(uniforms.c1, c1 ?? [1, 1, 1]);
    gl.uniform3fv(uniforms.c2, c2 ?? [1, 1, 1]);
    gl.uniform3fv(uniforms.c3, c3 ?? [1, 1, 1]);
  };

  const frame = () => {
    const program = programRef.current;
    const canvas = canvasRef.current;
    if (!program || !canvas) return;
    const { gl, uniforms } = program;
    const cur = live.current;
    gl.uniform2f(uniforms.res, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, cur.still ? STILL_TIME : timeRef.current);
    gl.uniform1f(uniforms.amount, cur.amount);
    gl.uniform1f(uniforms.dpr, canvas.width / Math.max(1, canvas.clientWidth));
    gl.uniform1i(uniforms.variant, VARIANT_INDEX[cur.variant]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // Set up the context once; a lost context drops back to the gradient.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gl: WebGLRenderingContext | null = null;
    const start = () => {
      gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: "low-power" });
      const program = gl ? compile(gl) : null;
      programRef.current = program;
      if (!program) return;
      loadColours();
      setDrawing(true);
    };
    const lost = (event: Event) => {
      event.preventDefault();
      programRef.current = null;
      setDrawing(false);
    };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", start);
    start();
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", start);
      programRef.current = null;
      // A browser keeps about sixteen contexts and drops the oldest, whoever's it is: give this one back when the canvas
      // has left the page. It has not when StrictMode runs the effect twice.
      setTimeout(() => {
        if (!canvas.isConnected) gl?.getExtension("WEBGL_lose_context")?.loseContext();
      });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // A new palette, or a theme change (Dark, the accent dial), reloads the colours.
  useEffect(() => {
    if (!drawing) return;
    loadColours();
    frame();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => {
      loadColours();
      frame();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => observer.disconnect();
  }, [drawing, palette]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the backing store matched to the box.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!drawing || !canvas) return;
    const fit = () => {
      const dpr = Math.min(MAX_DPR, Math.max(1, window.devicePixelRatio || 1));
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        programRef.current?.gl.viewport(0, 0, width, height);
      }
      frame();
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [drawing]); // eslint-disable-line react-hooks/exhaustive-deps

  // A look change repaints straight away, even when still.
  useEffect(() => {
    if (drawing) frame();
  }, [drawing, variant, amount, still]); // eslint-disable-line react-hooks/exhaustive-deps

  // The clock: runs only while on screen, in a visible tab, and with motion allowed.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!drawing || still || !canvas) return;
    let onScreen = true;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      // Capped so a long pause resumes where it stopped rather than jumping ahead.
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      timeRef.current += (dt / 1000) * PACE * speed;
      frame();
      schedule();
    };
    const schedule = () => {
      if (raf || !onScreen || document.visibilityState === "hidden") {
        last = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? true;
            schedule();
          });
    observer?.observe(canvas);
    document.addEventListener("visibilitychange", schedule);
    schedule();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [drawing, still, speed]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div {...rest} ref={ref} data-slot="shader-background" className={`relative isolate overflow-hidden bg-panel ${className}`}>
      <div aria-hidden className={`absolute inset-0 -z-10 bg-linear-to-br ${FALLBACK[palette]}`} />
      <canvas
        ref={canvasRef}
        aria-hidden
        className={`absolute inset-0 -z-10 size-full ${reduce ? "" : "transition-opacity duration-300"} ${drawing ? "opacity-100" : "opacity-0"}`}
      />
      <span ref={probesRef} hidden>
        {[BASE, ...PALETTES[palette]].map((probe) => (
          <span key={probe} className={probe} />
        ))}
      </span>
      {children}
    </div>
  );
}
