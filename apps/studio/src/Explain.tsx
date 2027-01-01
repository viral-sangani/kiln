"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Button, Dialog, IconButton, Input, Popover, Textarea, toast } from "@kilnui/react/porcelain";
import {
  CircleCheck,
  Hand,
  MessageCirclePlus,
  Minus,
  MousePointer2,
  Pencil,
  Plus,
  Redo2,
  Scan,
  Undo2,
  X,
} from "lucide-react";
import type { Explanation, Sketch } from "../server/schema";
import type { Project, Thread } from "./model";
import type { Commit } from "./client";
import { zoomAt, type Camera, type Point } from "./CanvasGeometry";
import { objects } from "./explanation";
import { add, arrange, zero } from "./ExplainGeometry";
import { ExplainGraphic } from "./ExplainGraphic";
import { Discussion } from "./Discussion";

const tools = [
  ["select", "Select or move (V)", MousePointer2],
  ["pan", "Pan (H)", Hand],
  ["draw", "Draw (P)", Pencil],
  ["ask", "Ask about an object (C)", MessageCirclePlus],
] as const;
type Mode = (typeof tools)[number][0];
type Gesture = {
  start: Point;
  camera: Camera;
  object?: string;
  sketch: Sketch;
  moved: boolean;
  next?: Sketch;
  distance?: number;
};

function moveNode(sketch: Sketch, id: string, delta: Point) {
  return { ...sketch, offsets: { ...sketch.offsets, [id]: add(sketch.offsets[id] ?? zero, delta) } };
}

export function ExplainInput({ p, commit, close }: { p: Project; commit: Commit; close: () => void }) {
  const [source, change] = useState(() => JSON.stringify(p.explanation, null, 2));
  const [busy, setBusy] = useState(false);
  const pair = p.explanation?.charts?.find(
    (c) =>
      c.points.length === 2 &&
      c.points.every((p) => p.edge && p.weight !== undefined) &&
      c.points[0].weight! + c.points[1].weight! === 100,
  );
  const [share, setShare] = useState(String(pair?.points[0].weight ?? ""));
  const [manual, setManual] = useState(false);
  const invalidShare = !!pair && !manual && (!share.trim() || Number(share) < 0 || Number(share) > 100);
  function adjust(value: string) {
    if (!pair) return;
    setShare(value);
    if (!value.trim() || Number(value) < 0 || Number(value) > 100) return;
    const copy = structuredClone(p.explanation!);
    const points = copy.charts!.find((c) => c.id === pair.id)!.points;
    points[0].weight = Number(value);
    points[1].weight = 100 - Number(value);
    change(JSON.stringify(copy, null, 2));
  }
  const [error, showError] = useState("");
  const initial = useRef(JSON.stringify(p.explanation));
  async function save() {
    let explanation: Explanation;
    try {
      explanation = JSON.parse(source);
      if (!explanation || typeof explanation !== "object" || Array.isArray(explanation)) throw Error();
    } catch {
      showError("Enter a JSON object.");
      return;
    }
    if (JSON.stringify(p.explanation) !== initial.current) {
      showError("The agent updated the board. Reopen to edit the latest input.");
      return;
    }
    setBusy(true);
    const ids = new Set(Array.isArray(explanation.nodes) ? explanation.nodes.map((n) => n?.id) : []);
    const sketch = p.sketch && {
      ...p.sketch,
      offsets: Object.fromEntries(Object.entries(p.sketch.offsets).filter(([id]) => ids.has(id))),
    };
    const ok = await commit({ action: "patch", changes: { explanation, sketch } });
    if (ok) close();
    else showError("Check your input and try again.");
    setBusy(false);
  }
  return (
    <Dialog
      title="Agent input"
      size="lg"
      open
      onOpenChange={(v) => !v && close()}
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button disabled={busy || invalidShare} onClick={save}>
            Update board
          </Button>
        </>
      }
    >
      <p className="mb-4 text-body text-ink-muted">
        Ask your project agent to update this board with kiln_explain, or edit its data here. Keep the IDs of
        objects with open questions.
      </p>
      {pair && !manual && (
        <Input
          type="number"
          min={0}
          max={100}
          label={pair.points[0].label + " (%)"}
          error={invalidShare ? "Enter a percentage between 0 and 100." : undefined}
          value={share}
          onValueChange={adjust}
          className="mb-3"
        />
      )}
      <Textarea
        label="Diagram and chart data"
        size="sm"
        className="[&_textarea]:font-mono"
        value={source}
        onValueChange={(s) => {
          change(s);
          setManual(true);
          showError("");
        }}
        autoGrow={false}
        rows={14}
        spellCheck={false}
        error={error || undefined}
      />
    </Dialog>
  );
}

