/*!
 * Kiln · Porcelain · Voice orb
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/voice-orb.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from beUI (https://github.com/starc007/ui-components), components/agents/voice-orb/renderer.ts @ 76c1804. Copyright (c) 2026 Saurabh Chauhan.
 * Changed for Kiln: an SVG orb in the AI tokens in place of the WebGL shader and its hex colours (the breathing,
 * rippling silhouette keeps the shader's maths); four voice states (idle, listening, thinking, speaking) that read
 * apart without motion; the state as polite live text for screen readers; with reduced motion a still orb.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, type ComponentProps } from "react";
import { isMotionValue, type MotionValue } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";

export type VoiceOrbState = "idle" | "listening" | "thinking" | "speaking";

export interface VoiceOrbProps extends Omit<ComponentProps<"div">, "children"> {
  /** What voice mode is doing: waiting, hearing the person, working out a reply, or talking. */
  state?: VoiceOrbState;
  /** The audio level, 0 to 1, e.g. the microphone's while listening and the reply's while speaking. A MotionValue updates without re-rendering. */
  level?: number | MotionValue<number>;
  /** An AnalyserNode you own; the orb reads its level each frame instead of `level`. It never opens a microphone itself. */
  analyser?: AnalyserNode | null;
  /** Width and height in px, e.g. 160. */
  size?: number;
  /** Show the state under the orb as text. Screen readers get it either way. */
  showLabel?: boolean;
  /** Who the orb is, read before the state, e.g. "Voice assistant". */
  label?: string;
  /** The state words, e.g. `{ thinking: "Working on it" }`. English by default. */
  stateLabels?: Partial<Record<VoiceOrbState, string>>;
}

const STATE_WORDS: Record<VoiceOrbState, string> = {
  idle: "Ready",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
};

// How each state moves: speed of the surface, a floor of activity, how much the level counts, the halo, the orbit.
const FEEL: Record<VoiceOrbState, { speed: number; base: number; gain: number; halo: number; orbit: number }> = {
  idle: { speed: 0.45, base: 0, gain: 0, halo: 0, orbit: 0 },
  listening: { speed: 0.9, base: 0.05, gain: 0.9, halo: 1, orbit: 0 },
  thinking: { speed: 1.7, base: 0.22, gain: 0, halo: 0, orbit: 1 },
  speaking: { speed: 1.15, base: 0.12, gain: 1, halo: 0.7, orbit: 0 },
};

const C = 100; // the centre of the 200 × 200 view box
const R = 62; // the orb's radius
const N = 64; // points around a silhouette
const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

/**
 * A breathing, rippling silhouette (the shader's: three sine waves round the rim, deeper with activity) as a smooth
 * closed path through N points.
 */
function blob(cx: number, cy: number, r: number, t: number, act: number, phase: number) {
  const breath = Math.sin(t * 1.4) * 0.008;
  const amp = 0.012 + act * 0.07;
  const pts: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const ripple = Math.sin(a * 3 + t * 2.1 + phase) * 0.55 + Math.sin(a * 5 - t * 1.7 + phase) * 0.3 + Math.sin(a * 2 + t + phase) * 0.15;
    const k = 1 + breath + act * 0.03 + ripple * amp;
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]);
  }
  // Catmull-Rom through the points, as cubic Béziers.
  const f = (n: number) => n.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % N];
    const p3 = pts[(i + 2) % N];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
}

