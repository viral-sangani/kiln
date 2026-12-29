/*!
 * Kiln · Porcelain · Empty scenes
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/empty-states/empty-states.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Also from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/empty-states/empty-states-art.ts @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli.
 * Changed for Kiln: the drawing and its spring loop live in core/auth-states; shape colours are Porcelain token
 * utilities keyed by each shape's role; Kiln's SegmentedControl picks the scene, so the drawing stays mounted and
 * morphs (and the picker hides when there is one scene); scenes, copy and actions are props, with each action able to
 * return the next phase or a promise (the button shows its pending state until it settles, and a rejection returns to
 * the phase before); scene and phase each take a controlled or uncontrolled pair; invented sample copy; Kiln's
 * springs for the copy height; the pointer lean only with a fine pointer and motion allowed.
 */
"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../core/motion.js";
import { useControllableState } from "../../../core/state.js";
import { useHoverCapable } from "../../../core/media.js";
import { isThenable } from "../../../core/buttons.js";
import {
  EMPTY_SCENE_DELAYS,
  EMPTY_SCENE_FRAMES,
  EMPTY_SCENE_KINDS,
  EMPTY_SCENE_VIEW,
  authErrorMessage,
  createEmptySceneEngine,
  emptyScenePath,
  useAuthStepHeight,
  useAuthTask,
  type EmptySceneId,
  type EmptyScenePhase,
} from "../../../core/auth-states.js";
import { Button } from "../components/actions/button.js";
import { SegmentedControl } from "../components/choice/segmented-control.js";
import type { HeadingLevel } from "./parts.js";

/** Which drawing a scene uses: a search with no results, offline, an empty inbox or a missing page. */
export type EmptyScenesDrawing = EmptySceneId;
/** Where a scene is: the empty state, its action running, or the state the action led to. */
export type EmptyScenesPhase = EmptyScenePhase;
/** The phases an action can lead to. */
export type EmptyScenesSettled = Exclude<EmptyScenesPhase, "loading">;

export interface EmptyScenesCopy {
  /** The heading, e.g. "You're offline". */
  title: ReactNode;
  /** One or two lines under it, e.g. "Changes are kept on this device and sync when you reconnect." */
  description: ReactNode;
  /** The button's text, e.g. "Try again". */
  actionLabel: string;
}

export interface EmptyScenesScene {
  /** The drawing, which is also the scene's value, e.g. "offline". */
  id: EmptyScenesDrawing;
  /** The picker's label, e.g. "Offline". */
  label: string;
  /** What the empty state says, e.g. `{ title: "You're offline", description: "…", actionLabel: "Try again" }`. */
  idle: EmptyScenesCopy;
  /** What it says once the action has worked, e.g. `{ title: "Back online", description: "…", actionLabel: "Go offline" }`. */
  done: EmptyScenesCopy;
  /** The line shown while a promise from `onAction` runs, e.g. "Reconnecting…". */
  loading?: ReactNode;
  /**
   * Runs when the button is pressed, with the phase it was pressed in. Return the next phase, or nothing to switch
   * between idle and done; return a promise to show the pending state first, then the phase it resolves to (done
   * when it resolves to nothing). A rejection goes back to the phase before, e.g.
   * `(phase) => phase === "idle" ? reconnect() : "idle"`.
   */
  onAction?: (phase: EmptyScenesSettled) => void | EmptyScenesSettled | PromiseLike<void | EmptyScenesSettled>;
}

export interface EmptyScenesProps extends Omit<ComponentProps<"section">, "children"> {
  /** The scenes, in picker order (default: no results, offline, caught up and not found, with sample copy). */
  scenes?: EmptyScenesScene[];
  /** The scene shown, when you control it, e.g. "offline". */
  scene?: EmptyScenesDrawing;
  /** The scene shown first when uncontrolled (default the first scene). */
  defaultScene?: EmptyScenesDrawing;
  /** Called with the scene's id when the picker changes it. Choosing a scene also resets the phase to idle. */
  onSceneChange?: (scene: EmptyScenesDrawing) => void;
  /** The phase, when you control it, e.g. "loading" while your own request runs. */
  phase?: EmptyScenesPhase;
  /** The phase at first when uncontrolled (default "idle"). */
  defaultPhase?: EmptyScenesPhase;
  /** Called with each new phase: "loading" when an action's promise starts, then where it lands. */
  onPhaseChange?: (phase: EmptyScenesPhase) => void;
  /** Names the scene picker (default "Empty state"). */
  pickerLabel?: string;
  /** Heading level for the scene's title (default 2). */
  headingLevel?: HeadingLevel;
  className?: string;
}