type Props = {
  p: Project;
  commit: Commit;
  jump: number;
  person: { id: string; name: string };
  assistant?: string;
  saving: boolean;
};
export function ExplainBoard({ p, commit, jump, person, assistant, saving }: Props) {
  const doc = p.explanation!;
  const viewport = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ width: 0, height: 0 });
  const [mode, setMode] = useState<Mode>("select");
  const [pin, setPin] = useState<string>();
  const [custom, setCamera] = useState<Camera>();
  const [preview, setPreview] = useState<Sketch>();
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const narrow = size.width < 620;
  const sketch: Sketch = preview ?? p.sketch ?? { vertical: narrow, strokes: [], offsets: {} };
  const layout = arrange(doc, sketch);
  const labels = objects(doc);
  const box = layout.bbox;
  const fitScale = Math.min(
    1.22,
    Math.max(0.05, (size.width - 14) / (box.right - box.left)),
    Math.max(0.05, (size.height - 12) / (box.bottom - box.top)),
  );
  const camera = custom ?? {
    x: (size.width - (box.right + box.left) * fitScale) / 2,
    y: (size.height - (box.bottom + box.top) * fitScale) / 2,
    zoom: fitScale,
  };
  const { x, y, zoom } = camera;
  const center = { x: size.width / 2, y: size.height / 2 };
  const pins = Object.keys(p.draftThreads).filter(
    (id) => labels.has(id) && !p.draftThreads[id].resolved && p.draftThreads[id].comments.some((c) => !c.deleted),
  );
  if (pin && !pins.includes(pin) && labels.has(pin)) pins.push(pin);
  const previousJump = useRef(0);
  const choose = (id: string) => {
    setPin(id);
    setMode("select");
    const point = layout.anchors.get(id)!;
    const ax = x + point.x * zoom,
      ay = y + point.y * zoom;
    if (ax < 16 || ay < 16 || ax > size.width - 16 || ay > size.height - 16)
      setCamera({ x: center.x - point.x * zoom, y: center.y - point.y * zoom, zoom });
  };
  useLayoutEffect(() => {
    const el = viewport.current!;
    const observer = new ResizeObserver(() => {
      resize({ width: el.clientWidth, height: el.clientHeight });
      setCamera(undefined);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (jump === previousJump.current) return;
    previousJump.current = jump;
    if (pins.length) choose(pins[(jump - 1) % pins.length]);
    else setMode("ask");
  }, [jump]);
  function activate(value: Mode) {
    setPin(undefined);
    setMode(value);
    viewport.current?.focus({ preventScroll: true });
  }
  function history(action: "undo" | "redo") {
    if (!saving && p.history?.[action]) {
      setPin(undefined);
      void commit({ action });
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        document.querySelector("dialog[open]") ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,[contenteditable],[role=menu],[data-thread]"))
      )
        return;
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === "z") {
        e.preventDefault();
        history(e.shiftKey ? "redo" : "undo");
        return;
      }
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (k === "escape") {
        setPin(undefined);
        setPreview(undefined);
        gesture.current = null;
        activate("select");
        return;
      }
      if (k === "0") {
        setCamera(undefined);
        return;
      }
      if (k === "1") {
        setCamera(zoomAt(camera, 1, center));
        return;
      }
      const focused =
        e.target instanceof Element ? e.target.closest<SVGGElement>("[data-object]")?.dataset.object : undefined;
      if (
        focused &&
        layout.nodes.has(focused) &&
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 40 : 8;
        const delta = {
          x: e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0,
          y: e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0,
        };
        void commit({ action: "patch", changes: { sketch: moveNode(sketch, focused, delta) } });
        return;
      }
      const tool = tools.find(([, name]) => name.endsWith("(" + k.toUpperCase() + ")"));
      if (tool) activate(tool[0]);
    }
    const el = viewport.current!;
    function wheel(event: WheelEvent) {
      if (gesture.current) return;
      event.preventDefault();
      setPin(undefined);
      const r = el.getBoundingClientRect();
      if (event.ctrlKey || event.metaKey)
        setCamera(
          zoomAt(camera, zoom * Math.exp(-event.deltaY * 0.008), {
            x: event.clientX - r.left,
            y: event.clientY - r.top,
          }),
        );
      else setCamera({ ...camera, x: x - event.deltaX, y: y - event.deltaY });
    }
    document.addEventListener("keydown", key);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      document.removeEventListener("keydown", key);
      el.removeEventListener("wheel", wheel);
    };
  });
  function local(e: PointerEvent) {
    const r = viewport.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function pinch() {
    const [a, b] = pointers.current.values();
    return {
      start: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || pointers.current.size >= 2) return;
    const start = local(e);
    pointers.current.set(e.pointerId, start);
    e.currentTarget.setPointerCapture(e.pointerId);
    setPin(undefined);
    if (pointers.current.size === 2) {
      setPreview(undefined);
      gesture.current = { ...pinch(), camera, sketch, moved: true };
      return;
    }
    const object = (e.target as Element).closest<SVGGElement>("[data-object]")?.dataset.object;
    gesture.current = { start, camera, sketch, moved: false, object };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g || !pointers.current.has(e.pointerId)) return;
    const point = local(e);
    pointers.current.set(e.pointerId, point);
    if (g.distance) {
      const pair = pinch();
      setCamera(zoomAt(g.camera, (g.camera.zoom * pair.distance) / g.distance, g.start, pair.start));
      return;
    }
    const dx = point.x - g.start.x,
      dy = point.y - g.start.y;
    if (!g.moved && Math.hypot(dx, dy) < 3) return;
    g.moved = true;
    const z = g.camera.zoom,
      id = g.object;
    if (mode === "draw") {
      if (g.sketch.strokes.length >= 100) return;
      const toInk = (a: Point) => [Math.round((a.x - g.camera.x) / z), Math.round((a.y - g.camera.y) / z)];
      const line = g.next?.strokes.at(-1) ?? [toInk(g.start)];
      if (line.length >= 800) return;
      g.next = { ...g.sketch, strokes: [...g.sketch.strokes, [...line, toInk(point)]] };
    } else if (mode === "select" && id && layout.nodes.has(id)) {
      g.next = moveNode(g.sketch, id, { x: dx / z, y: dy / z });
    } else {
      setCamera({ ...g.camera, x: g.camera.x + dx, y: g.camera.y + dy });
      return;
    }
    setCamera(g.camera);
    setPreview(g.next);
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g) return;
    gesture.current = null;
    setPreview(undefined);
    if (e.type === "pointercancel" || g.distance) return;
    if (g.next) void commit({ action: "patch", changes: { sketch: g.next } });
    else if (mode === "draw" && sketch.strokes.length >= 100) toast.error("This board already has 100 strokes.");
    else if (!g.moved && mode !== "pan" && mode !== "draw" && g.object) choose(g.object);
  }
  function edit(id: string, patch: Partial<Thread>) {
    const thread = p.draftThreads[id] ?? { at: narrow ? "mobile" : "desktop", resolved: false, comments: [] };
    if (patch.resolved) setPin(undefined);
    return commit({
      action: "patch",
      changes: { draftThreads: { ...p.draftThreads, [id]: { ...thread, ...patch } } },
    });
  }
  const toolStyle = "flex items-center gap-0.5 rounded-menu bg-panel p-1 shadow-floating";
  return (
    <main className="canvas flex min-h-0 flex-1 flex-col" data-explain="">
      <div className="mx-auto flex w-full max-w-[1130px] flex-wrap items-baseline justify-between gap-x-4 px-5 pt-5 sm:px-9 sm:pt-8">
        <h2 className="min-w-0 text-xl font-semibold tracking-[-.035em] wrap-anywhere sm:text-2xl">
          {doc.title}
        </h2>
        {doc.caption && <p className="text-label wrap-anywhere text-ink-muted">{doc.caption}</p>}
      </div>
      <div ref={viewport} tabIndex={-1} className="relative isolate min-h-0 flex-1 overflow-clip outline-none">
        <svg
          role="group"
          aria-label="Diagram and charts"
          className="explain-scene absolute inset-0 size-full touch-none select-none"
          data-tool={mode}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <g transform={"translate(" + x + " " + y + ") scale(" + zoom + ")"}>
            <ExplainGraphic doc={doc} layout={layout} selected={pin} choose={choose} strokes={sketch.strokes} />
          </g>
        </svg>
        {pins.map((id, i) => {
          const anchor = layout.anchors.get(id)!;
          const label = labels.get(id)!;
          const thread = p.draftThreads[id];
          return (
            <div
              key={id}
              className="absolute z-10"
              style={{ left: x + anchor.x * zoom, top: y + anchor.y * zoom }}
            >
              <Popover
                portal
                autoFocus={narrow || !!thread?.resolved}
                open={pin === id}
                onOpenChange={(open) =>
                  open ? choose(id) : setPin((current) => (current === id ? undefined : current))
                }
                width={348}
                aria-label={"Comment on " + label}
                padding="sm"
                showClose={false}
                align="center"
                side={size.width < 760 ? "bottom" : "right"}
                trigger={
                  <button
                    type="button"
                    data-pin={id}
                    aria-label={"Comment " + (i + 1) + " on " + label}
                    className="grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full rounded-bl-mini border-2 border-panel bg-signal-ink text-label font-semibold text-on-contrast shadow-resting"
                  >
                    {i + 1}
                  </button>
                }
              >
                <div
                  data-thread=""
                  className="flex max-h-[min(62dvh,490px)] max-[760px]:max-h-[40dvh] min-w-0 flex-col gap-2 p-1"
                >
                  <div className="flex min-w-0 shrink-0 items-center gap-1 border-b border-line-faint pb-2">
                    <span className="me-auto ms-1 truncate text-body font-medium">{label}</span>
                    {thread && !thread.resolved && (
                      <IconButton
                        size="xs"
                        variant="ghost"
                        aria-label="Resolve comment"
                        onClick={() => void edit(id, { resolved: true })}
                      >
                        <CircleCheck />
                      </IconButton>
                    )}
                    <IconButton
                      size="xs"
                      variant="ghost"
                      aria-label="Close comment"
                      onClick={() => setPin(undefined)}
                    >
                      <X />
                    </IconButton>
                  </div>
                  <Discussion
                    project={p}
                    layout={0}
                    region={id}
                    thread={thread}
                    person={person}
                    assistant={assistant}
                    focusComposer={!narrow}
                    save={(patch) => edit(id, patch)}
                  />
                </div>
              </Popover>
            </div>
          );
        })}
      </div>
      <div className="explain-dock mb-5 flex flex-wrap items-center justify-between gap-2 px-5 max-sm:mb-3 max-sm:justify-center max-sm:px-2">
        <div className={toolStyle}>
          <IconButton
            size="sm"
            variant="ghost"
            disabled={!p.history?.undo || saving}
            aria-label="Undo"
            onClick={() => history("undo")}
          >
            <Undo2 />
          </IconButton>
          <IconButton
            size="sm"
            variant="ghost"
            disabled={!p.history?.redo || saving}
            aria-label="Redo"
            onClick={() => history("redo")}
          >
            <Redo2 />
          </IconButton>
        </div>
        <div className={toolStyle} role="toolbar" aria-label="Explain tools">
          {tools.map(([id, name, Icon]) =>
            id === "ask" ? (
              <Button
                key={id}
                leadingIcon={<Icon />}
                title={name}
                size="sm"
                aria-pressed={mode === id}
                variant={mode === id ? "primary" : "ghost"}
                onClick={() => activate(mode === id ? "select" : id)}
              >
                Ask
              </Button>
            ) : (
              <IconButton
                key={id}
                aria-label={name}
                title={name}
                size="sm"
                variant={mode === id ? "solid" : "ghost"}
                aria-pressed={mode === id}
                onClick={() => activate(id)}
              >
                <Icon />
              </IconButton>
            ),
          )}
        </div>
        <div className={toolStyle}>
          <IconButton
            size="sm"
            variant="ghost"
            aria-label="Zoom out"
            onClick={() => setCamera(zoomAt(camera, zoom / 1.25, center))}
          >
            <Minus />
          </IconButton>
          <Button
            size="sm"
            className="w-12 px-0!"
            variant="ghost"
            title="Actual size"
            onClick={() => setCamera(zoomAt(camera, 1, center))}
          >
            {Math.round(100 * zoom)}%
          </Button>
          <IconButton
            size="sm"
            variant="ghost"
            aria-label="Zoom in"
            onClick={() => setCamera(zoomAt(camera, zoom * 1.25, center))}
          >
            <Plus />
          </IconButton>
          <IconButton size="sm" variant="ghost" aria-label="Fit board" onClick={() => setCamera(undefined)}>
            <Scan />
          </IconButton>
        </div>
      </div>
    </main>
  );
}
