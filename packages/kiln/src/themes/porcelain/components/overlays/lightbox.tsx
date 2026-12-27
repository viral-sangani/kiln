/*!
 * Kiln · Porcelain · Lightbox
 * Ported from beUI (https://github.com/starc007/ui-components), components/motion/morphing-lightbox.tsx @ 76c1804.
 * Copyright (c) 2026 Saurabh Chauhan. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: a native <dialog> opened with showModal() (src/core/modal.ts) that mounts where useLayerHost says,
 * instead of a fixed portal with its own focus scope; token utilities, with the viewer always in Dark; Kiln's Icon
 * buttons, controllable value and motion tokens; one live announcement for the image and its caption instead of two;
 * Escape zooms out before it closes; Previous and Next stay focusable at the ends; one component instead of the
 * compound parts.
 */
"use client";

import { createContext, useCallback, useContext, useId, useLayoutEffect, useRef, useState, type ComponentProps, type MouseEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, LayoutGroup, motion, useIsPresent, useMotionValue, type Variants } from "motion/react";
import { ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
import { useReduceMotion } from "../../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../../core/motion.js";
import { useControllableState } from "../../../../core/state.js";
import { useLayerHost } from "../../../../core/layer.js";
import { useModal } from "../../../../core/modal.js";
import { clamp } from "../../../../core/media.js";
import { IconButton } from "../actions/icon-button.js";

export interface LightboxImage {
  /** Unique key, also the open `value`. */
  id: string;
  /** The image's URL, for the thumbnail and the open view. */
  src: string;
  /** Alt text; also the caption when there is none. */
  alt: string;
  /** Intrinsic width in px. With `height`, it keeps the image's shape through the morph from its thumbnail. */
  width: number;
  /** Intrinsic height in px. */
  height: number;
  /** Text under the open image, e.g. "Harbour at dusk · Lisbon". Defaults to the alt text. */
  caption?: ReactNode;
}

export type LightboxColumns = 2 | 3 | 4;

type NativeSection = Omit<ComponentProps<"section">, "children" | "defaultValue" | "onChange">;

export interface LightboxProps extends NativeSection {
  /** The images, in order. Each needs a unique `id` and positive `width` and `height`. */
  images: LightboxImage[];
  /** The open image's id, or null when closed. Controlled. */
  value?: string | null;
  /** The image open at first, uncontrolled. */
  defaultValue?: string | null;
  /** Called with an image's id when it opens or the viewer moves to it, and with null when it closes. */
  onValueChange?: (id: string | null) => void;
  /** Names the gallery and the viewer, e.g. "Trip photos". */
  label?: string;
  /** Thumbnails per row at the widest; the grid drops to fewer in a narrow column. */
  columns?: LightboxColumns;
  /** Renders the open image's caption, e.g. with a date beside it. Defaults to its `caption`, then its alt text. */
  renderCaption?: (image: LightboxImage) => ReactNode;
  /** Classes for each thumbnail button. */
  thumbnailClassName?: string;
  /** The words it writes itself, e.g. { close: "Fermer" }. */
  labels?: Partial<LightboxLabels>;
  /** The gallery's <section>. */
  ref?: Ref<HTMLElement>;
}

/** The words Lightbox writes itself. */
export interface LightboxLabels {
  /** Names a thumbnail, from its image's alt text, e.g. (alt) => `Open ${alt}`. */
  open: (alt: string) => string;
  /** Names the viewer's close button. */
  close: string;
  /** Names the arrow to the previous image. */
  previous: string;
  /** Names the arrow to the next image. */
  next: string;
  /** Read before the caption, e.g. (n, count) => `Image ${n} of ${count}: `. */
  position: (n: number, count: number) => string;
  /** Names the zoom button while the image fits. */
  zoomIn: string;
  /** Names the zoom button while the image is zoomed. */
  zoomOut: string;
  /** How to pan a zoomed image, read with the zoom button. */
  panHelp: string;
  /** Shown in place of an image that failed to load: "This image couldn't be loaded." */
  failed: string;
}

const LABELS: LightboxLabels = {
  open: (alt) => `Open ${alt}`,
  close: "Close viewer",
  previous: "Previous image",
  next: "Next image",
  position: (n, count) => `Image ${n} of ${count}: `,
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  panHelp: "While zoomed in, drag the image to pan it, or keep this button focused and use the arrow keys.",
  failed: "This image couldn't be loaded.",
};
const LabelsContext = createContext(LABELS);

const COLUMNS: Record<LightboxColumns, string> = {
  2: "grid-cols-2",
  3: "grid-cols-2 @md:grid-cols-3",
  4: "grid-cols-2 @md:grid-cols-3 @2xl:grid-cols-4",
};

type Swap = { direction: -1 | 1; reduce: boolean };
// Paging needs a definite arrival: a tween, not a spring that creeps through its last pixels.
const SLIDE = { type: "tween", duration: 0.28, ease: easings.out } as const;
const swapVariants: Variants = {
  enter: ({ direction, reduce }: Swap) => ({ opacity: reduce ? 0 : 1, x: `${reduce ? 0 : direction * 100}%` }),
  visible: ({ reduce }: Swap) => ({ opacity: 1, x: "0%", transition: reduce ? { duration: durations.instant } : SLIDE }),
  exit: ({ direction, reduce }: Swap) => ({ opacity: reduce ? 0 : 1, x: `${reduce ? 0 : direction * -100}%`, transition: reduce ? { duration: durations.instant } : SLIDE }),
};
/** How far one arrow press pans a zoomed image, in px, and how far a swipe must travel to change images. */
const PAN_STEP = 40;
const SWIPE = 50;

export function Lightbox({
  images,
  value,
  defaultValue = null,
  onValueChange,
  label = "Image gallery",
  columns = 3,
  renderCaption,
  thumbnailClassName = "",
  labels: labelsProp,
  className = "",
  ref,
  ...rest
}: LightboxProps) {
  const labels = { ...LABELS, ...labelsProp };
  const reduce = useReduceMotion();
  const groupId = useId();
  const dialogId = useId();
  const [selected, setSelected] = useControllableState<string | null>(value, defaultValue, onValueChange);
  const index = images.findIndex((image) => image.id === selected);
  const image = images[index];
  const open = Boolean(image);
  const galleryRef = useRef<HTMLElement | null>(null);
  const thumbs = useRef(new Map<string, HTMLButtonElement>());
  const host = useLayerHost(galleryRef, open);

  const select = useCallback((id: string | null) => setSelected(id), [setSelected]);
  const move = (by: -1 | 1) => {
    const next = images[index + by];
    if (image && next) select(next.id);
  };
  const setGallery = (node: HTMLElement | null) => {
    galleryRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <LayoutGroup id={groupId}>
      <section {...rest} ref={setGallery} aria-label={label} className={`@container w-full ${className}`}>
        <ul className={`grid items-start gap-3 ${COLUMNS[columns]}`}>
          {images.map((item) => (
            <li key={item.id} className="min-w-0">
              <motion.button
                ref={(node: HTMLButtonElement | null) => {
                  if (node) thumbs.current.set(item.id, node);
                  else thumbs.current.delete(item.id);
                }}
                type="button"
                aria-label={labels.open(item.alt)}
                aria-haspopup="dialog"
                aria-expanded={item.id === selected}
                aria-controls={item.id === selected ? dialogId : undefined}
                onClick={() => select(item.id)}
                whileTap={reduce ? undefined : { scale: 0.98 }}
                transition={springs.snap}
                className={`relative block w-full overflow-hidden rounded-nested bg-inset outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page ${thumbnailClassName}`}
              >
                <motion.img
                  layoutId={reduce ? undefined : `${groupId}-${item.id}`}
                  src={item.src}
                  alt=""
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  draggable={false}
                  transition={springs.glide}
                  className="block h-auto w-full"
                />
              </motion.button>
            </li>
          ))}
        </ul>
      </section>
      {host.root &&
        createPortal(
          <LabelsContext.Provider value={labels}>
          <AnimatePresence>
            {image && (
              <LightboxViewer
                key="viewer"
                id={dialogId}
                label={label}
                image={image}
                index={index}
                count={images.length}
                layoutId={reduce ? undefined : `${groupId}-${image.id}`}
                reduce={reduce}
                renderCaption={renderCaption}
                close={() => select(null)}
                move={move}
                returnFocus={() => thumbs.current.get(image.id) ?? null}
              />
            )}
          </AnimatePresence>
          </LabelsContext.Provider>,
          host.root,
        )}
    </LayoutGroup>
  );
}

interface ViewerProps {
  id: string;
  label: string;
  image: LightboxImage;
  index: number;
  count: number;
  layoutId?: string;
  reduce: boolean;
  renderCaption?: (image: LightboxImage) => ReactNode;
  close: () => void;
  move: (by: -1 | 1) => void;
  returnFocus: () => HTMLElement | null;
}

function LightboxViewer({ id, label, image, index, count, layoutId, reduce, renderCaption, close, move, returnFocus }: ViewerProps) {
  const labels = useContext(LabelsContext);
  const present = useIsPresent();
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(false);
  const pressedGutter = useRef(false);
  const latestReturn = useRef(returnFocus);
  latestReturn.current = returnFocus;
  const modal = useModal(dialog, {
    active: present,
    onEscape: close,
    // Back to the thumbnail of whichever image is open when it closes.
    returnFocus: () => latestReturn.current(),
  });
  const caption = renderCaption ? renderCaption(image) : (image.caption ?? image.alt);
  const fadeIn = { duration: reduce ? durations.instant : durations.base, ease: easings.out };
  const fadeOut = { duration: reduce ? 0 : durations.fast, ease: easings.out };
  // A press that starts and ends on the space around the image and controls closes the viewer.
  const down = (e: PointerEvent<HTMLDivElement>) => {
    pressedGutter.current = !(e.target as Element).closest("[data-lightbox-content]");
  };
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if (pressedGutter.current && !(e.target as Element).closest("[data-lightbox-content]")) close();
    pressedGutter.current = false;
  };

  return (
    <dialog
      ref={dialog}
      id={id}
      aria-label={label}
      aria-modal="true"
      tabIndex={-1}
      data-closing={present ? undefined : ""}
      onKeyDown={(e) => {
        modal.onKeyDown(e);
        if (e.defaultPrevented) return;
        if (e.key === "Escape" && zoom) {
          // Escape zooms out first; the modal ignores a cancelled key.
          e.preventDefault();
          setZoom(false);
          return;
        }
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as Element).closest("input, textarea, select, [contenteditable]")) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      // Always Dark: photos read best on a dark ground, and every token below is checked there.
      className="dark fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible [container-type:size] border-0 bg-transparent p-0 text-ink outline-none backdrop:bg-transparent data-[closing]:pointer-events-none"
    >
      <motion.div aria-hidden className="absolute inset-0 bg-page/95" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: fadeOut }} transition={fadeIn} />
      <div className="absolute inset-3 flex flex-col sm:inset-6" onPointerDown={down} onClick={click}>
        <motion.div
          data-lightbox-content=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: fadeOut }}
          transition={fadeIn}
          className="flex items-center justify-between gap-3 self-stretch pb-3"
        >
          <span aria-hidden className="text-label tabular-nums text-ink-muted">
            {index + 1} / {count}
          </span>
          <IconButton aria-label={labels.close} variant="soft" onClick={close}>
            <X strokeWidth={1.75} />
          </IconButton>
        </motion.div>
        <LightboxFrame image={image} index={index} layoutId={layoutId} reduce={reduce} zoom={zoom} setZoom={setZoom} onSwipe={move} />
        <motion.div
          data-lightbox-content=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: fadeOut }}
          transition={fadeIn}
          className="flex items-center justify-between gap-3 pt-3"
        >
          <IconButton aria-label={labels.previous} variant="soft" aria-disabled={index <= 0 || undefined} onClick={() => move(-1)} className="aria-disabled:cursor-default aria-disabled:opacity-30">
            <ChevronLeft strokeWidth={1.75} />
          </IconButton>
          <div aria-hidden className="min-w-0 flex-1 text-center text-body leading-5 text-ink">
            {caption}
          </div>
          <IconButton aria-label={labels.next} variant="soft" aria-disabled={index >= count - 1 || undefined} onClick={() => move(1)} className="aria-disabled:cursor-default aria-disabled:opacity-30">
            <ChevronRight strokeWidth={1.75} />
          </IconButton>
        </motion.div>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {labels.position(index + 1, count)}
          {caption}
        </p>
      </div>
    </dialog>
  );
}

