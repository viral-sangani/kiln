/*!
 * Kiln · Porcelain · ImageGeneration
 * Ported from beUI (https://github.com/starc007/ui-components), components/agents/image-generation.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the dot field is drawn in the AI accent on the AI wash; `fluid` in place of `size`, which means
 * height across Kiln; the resolution badge is opaque, 12 px and AA; failure reads in the critical ink; Kiln's Button
 * for Try again; the status mark swaps inline; Kiln's hover and reduced-motion hooks and motion tokens; English copy
 * without the message catalogue.
 */
"use client";

import { useEffect, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CircleAlert, RotateCcw } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../../core/motion.js";
import { useHoverCapable } from "../../../../core/media.js";
import { fillLabel } from "../../../../core/controls.js";
import { Button } from "../actions/button.js";

export type ImageGenerationStatus = "queued" | "generating" | "refining" | "complete" | "error";

type NativeDiv = Omit<ComponentProps<"div">, "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface ImageGenerationProps extends NativeDiv {
  /** The finished picture, e.g. an <img> with alt text, a <canvas> or a <video>. It fades in as the status nears complete. */
  children?: ReactNode;
  /** Where the generation is. Sets the dot field, the picture's blur and the status line. */
  status?: ImageGenerationStatus;
  /** Names the picture for screen readers. Defaults to the status and the prompt, e.g. "Image ready: a lighthouse at dawn". */
  label?: string;
  /** The prompt, shown in quotes under the status line, e.g. "A lighthouse at dawn, watercolour". */
  prompt?: string;
  /** The badge in the top-right corner, e.g. "1024 × 1536". Pass "" to hide it. */
  resolution?: string;
  /** The shape kept for the picture before it exists, as a CSS aspect ratio, e.g. "2 / 3". */
  aspectRatio?: CSSProperties["aspectRatio"];
  /** Fills its column. Off, it is at most 208 px wide, like a thumbnail in a chat. */
  fluid?: boolean;
  /** Lets the dense patch of dots follow a mouse over the field. */
  interactive?: boolean;
  /** Replaces the status line's text for the current status, e.g. "Upscaling". */
  statusText?: string;
  /** Shows the status line under the picture. */
  showStatus?: boolean;
  /** Called by the Try again button, which shows only when the status is "error". */
  onRetry?: () => void;
  /** Classes for the layer that holds the picture. */
  mediaClassName?: string;
  /** Classes for the status line. */
  statusClassName?: string;
  /** The words it writes itself, to translate them, e.g. `{ complete: "Bild fertig", retry: "Erneut versuchen" }`. */
  labels?: Partial<ImageGenerationLabels>;
}

/** Every word Image generation writes itself. */
export interface ImageGenerationLabels {
  /** The status line while queued: "Waiting to generate". */
  queued: string;
  /** The status line while generating: "Generating image". */
  generating: string;
  /** The status line while refining: "Refining details". */
  refining: string;
  /** The status line once complete: "Image ready". */
  complete: string;
  /** The status line when it failed: "Generation failed". */
  error: string;
  /** The button that calls `onRetry`: "Try again". */
  retry: string;
  /** The prompt under the status line, in quotes: "“{prompt}”". */
  prompt: string;
  /** The picture's name with a prompt and no `label`: "{status}: {prompt}". */
  name: string;
}

const DEFAULT_LABELS: ImageGenerationLabels = {
  queued: "Waiting to generate",
  generating: "Generating image",
  refining: "Refining details",
  complete: "Image ready",
  error: "Generation failed",
  retry: "Try again",
  prompt: "“{prompt}”",
  name: "{status}: {prompt}",
};

const MEDIA_STATE: Record<ImageGenerationStatus, { filter: string; opacity: number; scale: number }> = {
  queued: { filter: "blur(4px) saturate(0.75)", opacity: 0, scale: 1.02 },
  generating: { filter: "blur(3px) saturate(0.85)", opacity: 0, scale: 1.015 },
  refining: { filter: "blur(1.5px) saturate(0.95)", opacity: 0.62, scale: 1.005 },
  complete: { filter: "blur(0px) saturate(1)", opacity: 1, scale: 1 },
  error: { filter: "blur(2px) saturate(0.5)", opacity: 0.28, scale: 1 },
};

