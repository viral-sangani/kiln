"use client";

import {
  memo,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type MouseEvent,
} from "react";
import {
  ArrowUpRight,
  CircleCheck,
  CircleDot,
  CopyPlus,
  Ellipsis,
  Group,
  Hand,
  LayoutGrid,
  Maximize,
  Maximize2,
  MessageCircle,
  MessageCirclePlus,
  Minus,
  MousePointer2,
  Move,
  Plus,
  Scan,
  Ungroup,
  Undo2,
  Redo2,
  Lock,
  Unlock,
  X,
} from "lucide-react";
import {
  Button,
  CommentThread,
  Dialog,
  DropdownMenu,
  IconButton,
  Input,
  Popover,
  toast,
  type DropdownMenuEntry,
} from "@kilnui/react/porcelain";
import {
  canvasDesign,
  direction,
  finalIds,
  isFrozen,
  letter,
  namesOf,
  openThreads,
  threadsAt,
  type Changes,
  type Device,
  type Project,
  type Thread,
} from "./data";
import { Thumb, Devices, Live, ThemeChooser } from "./stage";
import {
  boardGeometry,
  desktop,
  fit,
  fitZones,
  inZone,
  move,
  phone,
  regroup,
  zoomAt,
  type Camera,
  type Point,
  type Positions,
  type Zone,
} from "./CanvasGeometry";
import type { Commit } from "./client";

type CanvasProps = {
  p: Project;
  update: (patch: Changes) => void;
  device: Device;
  setDevice: (device: Device) => void;
  planned: string[];
  commit: Commit;
  dark: boolean;
  saving: boolean;
  jump: number;
  person: { id: string; name: string };
};
type Pin = { index: number; region: string; anchor?: Thread["anchor"] };
type Mode = "select" | "hand" | "comment";

type Gesture = {
  start: Point;
  camera: Camera;
  distance: number;
  moving: boolean;
  base: Positions;
  index?: number;
};

const Thumbnail = memo(function Thumbnail({
  project,
  index,
  device,
}: {
  project: Project;
  index: number;
  device: Device;
}) {
  return <Thumb project={project} design={canvasDesign(project, index)} device={device} />;
});

function centerOf(pointers: Map<number, Point>) {
  const [a, b] = pointers.values();
  return b
    ? { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, distance: Math.hypot(a.x - b.x, a.y - b.y) }
    : { center: a, distance: 0 };
}

function regionAt(target: HTMLElement, x: number, y: number) {
  // Nested regions paint after their parent. Choose the deepest matching one.
  return Array.from(target.closest("[data-frame]")!.querySelectorAll<HTMLElement>("[data-region]"))
    .reverse()
    .find((node) => {
      const r = node.getBoundingClientRect();
      return r.left <= x && r.right >= x && r.top <= y && r.bottom >= y;
    })?.dataset.region;
}