/** Everything that moves, for one moment: the paths, the halo, the orbit and the squash. */
function frame(t: number, act: number, halo: number, orbit: number) {
  return {
    body: blob(C, C, R, t, act, 0),
    swirlA: blob(C + Math.cos(t * 0.7) * R * 0.3, C + Math.sin(t * 0.9) * R * 0.24, R * 0.62, t * 1.3, act, 1.3),
    swirlB: blob(C + Math.cos(t * 0.55 + 2.4) * R * 0.34, C + Math.sin(t * 0.8 + 2.4) * R * 0.28, R * 0.48, t * 1.1, act, 2.7),
    haloR: R * (1.1 + halo * 0.22),
    haloOpacity: Math.min(1, halo) * 0.2,
    orbitAngle: (t * 70) % 360,
    orbitOpacity: orbit,
    // beUI's squash: a lift and a slight widening as the voice gets louder.
    squash: `translate(0 ${(-act * 3).toFixed(2)}) translate(${C} ${C}) scale(${(1 + act * 0.04).toFixed(3)} ${(1 - act * 0.02).toFixed(3)}) translate(${-C} ${-C})`,
  };
}

/** The still frame for a state: what reduced motion shows, and what renders on the server. */
function still(state: VoiceOrbState) {
  const feel = FEEL[state];
  return frame(0, feel.base + (state === "speaking" || state === "listening" ? 0.15 : 0), feel.halo * 0.5, feel.orbit);
}