const FIELD_OPACITY: Record<ImageGenerationStatus, number> = { queued: 1, generating: 1, refining: 0.48, complete: 0, error: 0 };

const DOT_GAP = 10;
const SETTLE = { duration: 0.4, ease: easings.out };

/**
 * A placeholder for an image a model is making: a field of dots that swells around a drifting point while the image
 * is queued or generating, the picture sharpening through it as it refines, and a status line with the prompt.
 */
export function ImageGeneration({
  children,
  status = "generating",
  label,
  prompt,
  resolution = "1024 × 1024",
  aspectRatio = "1 / 1",
  fluid = false,
  interactive = true,
  statusText,
  showStatus = true,
  onRetry,
  mediaClassName = "",
  statusClassName = "",
  labels,
  className = "",
  ...rest
}: ImageGenerationProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const active = status === "queued" || status === "generating" || status === "refining";
  const media = MEDIA_STATE[status];
  const text = statusText ?? t[status];
  const name = label ?? (prompt ? fillLabel(t.name, { status: text, prompt }) : text);
  const mark = active ? "active" : status;

  return (
    <div {...rest} data-state={status} aria-busy={active || undefined} className={`w-full ${className}`}>
      <div className={fluid ? "w-full" : "mx-auto w-full max-w-52"}>
        <div role="img" aria-label={name} style={{ aspectRatio }} className="relative isolate w-full overflow-hidden rounded-panel bg-ai-wash">
          <motion.div
            aria-hidden
            initial={false}
            animate={reduce ? { opacity: media.opacity } : { filter: media.filter, opacity: media.opacity, scale: media.scale }}
            transition={reduce ? { duration: 0 } : SETTLE}
            className={`absolute inset-0 [&>*]:size-full [&>*]:object-cover ${mediaClassName}`}
          >
            {children}
          </motion.div>
          <AnimatePresence initial={false}>
            {active && (
              <motion.div
                key="field"
                aria-hidden
                initial={{ opacity: 0 }}
                animate={{ opacity: FIELD_OPACITY[status] }}
                exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.25, ease: easings.out } }}
                transition={reduce ? { duration: 0 } : SETTLE}
                className="absolute inset-0 overflow-hidden bg-ai-wash"
              >
                <ImageGenerationField interactive={interactive} reduce={reduce} />
              </motion.div>
            )}
          </AnimatePresence>
          {resolution && <span className="absolute end-2 top-2 z-10 rounded-chip bg-panel px-2 py-0.5 font-mono text-caption tabular-nums text-ink-muted shadow-hairline dark:bg-float">{resolution}</span>}
        </div>

        {(showStatus || prompt) && (
          <div className="mt-3 text-start">
            {showStatus && (
              <div aria-live="polite" className={`flex min-h-5 items-center gap-2 text-body font-medium ${status === "error" ? "text-critical-ink" : "text-ink"} ${statusClassName}`}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={mark}
                    aria-hidden
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6 }}
                    transition={{ duration: reduce ? durations.instant : durations.fast, ease: easings.out }}
                    className="flex size-3.5 items-center justify-center"
                  >
                    <StatusMark status={status} reduce={reduce} />
                  </motion.span>
                </AnimatePresence>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={text}
                    initial={reduce ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4 }}
                    transition={{ duration: reduce ? 0 : durations.fast, ease: easings.out }}
                  >
                    {text}
                  </motion.span>
                </AnimatePresence>
              </div>
            )}
            {prompt && <p className="mt-0.5 truncate text-caption text-ink-muted">{fillLabel(t.prompt, { prompt })}</p>}
          </div>
        )}

        {status === "error" && onRetry && (
          <Button variant="ghost" size="sm" leadingIcon={<RotateCcw strokeWidth={1.75} />} onClick={onRetry} className="mt-2">
            {t.retry}
          </Button>
        )}
      </div>
    </div>
  );
}