export function Canvas({
  p,
  update,
  device,
  setDevice,
  commit,
  dark,
  jump,
  planned,
  person,
  saving,
}: CanvasProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ width: 0, height: 0 });
  const [custom, setCamera] = useState<Camera>();
  const [drag, setDrag] = useState<Positions>();
  const [mode, setMode] = useState<Mode>("select");
  const hand = mode === "hand";
  const [dialog, openDialog] = useState<{ index: number; mode: "move" | "preview" }>();
  const [pin, setPin] = useState<Pin>();
  const gesture = useRef<Gesture | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const suppressClick = useRef(false);
  const [raised, raise] = useState<number>();
  const names = namesOf(p);
  const frame = device === "desktop" ? desktop : phone;
  const finals = finalIds(p);
  const finalCount = Object.keys(finals).length;
  const count = names.length + planned.length;
  const columns = Math.max(1, Math.ceil(Math.sqrt(count - finalCount)));
  const geometry = boardGeometry(count, columns, finals, p.canvas);
  const all = geometry.items;
  const fitted = fitZones(geometry.review, geometry.final, frame, size);
  const active = p.design.primary;
  const initial =
    size.width < 660 ? fit([all[active]], frame, { width: size.width - 40, height: size.height - 90 }) : fitted;
  if (size.width < 660) initial.x += 20;
  const camera = custom ?? initial;
  const center = { x: size.width / 2, y: size.height / 2 };
  const zoom = (scale: number) => {
    setPin(undefined);
    setCamera(zoomAt(camera, scale, center));
  };
  const focusFrame = (i: number) => {
    const focused = fit([all[i]], frame, { ...size, height: size.height - 90 }, 1.25);
    setCamera(focused);
  };
  const { x, y, zoom: z } = camera;
  const scaleX = (frame.width * z) / desktop.width,
    scaleY = (frame.height * z) / desktop.height;
  const cardWidth = frame.width * z,
    cardHeight = frame.height * z;
  const toScreen = (at: Point) => ({
    width: cardWidth,
    height: cardHeight,
    transform: "translate(" + (x + at.x * scaleX) + "px," + (y + at.y * scaleY) + "px)",
  });
  const notes = openThreads(p);
  const pins: Pin[] = notes.map((n) => ({ index: n.index, region: n.region, anchor: n.thread.anchor }));
  if (pin && !pins.some((n) => n.index === pin.index && n.region === pin.region)) pins.push(pin);
  const lastJump = useRef(0);
  useLayoutEffect(() => {
    if (lastJump.current === jump) return;
    lastJump.current = jump;
    if (!notes.length) {
      setMode("comment");
      return;
    }
    const wanted = notes[(jump - 1) % notes.length];
    focusFrame(wanted.index);
    showNote({ index: wanted.index, region: wanted.region, anchor: wanted.thread.anchor });
  }, [jump]);
  const editThread = (where: Pin, patch: Partial<Thread>) => {
    const old = threadsAt(p, where.index);
    const t = old[where.region] ?? { at: device, comments: [], resolved: false, anchor: where.anchor };
    update({
      pick: [where.index],
      design: canvasDesign(p, where.index),
      draftThreads: { ...old, [where.region]: { ...t, ...patch } },
    });
    if (patch.resolved) setPin(undefined);
  };
  function showNote(next: Pin) {
    setPin(next);
    setMode("select");
    if (p.design.primary !== next.index) update({ pick: [next.index], design: canvasDesign(p, next.index) });
  }
  function newNote(i: number, event?: MouseEvent<HTMLButtonElement>) {
    const at = event?.currentTarget.getBoundingClientRect();
    const pointer = event && event.detail > 0;
    const region =
      (pointer ? regionAt(event.currentTarget, event.clientX, event.clientY) : null) ??
      direction(p, i)?.placements[0]?.id ??
      "Header";
    const id = Object.hasOwn(threadsAt(p, i), region) ? "pin-" + crypto.randomUUID() : region;
    showNote({
      index: i,
      region: id,
      anchor: {
        region,
        x: pointer && at ? Math.max(0, Math.min(1, (event.clientX - at.x) / at.width)) : 0.8,
        y: pointer && at ? Math.max(0, Math.min(1, (event.clientY - at.y) / at.height)) : 0.25,
      },
    });
  }
  function savePositions(next: Positions) {
    const canvas = Object.fromEntries(
      names.map((_, i) => {
        const item = next[i];
        return [i, { ...item, x: item.x - (finals[i] ? geometry.offset : 0) }];
      }),
    );
    update({ canvas });
  }
  async function changeZone(index: number) {
    const final = !finals[index];
    if (await commit({ action: "moveZone", index, final, dark })) {
      setCamera(undefined);
      setPin(undefined);
      toast.success(final ? "Moved to Final · Approved" : "Moved to Review", { id: "canvas-zone" });
    }
  }
  function toggle(i: number, extend: boolean) {
    const pick = extend && i !== active ? [active, i] : [i];
    update({ pick, design: canvasDesign(p, i) });
  }
  useLayoutEffect(() => {
    const el = viewport.current!;
    const measure = () => {
      resize({ width: el.clientWidth, height: el.clientHeight });
      setCamera(undefined);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, []);

  const lastCount = useRef(names.length);
  useLayoutEffect(() => {
    // If a duplicate lands outside a manually zoomed-in viewport, reveal it.
    if (custom && names.length > lastCount.current && p.pick.some((i) => i >= lastCount.current)) {
      setCamera(undefined);
    }
    lastCount.current = names.length;
  }, [names.length, p.pick, custom]);

  // Non-passive only on this surface, leaving browser zoom available elsewhere.
  useLayoutEffect(() => {
    const el = viewport.current!;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      setPin(undefined);
      if (gesture.current) return;
      const box = el.getBoundingClientRect();
      const anchor = { x: event.clientX - box.left, y: event.clientY - box.top };
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? box.height : 1;
      setCamera((old) => {
        const c = old ?? initial;
        if (event.metaKey || event.ctrlKey) {
          return zoomAt(c, c.zoom * Math.exp(-event.deltaY * unit * 0.009), anchor);
        }
        const horizontal = event.shiftKey && !event.deltaX;
        return {
          ...c,
          x: c.x - (horizontal ? event.deltaY : event.deltaX) * unit,
          y: c.y - (horizontal ? 0 : event.deltaY) * unit,
        };
      });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [initial.x, initial.y, initial.zoom]);

  function point(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button > 1 || !(e.target instanceof Element) || !e.currentTarget.contains(e.target)) return;
    if (!pointers.current.size) suppressClick.current = false;
    if (e.target.closest("[data-tools]") || pointers.current.size >= 2) return;
    setPin(undefined);
    const target = e.target.closest<HTMLElement>("[data-index]");
    // A touch on the preview itself pans. Drag the title to reposition it.
    const pan = mode !== "select" || (e.pointerType === "touch" && e.target.closest(".hit"));
    const index = !pan && target && e.button === 0 ? Number(target.dataset.index) : undefined;
    if (e.button === 1) e.preventDefault();
    pointers.current.set(e.pointerId, point(e));
    // Capture on the original control to retain click and double-click behaviour.
    (e.target.closest("button") ?? e.currentTarget).setPointerCapture(e.pointerId);
    const { center: start, distance } = centerOf(pointers.current);
    if (pointers.current.size === 2) {
      suppressClick.current = true;
      setDrag(undefined);
    }
    const movingIndex = pointers.current.size === 1 ? index : undefined;
    if (movingIndex !== undefined) raise(movingIndex);
    gesture.current = { start, camera, distance, moving: false, base: all, index: movingIndex };
  }

  function slide(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, point(e));
    const { center: pointer, distance } = centerOf(pointers.current);
    const dx = pointer.x - g.start.x;
    const dy = pointer.y - g.start.y;
    if (!g.moving && Math.hypot(dx, dy) < 4 && Math.abs(distance - g.distance) < 4) return;
    suppressClick.current = g.moving = true;
    if (g.index === undefined) {
      setCamera(zoomAt(g.camera, g.camera.zoom * (g.distance ? distance / g.distance : 1), g.start, pointer));
    } else {
      // Keep the same camera while dragging a frame past the current bounds.
      setCamera(g.camera);
      setDrag(move(g.base, g.index, { x: dx / scaleX, y: dy / scaleY }));
    }
  }

  function finish(e: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(e.pointerId)) return;
    const g = gesture.current;
    if (g?.moving && g.index !== undefined && e.type === "pointerup") {
      const end = point(e);
      const result = move(g.base, g.index, { x: (end.x - g.start.x) / scaleX, y: (end.y - g.start.y) / scaleY });
      const at = result[g.index];
      const destination = finals[g.index] ? geometry.review : geometry.final;
      const dropped = inZone({ x: at.x + desktop.width / 2, y: at.y + desktop.height / 2 }, destination);
      if (dropped) void changeZone(g.index);
      else savePositions(result);
    }
    setDrag(undefined);
    const [start] = pointers.current.values();
    // The remaining finger after a pinch can only pan, never move a frame.
    gesture.current = start ? { camera, start, distance: 0, base: all, moving: false } : null;
  }

  function key(e: KeyboardEvent<HTMLDivElement>) {
    if (
      e.defaultPrevented ||
      !e.currentTarget.contains(e.target as Node) ||
      (e.target as HTMLElement).closest("[data-tools]")
    )
      return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const step = e.shiftKey ? 64 : 8;
    const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
    if (dx || dy) {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
      if (el && !hand) {
        const i = Number(el.dataset.index);
        const next = move(all, i, { x: dx, y: dy });
        savePositions(next);
        const left = x + next[i].x * scaleX;
        const top = y + next[i].y * scaleY;
        const offscreen =
          left + cardWidth < 28 || left > size.width - 28 || top + cardHeight < 28 || top > size.height - 28;
        setCamera(offscreen ? fit([next[i]], frame, size, z) : camera);
      } else {
        setCamera({ ...camera, x: x - dx * 5, y: y - dy * 5 });
      }
    } else if (e.key === "c" || e.key === "h" || e.key === "v")
      setMode(e.key === "c" ? "comment" : e.key === "h" ? "hand" : "select");
    else if (e.key === "=" || e.key === "+") zoom(z * 1.25);
    else if (e.key === "-") zoom(z / 1.25);
    else if (e.key === "0") setCamera(fitted);
    else if (e.key === "1") zoom(1);
    else if (e.key === "Escape") {
      if (gesture.current) {
        setCamera(gesture.current.camera);
        pointers.current.clear();
        gesture.current = null;
        setDrag(undefined);
      }
      setMode("select");
      setPin(undefined);
    } else return;
    e.preventDefault();
  }

  function travel(action: "undo" | "redo") {
    if (gesture.current || dialog || (!p.history?.[action] && !saving)) return;
    setPin(undefined);
    raise(undefined);
    toast.dismiss("canvas-zone");
    void commit({ action });
  }
  // A drag, menu action or toolbar click may leave focus on the document.
  // Leave native editing and every other open dialog in charge of its own keys.
  useLayoutEffect(() => {
    function shortcut(e: globalThis.KeyboardEvent) {
      if (e.defaultPrevented || e.isComposing || e.altKey || !(e.ctrlKey || e.metaKey)) return;
      const letter = e.key.toLowerCase();
      if (letter !== "z" && !(letter === "y" && e.ctrlKey && !e.shiftKey)) return;
      if (
        document.querySelector("dialog[open]") ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.closest(
              'input,textarea,select,[role="textbox"],[role="dialog"],[role="menu"],[data-popover-panel]',
            )))
      )
        return;
      e.preventDefault();
      if (!e.repeat) travel(e.shiftKey || letter === "y" ? "redo" : "undo");
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  });
  useLayoutEffect(() => setCamera(undefined), [finalCount]);

  function actions(i: number): DropdownMenuEntry[] {
    const group = all[i].group;
    const paired = p.pick.length === 2 && p.pick.includes(i) && p.pick.every((k) => !!finals[i] === !!finals[k]);
    return [
      {
        id: "open",
        label: "Open preview",
        icon: <Maximize2 />,
        onSelect: () => openDialog({ index: i, mode: "preview" }),
      },
      { id: "comment", label: "Add comment", icon: <MessageCircle />, onSelect: () => newNote(i) },
      {
        id: "final",
        label: finals[i] ? "Move to Review" : "Move to Final",
        icon: finals[i] ? <Undo2 /> : <CircleCheck />,
        onSelect: () => void changeZone(i),
      },
      { type: "separator" },
      { id: "zoom", label: "Zoom to design", icon: <Scan />, onSelect: () => focusFrame(i) },
      { id: "move", label: "Move to…", icon: <Move />, onSelect: () => openDialog({ index: i, mode: "move" }) },
      {
        id: "duplicate",
        label: "Duplicate design",
        icon: <CopyPlus />,
        disabled: names.length >= 96,
        onSelect: () => void commit({ action: "branch", index: i }),
      },
      {
        id: "variations",
        label: "Explore 8 variations",
        icon: <ArrowUpRight />,
        disabled: p.task?.status === "waiting" || p.task?.status === "acknowledged",
        onSelect: () =>
          void commit({
            action: "request",
            layout: i,
            prompt: "Explore eight variations of " + names[i] + ". Preserve the data, locks and open feedback.",
          }),
      },
      ...(paired && (!group || !p.pick.every((k) => all[k].group === group))
        ? [
            {
              id: "group",
              label: "Group selected",
              icon: <Group />,
              onSelect: () => savePositions(regroup(all, p.pick)),
            },
          ]
        : []),
      ...(group
        ? [
            {
              id: "ungroup",
              label: "Ungroup",
              icon: <Ungroup />,
              onSelect: () => savePositions(regroup(all, [i], true)),
            },
          ]
        : []),
      {
        id: "arrange",
        label: "Arrange all",
        icon: <LayoutGrid />,
        onSelect: () => {
          update({ canvas: {} });
          setCamera(undefined);
        },
      },
    ];
  }
  const gridSize = 36 * z * 2 ** Math.round(Math.log2(0.5 / z));
  function region(box: Zone, final: boolean) {
    const dropping =
      drag &&
      raised !== undefined &&
      !!finals[raised] !== final &&
      inZone({ x: drag[raised].x + desktop.width / 2, y: drag[raised].y + desktop.height / 2 }, box);
    const label = final ? "Final" : "Review";
    const amount = final ? finalCount : names.length - finalCount;
    return (
      <div
        data-zone={label}
        style={{ ...toScreen(box), width: box.width * scaleX, height: box.height * scaleY }}
        className={`pointer-events-none absolute start-0 top-0 rounded-panel-lg border border-dashed ${dropping ? "border-signal bg-signal-wash" : final ? "border-positive/45 bg-positive-wash/50" : "border-rail-strong bg-tint/40"}`}
      >
        <h2
          className={`absolute -top-9 start-0 flex items-center gap-2 text-body-lg font-medium ${final ? "text-positive-ink" : "text-ink-muted"}`}
        >
          {final ? <CircleCheck size={17} /> : <CircleDot size={16} />} {label}{" "}
          <span className="font-normal text-ink-muted">{amount}</span>
        </h2>
        {!amount && box.width * scaleX > 108 && (
          <span className="absolute inset-2 grid place-content-center text-center text-label text-ink-muted">
            {final ? "Drop here to approve" : "Move here to revise"}
          </span>
        )}
      </div>
    );
  }
  const selectedPreview = dialog ? canvasDesign(p, dialog.index) : undefined;
  return (
    <div className="relative isolate flex min-h-0 flex-1 flex-col">
      <div
        ref={viewport}
        className="canvas relative isolate min-h-0 flex-1 cursor-grab touch-none overflow-clip select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-signal active:cursor-grabbing"
        style={{ backgroundPosition: x + "px " + y + "px", backgroundSize: gridSize + "px " + gridSize + "px" }}
        data-mode={mode}
        tabIndex={0}
        role="region"
        aria-label="Canvas"
        aria-describedby="canvas-keys"
        data-zoom={z}
        onPointerDown={down}
        onPointerMove={slide}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onKeyDown={key}
        onFocusCapture={(event) => {
          // Overflow is clipped, so virtual panning owns keyboard focus reveal.
          const target = event.target;
          if (!target.matches(":focus-visible") || !event.currentTarget.contains(target)) return;
          const parent = target.closest<HTMLElement>("[data-index]");
          if (!parent) return;
          const box = target.getBoundingClientRect();
          const pane = event.currentTarget.getBoundingClientRect();
          if (box.left < pane.left || box.right > pane.right || box.top < pane.top || box.bottom > pane.bottom) {
            focusFrame(Number(parent.dataset.index));
          }
        }}
      >
        <span className="sr-only" id="canvas-keys">
          Use arrow keys to pan or move a focused layout. Shift moves further. Shift-click selects two designs.
          Press C to comment, V to select, H to pan. Plus and minus zoom, 0 fits, 1 resets. Use Control or Command
          with Z to undo and add Shift to redo.
        </span>

        {region(geometry.review, false)}
        {region(geometry.final, true)}
        {!!size.width &&
          names.map((name, i) => {
            const placed = (drag ?? all)[i];
            const selected = p.pick.includes(i);
            const focused = raised === i;
            const title = cardWidth < 120 ? letter(i) : name;
            return (
              <section
                data-frame={letter(i)}
                data-group={placed.group}
                data-index={i}
                key={i}
                style={{ ...toScreen(placed), zIndex: focused ? 3 : selected ? 2 : 1 }}
                className="absolute top-0 left-0 focus-within:z-10"
              >
                <div
                  className="absolute inset-x-0 flex items-center gap-1 text-ink-muted"
                  style={{ top: Math.max(-34, -98 * scaleY) }}
                >
                  <h3 className="min-w-0 flex-1 cursor-grab truncate text-label font-medium" title={name}>
                    {title}
                  </h3>
                  {placed.group && cardWidth > 178 && <Group size={14} aria-label={placed.group} />}
                  <div data-tools="" className="shrink-0">
                    <DropdownMenu
                      align="end"
                      width={224}
                      trigger={
                        <IconButton
                          size="xs"
                          variant="ghost"
                          aria-label={"Actions for " + name}
                          title={"Actions for " + name}
                        >
                          <Ellipsis />
                        </IconButton>
                      }
                      items={actions(i)}
                    />
                  </div>
                </div>
                <div className="absolute inset-0 isolate overflow-hidden rounded-nested bg-page shadow-resting">
                  <div
                    className="pointer-events-none absolute top-0 left-0 origin-top-left"
                    style={{ ...frame, transform: "scale(" + z + ")" }}
                  >
                    <Thumbnail project={p} index={i} device={device} />
                  </div>
                  <button
                    type="button"
                    aria-label={"Select " + name}
                    title="Double-click to open preview"
                    aria-pressed={selected}
                    className={`hit absolute inset-0 size-full rounded-[inherit] ${selected && p.pick.length === 2 ? "ring-2 ring-inset ring-signal" : ""}`}
                    onClick={(e) => {
                      if (e.detail && (hand || suppressClick.current)) return;
                      if (mode === "comment") {
                        newNote(i, e);
                        return;
                      }
                      if (!e.detail) {
                        openDialog({ index: i, mode: "preview" });
                        return;
                      }
                      raise(i);
                      toggle(i, e.shiftKey);
                    }}
                    onDoubleClick={() => {
                      if (mode === "select" && !suppressClick.current) openDialog({ index: i, mode: "preview" });
                    }}
                  />
                </div>
              </section>
            );
          })}
        {pins.map((note, k) => {
          const { index: i, region: id } = note;
          const at = (drag ?? all)[i];
          const offset = note.anchor ?? {
            x: 0.15 + 0.12 * (k % 6),
            y: 0.2 + 0.2 * (Math.floor(k / 6) % 4),
            region: id,
          };
          const thread = threadsAt(p, i)[id];
          const selected = pin?.region === id && pin.index === i;
          const point = { x: at.x + offset.x * desktop.width, y: at.y + offset.y * desktop.height };
          const custom = direction(p, i);
          const locked = isFrozen(p, offset.region);
          const label = p.sections.find((s) => s.id === offset.region)?.title ?? offset.region;
          return (
            <div
              key={i + ":" + id}
              data-tools=""
              className="absolute z-20"
              style={{ left: x + point.x * scaleX, top: y + point.y * scaleY }}
            >
              <Popover
                portal
                width={306}
                align="start"
                side={size.width < 660 ? "bottom" : "right"}
                padding="sm"
                aria-label={"Comment on " + label}
                showClose={false}
                open={selected}
                onOpenChange={(v) =>
                  v ? showNote(note) : setPin((old) => (old?.index === i && old.region === id ? undefined : old))
                }
                trigger={
                  <button
                    type="button"
                    data-pin={id}
                    aria-label={"Comment " + (k + 1) + " on " + names[i]}
                    className="grid size-8 -translate-x-1/4 -translate-y-3/4 place-items-center rounded-full rounded-bl-mini border-2 border-panel bg-signal-ink text-label font-semibold text-on-contrast shadow-resting"
                  >
                    {k + 1}
                  </button>
                }
              >
                <div
                  className="scroll grid max-h-[min(55dvh,420px)] min-w-0 gap-2 overflow-auto p-1"
                  data-thread=""
                >
                  <div className="flex min-w-0 items-center gap-1">
                    <span className="ms-1 me-auto truncate text-label font-medium">{label}</span>
                    {thread?.comments.length ? (
                      <IconButton
                        size="xs"
                        variant="ghost"
                        title="Resolve"
                        aria-label="Resolve comment"
                        onClick={() => editThread(note, { resolved: true })}
                      >
                        <CircleCheck />
                      </IconButton>
                    ) : null}
                    {custom && (
                      <IconButton
                        size="xs"
                        variant="ghost"
                        aria-label={locked ? "Unlock section" : "Lock section"}
                        disabled={locked && !p.frozen.includes(offset.region)}
                        onClick={() =>
                          update({
                            frozen: locked
                              ? p.frozen.filter((f) => f !== offset.region)
                              : [...p.frozen, offset.region],
                          })
                        }
                      >
                        {locked ? <Lock /> : <Unlock />}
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
                  <CommentThread
                    className="shadow-none!"
                    currentUser={person}
                    comments={thread?.comments ?? []}
                    resolved={thread?.resolved ?? false}
                    title=""
                    placeholder={thread ? "Reply…" : "Add a comment…"}
                    labels={{ empty: "" }}
                    onResolvedChange={(resolved) => editThread(note, { resolved })}
                    onCommentsChange={(comments) => editThread(note, { comments })}
                  />
                  {thread?.comments.length &&
                  !locked &&
                  p.task?.status !== "waiting" &&
                  p.task?.status !== "acknowledged" ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => {
                        void commit({
                          action: "request",
                          layout: i,
                          target: offset.region,
                          prompt: "Revise " + label + " using the pinned comments. Keep the rest unchanged.",
                        });
                        setPin(undefined);
                      }}
                    >
                      Request revision
                    </Button>
                  ) : null}
                </div>
              </Popover>
            </div>
          );
        })}
        {planned.map((name, k) => (
          <div
            key={name}
            style={toScreen(all[names.length + k])}
            className="absolute left-0 top-0 grid place-content-center rounded-nested border border-dashed border-rail-strong text-label text-ink-muted"
          >
            {name} · Pending
          </div>
        ))}
      </div>
      {size.width < 660 && (
        <Button
          size="xs"
          variant="secondary"
          className="absolute end-3 top-3 z-30"
          onClick={() => {
            const focused = (size.width / 2 - x) / scaleX > geometry.final.x;
            const box = focused ? geometry.review : geometry.final;
            const index = names.findIndex((_, i) => Boolean(finals[i]) !== focused);
            if (index >= 0) focusFrame(index);
            else
              setCamera(fit([{ x: box.x + 54, y: box.y + 106 }], frame, { ...size, height: size.height - 90 }));
          }}
        >
          {(size.width / 2 - x) / scaleX > geometry.final.x ? "Review" : "Final"}
        </Button>
      )}
      <div
        role="toolbar"
        aria-label="Canvas tools"
        className="absolute bottom-5 start-1/2 z-30 flex -translate-x-1/2 items-center gap-0.5 rounded-menu bg-panel p-1.5 shadow-floating max-sm:start-3 max-sm:translate-x-0"
      >
        {(
          [
            ["select", "Select (V)", MousePointer2],
            ["hand", "Pan (H)", Hand],
            ["comment", "Comment (C)", MessageCirclePlus],
          ] as const
        ).map(([value, label, Icon]) => (
          <IconButton
            key={value}
            variant={mode === value ? "solid" : "ghost"}
            shape="square"
            aria-label={label}
            title={label}
            aria-pressed={mode === value}
            onClick={() => {
              setPin(undefined);
              setMode(mode === value ? "select" : value);
              viewport.current?.focus({ preventScroll: true });
            }}
          >
            <Icon />
          </IconButton>
        ))}
      </div>
      <div
        role="group"
        aria-label="Canvas history"
        className="absolute start-5 bottom-6 z-30 flex items-center gap-0.5 rounded-control bg-panel p-1 shadow-floating max-sm:start-3 max-sm:bottom-20"
      >
        <IconButton
          size="xs"
          variant="ghost"
          aria-label="Undo"
          title="Undo (⌘Z / Ctrl+Z)"
          aria-keyshortcuts="Control+z Meta+z"
          disabled={!p.history?.undo}
          onClick={() => travel("undo")}
        >
          <Undo2 />
        </IconButton>
        <IconButton
          size="xs"
          variant="ghost"
          aria-label="Redo"
          title="Redo (⇧⌘Z / Ctrl+Shift+Z)"
          aria-keyshortcuts="Control+Shift+z Meta+Shift+z Control+y"
          disabled={!p.history?.redo}
          onClick={() => travel("redo")}
        >
          <Redo2 />
        </IconButton>
      </div>
      <div
        role="group"
        aria-label="Zoom"
        className="absolute bottom-6 end-5 z-30 flex items-center rounded-control bg-panel p-1 shadow-floating max-sm:end-3"
      >
        <IconButton
          size="xs"
          variant="ghost"
          aria-label="Zoom out"
          disabled={z <= 0.05}
          onClick={() => zoom(z / 1.25)}
        >
          <Minus />
        </IconButton>
        <Button
          size="xs"
          variant="ghost"
          className="w-12 px-0! tabular-nums"
          title="Reset to 100%"
          onClick={() => zoom(1)}
        >
          {Math.round(z * 100)}%
        </Button>
        <IconButton
          size="xs"
          variant="ghost"
          aria-label="Zoom in"
          disabled={z >= 2.5}
          onClick={() => zoom(z * 1.25)}
        >
          <Plus />
        </IconButton>
        <span className="mx-1 h-4 border-l border-line" />
        <IconButton
          size="xs"
          variant="ghost"
          aria-label="Fit to screen"
          onClick={() => {
            setPin(undefined);
            setCamera(fitted);
          }}
        >
          <Maximize />
        </IconButton>
      </div>
      {dialog && selectedPreview && (
        <Dialog
          open
          title={dialog.mode === "move" ? "Move " + names[dialog.index] : names[dialog.index]}
          className={dialog.mode === "preview" ? "max-w-[1120px]!" : ""}
          onOpenChange={(v) => {
            if (!v) openDialog(undefined);
          }}
        >
          {dialog.mode === "preview" ? (
            <div className="grid min-w-0 gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Devices value={device} change={setDevice} />
                {!finals[dialog.index] && (
                  <ThemeChooser
                    value={selectedPreview.theme}
                    change={(theme) => update({ pick: [dialog.index], design: { ...selectedPreview, theme } })}
                  />
                )}
                <Button
                  className="ms-auto"
                  size="sm"
                  onClick={() => {
                    void changeZone(dialog.index);
                    openDialog(undefined);
                  }}
                >
                  {finals[dialog.index] ? "Move to Review" : "Move to Final"}
                </Button>
              </div>
              <Live project={p} design={selectedPreview} device={device} className="h-[min(65dvh,770px)]" />
            </div>
          ) : (
            <form
              className="grid grid-cols-2 gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const at = all[dialog.index];
                const next = move(all, dialog.index, {
                  x: Number(data.get("x")) - at.x,
                  y: Number(data.get("y")) - at.y,
                });
                savePositions(next);
                setCamera(undefined);
                openDialog(undefined);
              }}
            >
              {(["x", "y"] as const).map((axis) => (
                <Input
                  key={axis}
                  required
                  label={axis.toUpperCase()}
                  name={axis}
                  type="number"
                  min={-100000}
                  max={100000}
                  defaultValue={all[dialog.index][axis]}
                />
              ))}
              <div className="col-span-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => openDialog(undefined)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  {all[dialog.index].group ? "Move group" : "Move layout"}
                </Button>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </div>
  );
}