const SAMPLE_SCENES: EmptyScenesScene[] = [
  {
    id: "search",
    label: "No results",
    idle: { title: "No results for “launch plan”", description: "Two filters are on: owner is you and status is archived.", actionLabel: "Clear filters" },
    done: { title: "9 results for “launch plan”", description: "Filters cleared. Showing matches from every owner and status.", actionLabel: "Restore filters" },
  },
  {
    id: "offline",
    label: "Offline",
    idle: { title: "You’re offline", description: "Changes are kept on this device and sync when you reconnect.", actionLabel: "Try again" },
    done: { title: "Back online", description: "Four changes synced just now.", actionLabel: "Go offline" },
    loading: "Reconnecting…",
  },
  {
    id: "inbox",
    label: "Caught up",
    idle: { title: "All caught up", description: "You’ve read everything in your inbox. New mail shows up here first.", actionLabel: "Check for mail" },
    done: { title: "Still all caught up", description: "Checked just now. Nothing new since this morning.", actionLabel: "Check again" },
    loading: "Checking for new mail…",
  },
  {
    id: "map",
    label: "Not found",
    idle: { title: "Page not found", description: "The link to /docs/onboarding is broken, or the page has moved.", actionLabel: "Find the page" },
    done: { title: "Found it in Archive", description: "Onboarding moved to /archive/onboarding in May.", actionLabel: "Show broken link" },
    loading: "Searching for the page…",
  },
];

// Each shape's role picks its colours. Lines and marks never fill.
const FILLED = [
  "data-[tone=outline]:fill-panel data-[tone=outline]:stroke-ink",
  "data-[tone=tuck]:fill-panel data-[tone=tuck]:stroke-rail-strong",
  "data-[tone=slot]:fill-panel data-[tone=slot]:stroke-rail-strong",
  "data-[tone=subtle]:fill-panel data-[tone=subtle]:stroke-rail-strong",
  "data-[tone=query]:fill-ink-faint data-[tone=query]:stroke-none",
  "data-[tone=bar]:fill-rail-strong data-[tone=bar]:stroke-none",
  "data-[tone=back]:fill-panel data-[tone=back]:stroke-ink-faint",
  "data-[tone=muted]:fill-panel data-[tone=muted]:stroke-ink-faint",
  "data-[tone=shade]:fill-inset data-[tone=shade]:stroke-ink",
  "data-[tone=dot]:fill-ink data-[tone=dot]:stroke-none",
  "data-[tone=ink]:fill-panel data-[tone=ink]:stroke-ink",
  "data-[tone=accent]:fill-panel data-[tone=accent]:stroke-ink",
  "data-[tone=success]:fill-panel data-[tone=success]:stroke-positive",
  "data-[tone=warning]:fill-panel data-[tone=warning]:stroke-caution",
].join(" ");
const LINE = [
  "fill-none",
  "data-[tone=outline]:stroke-ink data-[tone=ink]:stroke-ink data-[tone=accent]:stroke-ink data-[tone=shade]:stroke-ink",
  "data-[tone=tuck]:stroke-rail-strong data-[tone=slot]:stroke-rail-strong data-[tone=subtle]:stroke-rail-strong",
  "data-[tone=back]:stroke-ink-faint data-[tone=muted]:stroke-ink-faint",
  "data-[tone=query]:stroke-ink-faint data-[tone=bar]:stroke-rail-strong data-[tone=dot]:stroke-ink",
  "data-[tone=success]:stroke-positive data-[tone=warning]:stroke-caution",
].join(" ");
const shapeClass = (i: number) => (EMPTY_SCENE_KINDS[i] === "stroke" || EMPTY_SCENE_KINDS[i] === "mark" ? LINE : FILLED);