function StatusMark({ status, reduce }: { status: ImageGenerationStatus; reduce: boolean }) {
  if (status === "complete") return <Check className="size-3.5" strokeWidth={2} />;
  if (status === "error") return <CircleAlert className="size-3.5" strokeWidth={2} />;
  return (
    <motion.span
      animate={reduce ? undefined : { rotate: 360 }}
      transition={{ duration: 2.4, ease: easings.inOut, repeat: Number.POSITIVE_INFINITY }}
      className="grid size-3.5 grid-cols-2 place-items-center gap-0.5 text-ai"
    >
      <span className="size-1 rounded-micro bg-current" />
      <span className="size-1 rounded-micro bg-current opacity-55" />
      <span className="size-1 rounded-micro bg-current opacity-55" />
      <span className="size-1 rounded-micro bg-current" />
    </motion.span>
  );
}

/** The dot field: a grid of dots that grow, brighten and push apart around a point that drifts, or follows a mouse. */
function ImageGenerationField({ interactive, reduce }: { interactive: boolean; reduce: boolean }) {
  const canHover = useHoverCapable();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    let colour = "currentColor";
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, inside: false };
    const follows = interactive && canHover && !reduce;

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      if (!pointer.inside) {
        pointer.targetX = width / 2 + (reduce ? 0 : Math.sin(time / 1700) * width * 0.12);
        pointer.targetY = height / 2 + (reduce ? 0 : Math.cos(time / 2100) * height * 0.1);
      }
      const follow = reduce ? 1 : pointer.inside ? 0.16 : 0.045;
      pointer.x += (pointer.targetX - pointer.x) * follow;
      pointer.y += (pointer.targetY - pointer.y) * follow;
      const radius = Math.min(width, height) * 0.38;
      const columns = Math.ceil(width / DOT_GAP) + 1;
      const rows = Math.ceil(height / DOT_GAP) + 1;
      const offsetX = (width - (columns - 1) * DOT_GAP) / 2;
      const offsetY = (height - (rows - 1) * DOT_GAP) / 2;
      context.fillStyle = colour;
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const anchorX = offsetX + column * DOT_GAP;
          const anchorY = offsetY + row * DOT_GAP;
          const dx = anchorX - pointer.x;
          const dy = anchorY - pointer.y;
          const distance = Math.hypot(dx, dy);
          const near = Math.max(0, 1 - distance / radius);
          const influence = near * near * (3 - 2 * near);
          const push = influence * influence * 9;
          const x = anchorX + (distance > 0 ? dx / distance : 0) * push;
          const y = anchorY + (distance > 0 ? dy / distance : 0) * push;
          context.globalAlpha = 0.17 + influence * 0.72;
          context.beginPath();
          context.arc(x, y, 0.65 + influence * 0.85, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.globalAlpha = 1;
      if (!reduce) frame = window.requestAnimationFrame(draw);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width || canvas.clientWidth || 208;
      height = rect.height || canvas.clientHeight || 208;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      // The AI accent, read from the canvas's own colour so it follows Light and Dark.
      colour = window.getComputedStyle(canvas).color;
      pointer.x = pointer.targetX = width / 2;
      pointer.y = pointer.targetY = height / 2;
      // Sizing clears the canvas, and reduced motion has no frame loop to paint it again.
      if (reduce) draw(0);
    };
    const move = (event: PointerEvent) => {
      if (!follows) return;
      const rect = canvas.getBoundingClientRect();
      pointer.inside = true;
      pointer.targetX = event.clientX - rect.left;
      pointer.targetY = event.clientY - rect.top;
    };
    const leave = () => {
      pointer.inside = false;
    };

    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    resize();
    observer?.observe(canvas);
    canvas.addEventListener("pointermove", move, { passive: true });
    canvas.addEventListener("pointerleave", leave);
    draw(0);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [canHover, interactive, reduce]);

  return <canvas ref={canvasRef} className="absolute inset-0 size-full text-ai" />;
}