function LightboxFrame({
  image,
  index,
  layoutId,
  reduce,
  zoom,
  setZoom,
  onSwipe,
}: {
  image: LightboxImage;
  index: number;
  layoutId?: string;
  reduce: boolean;
  zoom: boolean;
  setZoom: (zoom: boolean) => void;
  onSwipe: (by: -1 | 1) => void;
}) {
  const present = useIsPresent();
  const [failed, setFailed] = useState(false);
  const session = `${image.id}-${image.src}`;
  const [selection, setSelection] = useState({ session, index, direction: 1 as -1 | 1 });
  const changed = selection.session !== session;
  const direction: -1 | 1 = changed ? (index < selection.index ? -1 : 1) : selection.direction;
  // The frame stays mounted for the shared-layout morph; only the image inside changes identity.
  if (changed) {
    setSelection({ session, index, direction });
    setFailed(false);
  }
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const bounds = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const panHelp = useId();
  const labels = useContext(LabelsContext);

  // A new image starts unzoomed and centred.
  useLayoutEffect(() => setZoom(false), [session, setZoom]);
  useLayoutEffect(() => {
    x.set(0);
    y.set(0);
    swipe.current = null;
  }, [session, zoom, x, y]);

  useLayoutEffect(() => {
    const measure = () => {
      if (!bounds.current || !box.current) return;
      const next = {
        x: Math.max(0, (box.current.clientWidth * 2 - bounds.current.clientWidth) / 2),
        y: Math.max(0, (box.current.clientHeight * 2 - bounds.current.clientHeight) / 2),
      };
      setPan((was) => (was.x === next.x && was.y === next.y ? was : next));
      x.set(clamp(x.get(), -next.x, next.x));
      y.set(clamp(y.get(), -next.y, next.y));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    if (bounds.current) observer.observe(bounds.current);
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, [x, y]);

  return (
    <div className="relative flex min-h-0 flex-1 items-center justify-center">
      <div ref={bounds} className="flex size-full items-center justify-center overflow-hidden rounded-panel">
        <motion.div
          ref={box}
          data-lightbox-content=""
          layoutId={layoutId}
          transition={springs.glide}
          className="relative flex max-h-full max-w-full items-center justify-center"
          style={{ aspectRatio: `${image.width} / ${image.height}`, width: `min(100%, calc((100cqh - 160px) * ${image.width / image.height}))` }}
        >
          <div className={`absolute inset-0 ${zoom ? "" : "overflow-hidden"}`}>
            <AnimatePresence initial={false} custom={{ direction, reduce }}>
              <motion.div key={session} custom={{ direction, reduce }} variants={swapVariants} initial="enter" animate="visible" exit="exit" className="absolute inset-0">
                <motion.img
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  draggable={false}
                  onError={() => {
                    if (present) setFailed(true);
                  }}
                  drag
                  dragListener={zoom}
                  dragConstraints={{ left: -pan.x, right: pan.x, top: -pan.y, bottom: pan.y }}
                  dragElastic={0.08}
                  dragMomentum={false}
                  animate={{ scale: zoom && present ? 2 : 1, ...(!present ? { x: 0, y: 0 } : {}) }}
                  transition={reduce ? { duration: 0 } : springs.glide}
                  onPointerDown={(event) => {
                    // Swiping the image keeps keyboard focus on the controls.
                    event.preventDefault();
                    if (!zoom && event.isPrimary) swipe.current = { x: event.clientX, y: event.clientY };
                  }}
                  onPointerUp={(event) => {
                    const start = swipe.current;
                    swipe.current = null;
                    if (!start || zoom) return;
                    const dx = event.clientX - start.x;
                    const dy = event.clientY - start.y;
                    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe(dx < 0 ? 1 : -1);
                  }}
                  onPointerCancel={() => {
                    swipe.current = null;
                  }}
                  className="block size-full select-none object-contain"
                  style={{ x, y, touchAction: zoom ? "none" : "pan-y", cursor: zoom ? "grab" : undefined }}
                />
              </motion.div>
            </AnimatePresence>
          </div>
          {failed && (
            <p role="status" className="absolute inset-0 flex items-center justify-center bg-inset p-4 text-center text-body text-ink">
              {labels.failed}
            </p>
          )}
        </motion.div>
      </div>
      <span data-lightbox-content="" className="absolute bottom-3 end-3">
        <IconButton
          aria-label={zoom ? labels.zoomOut : labels.zoomIn}
          aria-pressed={zoom}
          aria-describedby={panHelp}
          variant="soft"
          onKeyDown={(event) => {
            if (!zoom) return;
            const dx = event.key === "ArrowLeft" ? -PAN_STEP : event.key === "ArrowRight" ? PAN_STEP : 0;
            const dy = event.key === "ArrowUp" ? -PAN_STEP : event.key === "ArrowDown" ? PAN_STEP : 0;
            if (!dx && !dy) return;
            // The keys pan instead of paging while the image is zoomed.
            event.preventDefault();
            event.stopPropagation();
            x.set(clamp(x.get() - dx, -pan.x, pan.x));
            y.set(clamp(y.get() - dy, -pan.y, pan.y));
          }}
          onClick={() => setZoom(!zoom)}
          className="shadow-floating"
        >
          {zoom ? <Minus strokeWidth={1.75} /> : <Plus strokeWidth={1.75} />}
        </IconButton>
      </span>
      <span id={panHelp} className="sr-only">
        {labels.panHelp}
      </span>
    </div>
  );
}