export function VoiceOrb({
  state = "idle",
  level = 0,
  analyser = null,
  size = 160,
  showLabel = false,
  label = "Voice assistant",
  stateLabels,
  className = "",
  style,
  ...rest
}: VoiceOrbProps) {
  const reduce = useReduceMotion();
  const uid = useId().replace(/[^\w-]/g, "");
  const words = { ...STATE_WORDS, ...stateLabels };
  const svg = useRef<SVGSVGElement>(null);
  const latest = useRef({ state, level, analyser });
  useLayoutEffect(() => {
    latest.current = { state, level, analyser };
  });

  // One animation loop that writes the paths straight into the SVG, so React never re-renders per frame. It sleeps
  // while the orb is off screen or the tab is hidden.
  useEffect(() => {
    const root = svg.current;
    if (reduce || !root || typeof requestAnimationFrame === "undefined") return;
    const get = (name: string) => root.querySelector<SVGElement>(`[data-part="${name}"]`);
    const parts = { body: get("body"), clip: get("clip"), swirlA: get("swirl-a"), swirlB: get("swirl-b"), halo: get("halo"), orbit: get("orbit"), squash: get("squash") };
    let raf = 0;
    let last = 0;
    let t = 0;
    let visible = true;
    const cur = { act: 0, halo: 0, orbit: 0 };
    let sample: Uint8Array<ArrayBuffer> | null = null;

    const readLevel = () => {
      const { level: lv, analyser: an } = latest.current;
      if (an) {
        if (!sample || sample.length !== an.fftSize) sample = new Uint8Array(new ArrayBuffer(an.fftSize));
        an.getByteTimeDomainData(sample);
        let sum = 0;
        for (const byte of sample) sum += ((byte - 128) / 128) ** 2;
        return clamp01(Math.sqrt(sum / sample.length) * 3);
      }
      return clamp01(isMotionValue(lv) ? lv.get() : lv);
    };

    const draw = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) {
        last = 0;
        return;
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const feel = FEEL[latest.current.state];
      const lv = readLevel();
      // Thinking breathes on its own; listening and speaking follow the voice.
      const target = feel.base + feel.gain * lv + (latest.current.state === "thinking" ? Math.sin(t * 2.2) * 0.06 : 0);
      const ease = 1 - Math.exp(-dt * 10);
      cur.act += (target - cur.act) * ease;
      cur.halo += (feel.halo * (0.4 + lv) - cur.halo) * ease;
      cur.orbit += (feel.orbit - cur.orbit) * (1 - Math.exp(-dt * 6));
      t += dt * feel.speed * (1 + cur.act * 0.6);
      const f = frame(t, cur.act, cur.halo, cur.orbit);
      parts.body?.setAttribute("d", f.body);
      parts.clip?.setAttribute("d", f.body);
      parts.swirlA?.setAttribute("d", f.swirlA);
      parts.swirlB?.setAttribute("d", f.swirlB);
      parts.halo?.setAttribute("r", f.haloR.toFixed(2));
      parts.halo?.setAttribute("opacity", f.haloOpacity.toFixed(3));
      parts.orbit?.setAttribute("transform", `rotate(${f.orbitAngle.toFixed(2)} ${C} ${C})`);
      parts.orbit?.setAttribute("opacity", f.orbitOpacity.toFixed(3));
      parts.squash?.setAttribute("transform", f.squash);
      raf = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? true;
            wake();
          });
    io?.observe(root);
    document.addEventListener("visibilitychange", wake);
    wake();
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener("visibilitychange", wake);
    };
  }, [reduce]);

  const f = still(state);
  return (
    <div {...rest} data-state={state} className={`inline-flex flex-col items-center gap-3 ${className}`} style={style}>
      {/* Keyed on reduced motion, so switching it off the loop restarts and switching it on resets the still frame. */}
      <svg key={reduce ? "still" : "live"} ref={svg} aria-hidden width={size} height={size} viewBox="0 0 200 200" className="block shrink-0 overflow-visible">
        <defs>
          <radialGradient id={`${uid}-fill`} cx="36%" cy="30%" r="78%">
            <stop offset="0" style={{ stopColor: "var(--kiln-ai-from)" }} />
            <stop offset="1" style={{ stopColor: "var(--kiln-ai-to)" }} />
          </radialGradient>
          <radialGradient id={`${uid}-sheen`} cx="50%" cy="50%" r="50%">
            <stop offset="0" style={{ stopColor: "var(--kiln-on-spotlight)", stopOpacity: 0.55 }} />
            <stop offset="1" style={{ stopColor: "var(--kiln-on-spotlight)", stopOpacity: 0 }} />
          </radialGradient>
          {/* Softens the swirls inside the orb, so they read as light moving in glass rather than flat shapes. */}
          <filter id={`${uid}-soft`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <clipPath id={`${uid}-clip`}>
            <path data-part="clip" d={f.body} />
          </clipPath>
        </defs>
        {/* The halo swells with the voice while listening and speaking. */}
        <circle data-part="halo" cx={C} cy={C} r={f.haloR.toFixed(2)} opacity={f.haloOpacity.toFixed(3)} style={{ fill: "var(--kiln-ai)" }} />
        {/* Thinking: three dots circle the orb. */}
        <g data-part="orbit" opacity={f.orbitOpacity.toFixed(3)} transform={`rotate(${f.orbitAngle.toFixed(2)} ${C} ${C})`} style={{ fill: "var(--kiln-ai)" }}>
          {[0, 120, 240].map((deg) => (
            <circle key={deg} cx={(C + Math.cos((deg * Math.PI) / 180) * (R + 16)).toFixed(2)} cy={(C + Math.sin((deg * Math.PI) / 180) * (R + 16)).toFixed(2)} r={deg === 0 ? 4 : 3} />
          ))}
        </g>
        <g data-part="squash" transform={f.squash}>
          <path data-part="body" d={f.body} fill={`url(#${uid}-fill)`} />
          <g clipPath={`url(#${uid}-clip)`}>
            <g filter={`url(#${uid}-soft)`}>
              <path data-part="swirl-a" d={f.swirlA} style={{ fill: "var(--kiln-ai)", opacity: 0.55 }} />
              <path data-part="swirl-b" d={f.swirlB} style={{ fill: "var(--kiln-ai-from)", opacity: 0.6 }} />
            </g>
            <ellipse cx={C - 22} cy={C - 26} rx={30} ry={20} transform={`rotate(-32 ${C - 22} ${C - 26})`} fill={`url(#${uid}-sheen)`} />
          </g>
        </g>
      </svg>
      <p role="status" aria-live="polite" className={showLabel ? "text-label font-medium leading-5 text-ink-muted" : "sr-only"}>
        <span className="sr-only">{label}: </span>
        {words[state]}
      </p>
    </div>
  );
}