/** The path data a frame starts from, before the engine takes over. */
function firstPaint(scene: EmptySceneId, phase: EmptyScenePhase) {
  return EMPTY_SCENE_FRAMES[scene][phase].prims.map((prim, i) => {
    const { d, dash } = emptyScenePath(EMPTY_SCENE_KINDS[i]!, prim.geo, prim.fx[1]);
    return { d, dash, o: String(prim.fx[0]) };
  });
}

/**
 * One drawing for every empty state. Four scenes, a search with no results, offline, an empty inbox and a missing
 * page, are drawn from the same ten shapes, so picking another scene or pressing the action moves each shape to its
 * new place instead of swapping pictures. The copy and the button change with it, and a screen reader hears the
 * outcome.
 */
export function EmptyScenes({
  scenes = SAMPLE_SCENES,
  scene: sceneProp,
  defaultScene,
  onSceneChange,
  phase: phaseProp,
  defaultPhase = "idle",
  onPhaseChange,
  pickerLabel = "Empty state",
  headingLevel = 2,
  className = "",
  ...rest
}: EmptyScenesProps) {
  const Heading = `h${headingLevel}` as const;
  const id = useId();
  const reduce = useReduceMotion();
  const hover = useHoverCapable();
  const [sceneId, setSceneId] = useControllableState(sceneProp, defaultScene ?? scenes[0]?.id ?? "search", onSceneChange);
  const [phase, setPhase] = useControllableState(phaseProp, defaultPhase, onPhaseChange);
  const [settled, setSettled] = useState<EmptyScenesSettled>(phase === "loading" ? "idle" : phase);
  if (phase !== "loading" && phase !== settled) setSettled(phase);
  const [announcement, setAnnouncement] = useState<ReactNode>(null);
  const task = useAuthTask<"action">();

  const scene = scenes.find((item) => item.id === sceneId) ?? scenes[0] ?? SAMPLE_SCENES[0]!;
  const frame = EMPTY_SCENE_FRAMES[scene.id][phase];
  // While an action runs, the heading and button stay as they were and the line says what is happening.
  const copy = scene[settled];
  const line = phase === "loading" ? (scene.loading ?? copy.description) : copy.description;
  const { track, height } = useAuthStepHeight(`${scene.id}:${phase}`, reduce);

  const [initial] = useState(() => firstPaint(scene.id, phase));
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const ghosts = useRef<(SVGPathElement | null)[]>([]);
  const mainLayer = useRef<SVGGElement>(null);
  const ghostLayer = useRef<SVGGElement>(null);
  const engine = useRef<ReturnType<typeof createEmptySceneEngine> | null>(null);
  const shown = useRef({ scene: scene.id, phase });

  useEffect(() => {
    const main = mainLayer.current;
    const ghost = ghostLayer.current;
    const nodes = paths.current.filter((node): node is SVGPathElement => Boolean(node));
    const ghostNodes = ghosts.current.filter((node): node is SVGPathElement => Boolean(node));
    if (!main || !ghost || nodes.length !== EMPTY_SCENE_KINDS.length || ghostNodes.length !== EMPTY_SCENE_KINDS.length) return;
    const instance = createEmptySceneEngine({ paths: nodes, ghosts: ghostNodes, main, ghost }, EMPTY_SCENE_FRAMES[shown.current.scene][shown.current.phase]);
    engine.current = instance;
    return () => {
      instance.destroy();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    engine.current?.setParallax(hover && !reduce);
  }, [hover, reduce]);

  useEffect(() => {
    const before = shown.current;
    if (before.scene === scene.id && before.phase === phase) return;
    shown.current = { scene: scene.id, phase };
    engine.current?.go(EMPTY_SCENE_FRAMES[scene.id][phase], before.scene !== scene.id, reduce);
  }, [scene.id, phase, reduce]);

  const choose = (next: string) => {
    if (next === scene.id) return;
    task.cancel();
    setSceneId(next as EmptyScenesDrawing);
    setPhase("idle");
    setAnnouncement(null);
  };

  const act = () => {
    if (phase === "loading") return;
    const from = phase;
    const target = scene;
    const toggle: EmptyScenesSettled = from === "idle" ? "done" : "idle";
    let waited = false;
    const land = (next: EmptyScenesSettled) => {
      setPhase(next);
      setAnnouncement(
        <>
          {target[next].title}. {target[next].description}
        </>,
      );
    };
    task.start(
      "action",
      () => {
        const result = target.onAction ? target.onAction(from) : undefined;
        if (isThenable(result)) {
          waited = true;
          setPhase("loading");
          setAnnouncement(target.loading ?? null);
        }
        return result;
      },
      (value) => land(value === "idle" || value === "done" ? value : waited ? "done" : toggle),
      (reason) => {
        setPhase(from);
        setAnnouncement(authErrorMessage(reason));
      },
    );
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    engine.current?.pointer(((event.clientX - rect.left) / rect.width - 0.5) * 2, ((event.clientY - rect.top) / rect.height - 0.5) * 2);
  };

  const rise = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0 } } }
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -6, transition: { duration: durations.fast, ease: easings.out } },
      };
  const textIn = (delay: number) => ({ duration: durations.slow, ease: easings.out, delay: reduce ? 0 : delay });
  const titleKey = `${scene.id}:${settled}`;
  const lineKey = `${scene.id}:${phase === "loading" ? "loading" : settled}`;

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`@container w-full min-w-0 rounded-panel-lg bg-panel kiln-glass-panel text-ink shadow-resting ${className}`}
      {...rest}
    >
      <div className="flex flex-col items-center gap-6 px-4 py-6 @md:gap-7 @md:px-10 @md:py-10">
        {scenes.length > 1 && (
          // Labels keep their width; on a narrow card the picker scrolls sideways instead of cutting them short.
          <div className="max-w-full overflow-x-auto p-1 [scrollbar-width:none]">
            <div className="mx-auto w-max">
              <SegmentedControl
                size="sm"
                aria-label={pickerLabel}
                className="@max-sm:[&_[role=radio]]:px-1.5"
                options={scenes.map((item) => ({ value: item.id, label: item.label }))}
                value={scene.id}
                onValueChange={choose}
              />
            </div>
          </div>
        )}

        <div
          className="aspect-[320/216] w-full max-w-[360px]"
          onPointerMove={onPointerMove}
          onPointerLeave={() => engine.current?.pointer(0, 0)}
        >
          <svg
            viewBox={`0 0 ${EMPTY_SCENE_VIEW.width} ${EMPTY_SCENE_VIEW.height}`}
            role="img"
            aria-label={frame.label}
            className="block size-full overflow-visible"
          >
            <g ref={ghostLayer} opacity={0} aria-hidden>
              {EMPTY_SCENE_KINDS.map((kind, i) => (
                <path
                  key={i}
                  ref={(node) => {
                    ghosts.current[i] = node;
                  }}
                  data-kind={kind}
                  d=""
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  className={shapeClass(i)}
                />
              ))}
            </g>
            <g ref={mainLayer}>
              {initial.map((item, i) => (
                <path
                  key={i}
                  ref={(node) => {
                    paths.current[i] = node;
                  }}
                  data-kind={EMPTY_SCENE_KINDS[i]}
                  data-tone={frame.prims[i]!.tone}
                  d={item.d}
                  opacity={item.o}
                  strokeDasharray={item.dash}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  style={reduce ? undefined : { transitionDelay: `${EMPTY_SCENE_DELAYS[i]}s` }}
                  className={`${shapeClass(i)} ${reduce ? "" : "transition-[fill,stroke] duration-300 ease-out"}`}
                />
              ))}
            </g>
          </svg>
        </div>

        <div className="flex w-full flex-col items-center gap-4 text-center">
          <motion.div className="w-full overflow-hidden" style={{ height }}>
            <div ref={track} className="grid gap-1.5 px-2">
              <Heading id={`${id}-title`} className="relative text-balance text-title-sm font-medium leading-6 tracking-[-0.01em] tabular-nums text-ink">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={titleKey} className="block" {...rise} transition={textIn(0.06)}>
                    {copy.title}
                  </motion.span>
                </AnimatePresence>
              </Heading>
              <p className="relative mx-auto max-w-[40ch] text-pretty text-body leading-5 text-ink-muted">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={lineKey} className="block" {...rise} transition={textIn(0.1)}>
                    {line}
                  </motion.span>
                </AnimatePresence>
              </p>
            </div>
          </motion.div>
          <Button size="sm" onClick={act} loading={phase === "loading"}>
            {copy.actionLabel}
          </Button>
        </div>
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </div>
    </section>
  );
}
