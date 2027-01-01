/*!
 * Kiln · Porcelain · Dot waveform
 * Original Kiln work. A voice level as hills of dots, for a listening screen. Each column is one element whose dots are a repeating
 * gradient, and only its height changes, a whole dot at a time.
 */
"use client";

import { useLayoutEffect, useRef, type ComponentProps, type CSSProperties } from "react";
import { isMotionValue, useInView, type MotionValue } from "motion/react";
import { clamp } from "../../../../core/controls.js";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { useMergedRefs } from "../../../../core/refs.js";

export type DotWaveformSize = "sm" | "md" | "lg";

export interface DotWaveformProps extends Omit<ComponentProps<"div">, "children"> {
  /** The live input level from 0 to 1, as a number or a MotionValue, e.g. from an AnalyserNode. Default 0.6. */
  level?: number | MotionValue<number>;
  /** Your own height for each column, 0 to 1, e.g. an AnalyserNode's frequency bins. It replaces the drawn hills. */
  levels?: readonly number[];
  /** Turn it off while nobody speaks: the hills sink to a line of dots and it stops drawing. Default true. */
  active?: boolean;
  /** Columns of dots (default 40). With `levels`, one per entry. */
  columns?: number;
  /** The tallest column, in dots (default 9). */
  rows?: number;
  /** A dot every 5, 7 and 10 px (default md). */
  size?: DotWaveformSize;
  /** Names it for screen readers, e.g. "Listening". Without it, it is decoration and stays hidden from them. */
  "aria-label"?: string;
}

const PITCH: Record<DotWaveformSize, number> = { sm: 5, md: 7, lg: 10 };
/** Ms between two drawings: slow enough that the steps read as dots stacking, not as a blur. */
const FRAME = 56;
/** How far each drawing moves towards the new level. */
const SMOOTHING = 0.35;

/** The hill at column `i` of `n`, 0 to 1, at `t` seconds: two slow waves under an arch, so the ends stay low. */
const hill = (i: number, n: number, t: number) => {
  const arch = Math.sin((Math.PI * (i + 0.5)) / n) ** 0.6;
  return arch * (0.58 + 0.42 * Math.sin(i * 0.61 + t * 4.3)) * (0.66 + 0.34 * Math.sin(i * 0.23 - t * 2.1));
};

/**
 * A row of dot columns that rise and fall with a voice, for a listening or speaking state. Pass the input level and it
 * draws the hills, or pass a height per column. With reduced motion the hills hold their shape and only their height
 * follows the level. It takes the text colour.
 */
export function DotWaveform({ level = 0.6, levels, active = true, columns: columnsProp = 40, rows = 9, size = "md", className = "", style, ref, ...rest }: DotWaveformProps) {
  const reduce = useReduceMotion();
  const root = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(root, ref);
  const inView = useInView(root);
  const columns = levels ? levels.length : Math.max(1, Math.round(columnsProp));
  const pitch = PITCH[size];
  const shown = useRef(0);

  // Heights go straight to the elements: a render per drawing would be forty elements, eighteen times a second.
  useLayoutEffect(() => {
    const draw = (t: number) => {
      const bars = root.current?.children;
      if (!bars) return;
      for (let i = 0; i < bars.length; i++) {
        const height = levels ? (active ? (levels[i] ?? 0) : 0) : shown.current * hill(i, columns, t);
        (bars[i] as HTMLElement).style.height = `${Math.max(1, Math.round(clamp(height, 0, 1) * rows)) * pitch}px`;
      }
    };
    if (levels) return draw(0);
    const read = () => (active ? clamp(isMotionValue(level) ? level.get() : level, 0, 1) : 0);
    if (reduce) {
      // One still shape; its height follows the level.
      const settle = () => {
        shown.current = read();
        draw(0);
      };
      settle();
      return isMotionValue(level) ? level.on("change", settle) : undefined;
    }
    if (!inView) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (now - last >= FRAME) {
        last = now;
        shown.current += (read() - shown.current) * SMOOTHING;
        if (!active && shown.current < 0.02) shown.current = 0;
        draw(now / 1000);
      }
      if (active || shown.current > 0) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [levels, level, active, reduce, inView, columns, rows, pitch]);

  const dot: CSSProperties = {
    height: pitch,
    width: pitch,
    backgroundImage: "radial-gradient(circle, currentColor 31%, transparent 37%)",
    backgroundSize: `100% ${pitch}px`,
    backgroundPosition: "bottom",
  };
  return (
    <div
      role={rest["aria-label"] ? "img" : undefined}
      aria-hidden={rest["aria-label"] ? undefined : true}
      {...rest}
      ref={setRoot}
      data-state={active ? "active" : "idle"}
      className={`flex max-w-full items-end justify-center overflow-hidden [direction:ltr] ${className}`}
      style={{ height: rows * pitch, ...style }}
    >
      {Array.from({ length: columns }, (_, i) => (
        <span key={i} style={dot} />
      ))}
    </div>
  );
}
