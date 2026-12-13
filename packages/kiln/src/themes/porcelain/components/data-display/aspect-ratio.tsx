/*!
 * Kiln · Porcelain · Aspect ratio
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/aspect-ratio.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: token utilities and a Porcelain inset fill with rounded corners (`shape`); a ratio that is not a
 * finite positive number falls back to 1 instead of throwing; Kiln's motion tokens and reduced-motion hook.
 */
"use client";

import { createContext, useContext, useMemo, type ComponentProps, type ReactNode, type Ref } from "react";
import { motion } from "motion/react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { springs } from "../../../../core/motion.js";

export type AspectRatioShape = "panel" | "nested" | "square";

type AspectRatioContextValue = { ratio: number; animated: boolean };
const AspectRatioContext = createContext<AspectRatioContextValue | null>(null);

type NativeDiv = Omit<ComponentProps<"div">, "ref" | "children" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface AspectRatioProps extends NativeDiv {
  /** What fills the frame: an AspectRatioImage, a video, a map, a chart. It is laid over the frame edge to edge. */
  children?: ReactNode;
  /** Width divided by height, e.g. `16 / 9`, `4 / 3` or `1`. Change it and the frame morphs to the new shape. */
  ratio?: number;
  /** Morph to a new ratio on a spring. Reduced motion always changes at once. */
  animated?: boolean;
  /** Corner radius: "panel" (a card's), "nested" (inside a card) or "square". */
  shape?: AspectRatioShape;
  /** Classes for the layer that holds the content, e.g. "grid place-items-center" to centre a placeholder. */
  contentClassName?: string;
  ref?: Ref<HTMLDivElement>;
}

const SHAPES: Record<AspectRatioShape, string> = { panel: "rounded-panel", nested: "rounded-nested", square: "" };

/** A frame that keeps a width-to-height ratio at any width, and morphs smoothly when the ratio changes. */
export function AspectRatio({ ratio: ratioProp = 1, animated = true, shape = "nested", children, className = "", contentClassName = "", style, ref, ...rest }: AspectRatioProps) {
  const reduce = useReduceMotion();
  const ratio = Number.isFinite(ratioProp) && ratioProp > 0 ? ratioProp : 1;
  const enabled = animated && !reduce;
  const context = useMemo(() => ({ ratio, animated: enabled }), [ratio, enabled]);

  return (
    <AspectRatioContext.Provider value={context}>
      <motion.div
        {...rest}
        ref={ref}
        layout={enabled}
        transition={{ layout: springs.glide }}
        data-slot="aspect-ratio"
        className={`relative w-full min-w-0 overflow-hidden bg-inset ${SHAPES[shape]} ${className}`}
        style={{ ...style, aspectRatio: ratio }}
      >
        <div className={`absolute inset-0 ${contentClassName}`}>{children}</div>
      </motion.div>
    </AspectRatioContext.Provider>
  );
}

type NativeImg = Omit<ComponentProps<"img">, "ref" | "width" | "height" | "onAnimationStart" | "onAnimationEnd" | "onDrag" | "onDragStart" | "onDragEnd">;

export interface AspectRatioImageProps extends NativeImg {
  /** Describes the image for screen readers, e.g. "Harbour at dusk". Pass "" when it is decorative. */
  alt: string;
  /** The source's own width in px, e.g. 1600, so the crop is reserved before it loads. */
  width: number;
  /** The source's own height in px, e.g. 1067. Keep both accurate for the source. */
  height: number;
  ref?: Ref<HTMLImageElement>;
}

/**
 * An image that covers its AspectRatio frame. Its box keeps the source's own ratio, so while the frame morphs the
 * picture scales evenly instead of stretching.
 */
export function AspectRatioImage({ width, height, className = "", style, draggable = false, ref, ...rest }: AspectRatioImageProps) {
  const context = useContext(AspectRatioContext);
  const ratio = context?.ratio ?? 1;
  const own = Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0 ? width / height : ratio;
  const fillWidth = ratio >= own;

  return (
    <div className="absolute inset-0 grid grid-cols-1 grid-rows-1 place-items-center">
      <motion.img
        {...rest}
        ref={ref}
        width={width}
        height={height}
        draggable={draggable}
        layout={context?.animated ?? false}
        transition={{ layout: springs.glide }}
        className={`col-start-1 row-start-1 block max-w-none ${className}`}
        style={{ ...style, width: fillWidth ? "100%" : "auto", height: fillWidth ? "auto" : "100%" }}
      />
    </div>
  );
}
