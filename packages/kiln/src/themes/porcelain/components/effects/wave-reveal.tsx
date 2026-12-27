/*!
 * Kiln · Porcelain · Wave reveal
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/wave-reveal.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the colours come from theme tokens through `palette` (as Shader background's do), with Kiln's glint
 * for the bright core, instead of hard-coded hexes; the wave front, its soft seam, the coloured band and the edge glow
 * are kept, while the SVG lens and ripple filters and the canvas sparks are left out, so it paints with CSS masks
 * alone; Kiln's focus helper hands focus to the incoming screen; the shared reduced-motion hook (a short cross-fade)
 * and Kiln's motion tokens.
 */
"use client";

import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode, type Ref, type RefObject } from "react";
import { animate, cubicBezier, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { easings, springs } from "../../../../core/motion.js";
import { tabbables } from "../../../../core/modal.js";

export type WaveRevealType = "vertical" | "horizontal" | "center";
export type WaveRevealPalette = "viz" | "signal" | "ai";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface WaveRevealProps extends NativeDiv {
  /** The first screen, shown while `revealed` is false, e.g. a checkout summary with a Pay button. */
  children: ReactNode;
  /** The screen the wave carries in when `revealed` turns true, e.g. the payment confirmation. */
  revealedContent: ReactNode;
  /** Which screen shows. Flip it to play the wave; flipping it back plays the wave again toward the first screen. */
  revealed: boolean;
  /** The wave's shape: a wide arc travelling up ("vertical"), a tall arc travelling sideways ("horizontal"), or a ring from the centre. */
  type?: WaveRevealType;
  /** Where the wave leaves from, e.g. the confirm button's ref. Without it, it leaves from the last press inside, else
   *  from the bottom edge, the left edge or the centre. */
  sourceRef?: RefObject<HTMLElement | null>;
  /** Seconds the wave takes to cross, e.g. 1.2. A short gather before it and the fading edge glow after add about 1.3 s. */
  duration?: number;
  /** Which tokens colour the wave: the chart hues ("viz"), the accent family ("signal") or the AI accent ("ai"). */
  palette?: WaveRevealPalette;
  /** Called when a wave has finished, with the `revealed` value it carried in, e.g. to move focus or log the step. */
  onRevealComplete?: (revealed: boolean) => void;
  ref?: Ref<HTMLDivElement>;
}

const PALETTES: Record<WaveRevealPalette, readonly string[]> = {
  viz: ["var(--kiln-viz-4)", "var(--kiln-viz-1)", "var(--kiln-viz-5)", "var(--kiln-viz-2)", "var(--kiln-viz-3)"],
  signal: ["var(--kiln-viz-3)", "var(--kiln-signal)", "var(--kiln-ai)", "var(--kiln-signal-wash)", "var(--kiln-viz-1)"],
  ai: ["var(--kiln-ai-wash)", "var(--kiln-ai)", "var(--kiln-signal)", "var(--kiln-ai-ink)", "var(--kiln-viz-5)"],
};

/** Anticipation: the screen pulls toward the source and light gathers there. */
const GATHER = 0.42;
/** How long the edge glow stays after the front has left. */
const LINGER = 0.9;
const REDUCED = 0.2;
const PULL = 0.962;
/** The soft seam between the two screens, the colour reaching ahead of the front and trailing behind it, in px. */
const SEAM = 24;
const LEAD = 110;
const TAIL = 280;
/** Extra travel past the farthest corner, so the colour fully leaves. */
const OVERSHOOT = 140;
/** The edge glow's width, in px. */
const RIM = 18;
/** How much wider (vertical) or taller (horizontal) the arc is than deep. */
const ARC = 1.45;
const BLUR = 8;
/** The colour layers reach this far past the box, so their soft edges never show a bare line. */
const PAD = 24;
/** The front leaves briskly and eases as it reaches the far edge, like a wave spreading from a touch. */
const WAVE_EASE = cubicBezier(0.3, 0.1, 0.3, 1);

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (edge0: number, edge1: number, value: number) => {
  const x = clamp01((value - edge0) / (edge1 - edge0));
  return x * x * (3 - 2 * x);
};
/** A mask colour at `alpha` (masks read only alpha). */
const a = (alpha: number) => `color-mix(in srgb, black ${(alpha * 100).toFixed(0)}%, transparent)`;
/** The palette as stops that wrap seamlessly, `times` over. */
const loop = (colors: readonly string[], times = 1) => [...Array.from({ length: times }, () => colors).flat(), colors[0]].join(", ");

/** A radial gradient on the wave's ellipse; stops are px from the front, positive ahead of it. */
function ellipse(rx: number, ry: number, ox: number, oy: number, ax: number, stops: [number, string][]) {
  const list = stops.map(([offset, color]) => `${color} ${Math.max(0, rx + offset * ax).toFixed(1)}px`).join(", ");
  return `radial-gradient(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px, ${list})`;
}

type Run = { id: number; target: boolean };

/**
 * Two screens in one box, such as a form and its confirmation: flipping `revealed` sends a coloured wave out from the
 * button that was pressed, carrying the second screen in behind its front and leaving a glow on the edges. Only the
 * screen on show is in the accessibility tree and the tab order, and focus moves with it; reduced motion cross-fades.
 */
export function WaveReveal({
  children,
  revealedContent,
  revealed,
  type = "vertical",
  sourceRef,
  duration = 1.6,
  palette = "viz",
  onRevealComplete,
  className = "",
  onPointerDownCapture,
  ref,
  ...rest
}: WaveRevealProps) {
  const reduce = useReduceMotion();
  const colors = PALETTES[palette];

  // `shown` is the settled screen; a run carries the other one in over it.
  const [shown, setShown] = useState(revealed);
  const [run, setRun] = useState<Run | null>(null);
  const [lastRevealed, setLastRevealed] = useState(revealed);
  if (revealed !== lastRevealed) {
    setLastRevealed(revealed);
    setRun((current) => ({ id: (current?.id ?? 0) + 1, target: revealed }));
  }
  const target = run ? run.target : shown;

  const stage = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([null, null]);
  const press = useRef<{ x: number; y: number; at: number } | null>(null);
  const done = useRef(onRevealComplete);
  useLayoutEffect(() => {
    done.current = onRevealComplete;
  });

  // The run's geometry, in px from the stage's top-left corner, and its clock: gather, then travel, then linger.
  const ox = useMotionValue(0);
  const oy = useMotionValue(0);
  const ax = useMotionValue(ARC);
  const ay = useMotionValue(1);
  const reach = useMotionValue(1);
  const travel = useMotionValue(duration);
  const t = useMotionValue(0);
  const fade = useMotionValue(1);
  const scale = useMotionValue(1);

  const progress = useTransform(() => clamp01((t.get() - GATHER) / travel.get()));
  const radius = useTransform(() => Math.max(0.5, WAVE_EASE(progress.get()) * reach.get()));
  const rx = useTransform(() => radius.get() * ax.get());
  const ry = useTransform(() => radius.get() * ay.get());
  const released = useTransform(() => smooth(GATHER, GATHER + 0.14, t.get()));
  const bandOpacity = useTransform(() => released.get() * (1 - smooth(0.62, 1, progress.get())));
  // The core only lights once the front has room, so the first frames are not a bright disc.
  const coreOpacity = useTransform(() => bandOpacity.get() * smooth(24, 110, radius.get()));
  const rimOpacity = useTransform(() => released.get() * (1 - smooth(0, LINGER, t.get() - GATHER - travel.get())));
  const gatherOpacity = useTransform(() => 0.55 * smooth(0, GATHER, t.get()) * (1 - smooth(GATHER, GATHER + 0.3, t.get())));
  const gatherScale = useTransform(() => 0.55 + 0.45 * smooth(0, GATHER, t.get()));

  const shape = (stops: [number, string][], pad = 0) => ellipse(rx.get(), ry.get(), ox.get() + pad, oy.get() + pad, ax.get(), stops);
  const insideMask = useTransform(() => shape([[-SEAM, "black"], [0, "transparent"]]));
  const outsideMask = useTransform(() => shape([[-SEAM, "transparent"], [0, "black"]]));
  // The colour is strongest toward the box's edges and lighter over its middle, so the content stays readable through it.
  const bandMask = useTransform(
    () =>
      `${shape(
        [
          [-TAIL, a(0)],
          [-TAIL * 0.72, a(0.14)],
          [-TAIL * 0.42, a(0.45)],
          [-TAIL * 0.14, a(0.84)],
          [0, a(0.97)],
          [LEAD * 0.22, a(0.6)],
          [LEAD * 0.58, a(0.2)],
          [LEAD, a(0)],
        ],
        PAD,
      )}, radial-gradient(closest-side at 50% 50%, ${a(0.62)} 35%, black 100%)`,
  );
  const coreMask = useTransform(() => shape([[-36, a(0)], [-10, a(0.55)], [2, a(0.8)], [14, a(0)]], PAD));
  const blurMask = useTransform(() => shape([[-320, a(0)], [-230, a(0.2)], [-110, a(0.7)], [0, a(1)], [40, a(0.55)], [95, a(0)]]));
  const reached = useTransform(() => shape([[LEAD * 0.25, "black"], [LEAD * 0.7, "transparent"]]));
  const ahead = `color-mix(in oklab, ${colors[2]} 55%, transparent)`;
  const behind = `color-mix(in oklab, ${colors[4]} 50%, transparent)`;
  const tints = useTransform(() => shape([[-160, "transparent"], [-84, behind], [-24, "transparent"], [8, "transparent"], [32, ahead], [84, "transparent"]], PAD));
  const once = loop(colors);
  const twice = loop(colors, 2);
  // The colour flows along the front as it travels.
  const bandFill = useTransform(() => {
    if (type === "center") return `${tints.get()}, conic-gradient(from ${(t.get() * 40).toFixed(1)}deg at ${(ox.get() + PAD).toFixed(1)}px ${(oy.get() + PAD).toFixed(1)}px, ${once})`;
    const flow = ((t.get() * 9) % 100).toFixed(2);
    return type === "vertical" ? `${tints.get()}, linear-gradient(90deg, ${twice}) ${flow}% 0 / 200% 100%` : `${tints.get()}, linear-gradient(180deg, ${twice}) 0 ${flow}% / 100% 200%`;
  });
  const rimFill = useTransform(() => `conic-gradient(from ${(t.get() * 55).toFixed(1)}deg at 50% 50%, ${once})`);
  const hairFill = useTransform(() => `linear-gradient(color-mix(in oklab, var(--kiln-glint) 60%, transparent), color-mix(in oklab, var(--kiln-glint) 60%, transparent)), ${rimFill.get()}`);
  // An uneven rim: lumps of thickness that drift around the edge.
  const lumps = useTransform(
    () => `conic-gradient(from ${(-t.get() * 25).toFixed(1)}deg at 50% 50%, ${a(0.35)}, black 10%, ${a(0.5)} 24%, black 41%, ${a(0.3)} 57%, black 73%, ${a(0.55)} 86%, ${a(0.35)})`,
  );
  const edges = `linear-gradient(to right, black, ${a(0.45)} ${RIM * 0.45}px, transparent ${RIM}px, transparent calc(100% - ${RIM}px), ${a(0.45)} calc(100% - ${RIM * 0.45}px), black), linear-gradient(to bottom, black, ${a(0.45)} ${RIM * 0.45}px, transparent ${RIM}px, transparent calc(100% - ${RIM}px), ${a(0.45)} calc(100% - ${RIM * 0.45}px), black)`;
  const rimMask = useTransform(() => `${reached.get()}, ${lumps.get()}, ${edges}`);
  const hairMask = useTransform(() => `${reached.get()}, linear-gradient(black, black), linear-gradient(black, black)`);
  const gatherFill = `radial-gradient(circle, color-mix(in oklab, var(--kiln-glint) 90%, transparent) 0%, ${colors[0]} 22%, ${colors[2]} 42%, transparent 70%)`;
  const transformOrigin = useTransform(() => `${ox.get()}px ${oy.get()}px`);
  const fadeIn = useTransform(fade, (value) => 1 - value);

  useLayoutEffect(() => {
    if (!run) return;
    const node = stage.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const width = node.offsetWidth;
    const height = node.offsetHeight;
    const zoom = rect.width > 0 ? width / rect.width : 1;

    let x = type === "horizontal" ? 0 : width / 2;
    let y = type === "vertical" ? height : height / 2;
    const source = sourceRef?.current;
    const pressed = press.current;
    if (type !== "center" && source) {
      const box = source.getBoundingClientRect();
      x = (box.left + box.width / 2 - rect.left) * zoom;
      y = (box.top + box.height / 2 - rect.top) * zoom;
    } else if (type !== "center" && pressed && performance.now() - pressed.at < 1500) {
      x = (pressed.x - rect.left) * zoom;
      y = (pressed.y - rect.top) * zoom;
    }
    press.current = null;

    const arcX = type === "vertical" ? ARC : 1;
    const arcY = type === "horizontal" ? ARC : 1;
    let far = 0;
    for (const [cx, cy] of [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ] as const) {
      far = Math.max(far, Math.hypot((cx - x) / arcX, (cy - y) / arcY));
    }
    ox.set(x);
    oy.set(y);
    ax.set(arcX);
    ay.set(arcY);
    reach.set(far + OVERSHOOT);
    travel.set(duration);

    // Hand focus to the incoming screen when it was in the outgoing one.
    const incoming = layers.current[run.target ? 1 : 0];
    const outgoing = layers.current[run.target ? 0 : 1];
    if (incoming && outgoing?.contains(document.activeElement)) {
      const first = tabbables(incoming)[0];
      if (first) first.focus({ preventScroll: true });
      else {
        incoming.setAttribute("tabindex", "-1");
        incoming.focus({ preventScroll: true });
      }
    }

    const finish = () => {
      setShown(run.target);
      setRun((current) => (current?.id === run.id ? null : current));
      done.current?.(run.target);
    };

    if (reduce) {
      fade.set(1);
      const crossfade = animate(fade, 0, { duration: REDUCED, ease: "linear", onComplete: finish });
      return () => crossfade.stop();
    }

    t.set(0);
    const pull = animate(scale, PULL, { duration: GATHER, ease: easings.out, onComplete: () => void animate(scale, 1, springs.snap) });
    const clock = animate(t, GATHER + duration + LINGER, { duration: GATHER + duration + LINGER, ease: "linear", onComplete: finish });
    return () => {
      pull.stop();
      clock.stop();
      scale.set(1);
    };
  }, [run, type, sourceRef, duration, reduce, ox, oy, ax, ay, reach, travel, t, fade, scale]);

  const layer = (index: 0 | 1, content: ReactNode) => {
    const isTarget = (index === 1) === target;
    const visible = isTarget || run !== null;
    const mask = run && !reduce ? (isTarget ? insideMask : outsideMask) : undefined;
    let opacity: MotionValue<number> | number = 1;
    if (run && reduce) opacity = isTarget ? fadeIn : fade;
    return (
      <motion.div
        ref={(node: HTMLDivElement | null) => {
          layers.current[index] = node;
        }}
        aria-hidden={isTarget ? undefined : true}
        inert={!isTarget}
        className={`outline-none [grid-area:1/1] ${visible ? "" : "invisible"}`}
        style={{ maskImage: mask, WebkitMaskImage: mask, opacity }}
      >
        {content}
      </motion.div>
    );
  };

  const wave = run !== null && !reduce;
  return (
    <motion.div
      {...rest}
      ref={ref}
      className={`relative isolate overflow-hidden ${className}`}
      style={{ scale, transformOrigin }}
      onPointerDownCapture={(event) => {
        press.current = { x: event.clientX, y: event.clientY, at: performance.now() };
        onPointerDownCapture?.(event);
      }}
    >
      <div ref={stage} className="grid">
        {layer(0, children)}
        {layer(1, revealedContent)}
      </div>

      {wave && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit]">
          {/* Blur under the front, strongest at it and trailing far behind. */}
          <motion.div className="absolute inset-0" style={{ maskImage: blurMask, WebkitMaskImage: blurMask, opacity: bandOpacity, backdropFilter: `blur(${BLUR}px)` }} />
          <div className="absolute" style={{ inset: -PAD }}>
            {/* A soft lead ahead, a long tail behind. */}
            <motion.div className="absolute inset-0" style={{ background: bandFill, maskImage: bandMask, WebkitMaskImage: bandMask, maskComposite: "intersect", opacity: bandOpacity }} />
            {/* A bright core right at the front. */}
            <motion.div className="absolute inset-0 bg-glint" style={{ maskImage: coreMask, WebkitMaskImage: coreMask, opacity: coreOpacity }} />
          </div>
          {/* The glow left on the edges, uneven and drifting, with a hairline. */}
          <motion.div className="absolute inset-0 rounded-[inherit]" style={{ background: rimFill, maskImage: rimMask, maskComposite: "intersect, intersect, add", opacity: rimOpacity }} />
          <motion.div
            className="absolute inset-0 rounded-[inherit] p-[1.5px]"
            style={{ background: hairFill, maskImage: hairMask, maskClip: "border-box, content-box, border-box", maskComposite: "intersect, exclude", opacity: rimOpacity }}
          />
          {/* Light gathering at the source before the wave leaves. */}
          <motion.div className="absolute size-28 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[10px]" style={{ left: ox, top: oy, background: gatherFill, opacity: gatherOpacity, scale: gatherScale }} />
        </div>
      )}
    </motion.div>
  );
}
