// Board coordinates are independent of the viewing device. Phone previews scale
// both the frame and its offsets so switching devices preserves the arrangement.
export type Point = { x: number; y: number };
export type Positions = Record<string, Point & { group?: string }>;
export type Camera = Point & { zoom: number };
export type Size = { width: number; height: number };
export const desktop = { width: 672, height: 465 };
export const phone = { width: 360, height: 600 };
const pitch = { x: desktop.width + 56, y: desktop.height + 135 };
export const limitZoom = (zoom: number) => Math.max(0.05, Math.min(2.5, zoom));

export function positions(count: number, columns: number, saved: Positions = {}): Positions {
  // Keep existing locations untouched when new directions stream in. A free
  // slot must also be clear of artboards that were moved off the grid.
  const out = { ...saved };
  let slot = 0;
  for (let i = 0; i < count; i++) {
    if (out[i]) continue;
    let x: number, y: number;
    do {
      x = (slot % columns) * pitch.x;
      y = Math.floor(slot / columns) * pitch.y;
      slot++;
    } while (Object.values(out).some((p) => Math.abs(p.x - x) < pitch.x && Math.abs(p.y - y) < pitch.y));
    out[i] = { x, y };
  }
  return out;
}

export function move(positions: Positions, index: number, delta: Point): Positions {
  const next = { ...positions };
  const group = positions[index].group;
  const members = Object.keys(positions).filter((k) => +k === index || (group && positions[k].group === group));
  const shift = (axis: keyof Point) => {
    const offsets = members.map((k) => positions[k][axis]);
    return Math.min(
      100000 - Math.max(...offsets),
      Math.max(-100000 - Math.min(...offsets), Math.round(delta[axis])),
    );
  };
  const dx = shift("x");
  const dy = shift("y");
  for (const k of members) {
    const p = positions[k];
    next[k] = { ...p, x: p.x + dx, y: p.y + dy };
  }
  return next;
}

export function regroup(positions: Positions, selected: number[], dissolve = false): Positions {
  const members = new Set(selected.map((n) => positions[n].group).filter(Boolean));
  const next = { ...positions };
  const groups = Object.values(positions).map((p) => p.group);
  let id = 1;
  while (groups.includes("Group " + id)) id++;
  const group = [...members][0] ?? "Group " + id;
  for (const [key, p] of Object.entries(positions)) {
    if (selected.includes(+key) || (p.group && members.has(p.group))) {
      next[key] = dissolve ? { x: p.x, y: p.y } : { ...p, group };
    }
  }
  return next;
}

export function fit(points: Point[], frame: Size, viewport: Size, maxZoom = 1): Camera {
  const x = points.map((p) => (p.x * frame.width) / desktop.width);
  const y = points.map((p) => (p.y * frame.height) / desktop.height);
  const left = Math.min(...x);
  const top = Math.min(...y);
  const width = Math.max(...x) - left + frame.width;
  const height = Math.max(...y) - top + frame.height;
  const zoom = limitZoom(Math.min(maxZoom, (viewport.width - 44) / width, (viewport.height - 78) / height));
  return {
    zoom,
    x: (viewport.width - width * zoom) / 2 - left * zoom,
    y: (viewport.height + 34 - height * zoom) / 2 - top * zoom,
  };
}

// A stationary anchor zooms towards a cursor. A moving anchor handles the
// translation and scale of a two-finger pinch in one coordinate change.
export function zoomAt(camera: Camera, target: number, anchor: Point, to = anchor): Camera {
  const zoom = limitZoom(target);
  return {
    zoom,
    x: to.x + (camera.x - anchor.x) * (zoom / camera.zoom),
    y: to.y + (camera.y - anchor.y) * (zoom / camera.zoom),
  };
}

// Positions are saved relative to a zone so its items move together when
// more designs arrive or the review area changes size. Final stays on the right.
export type Zone = Point & Size;
export function boardGeometry(
  count: number,
  columns: number,
  finals: Record<number, number>,
  saved: Positions = {},
) {
  const indices = Array.from({ length: count }, (_, i) => i);
  function zone(final: boolean, origin: number) {
    const ids = indices.filter((i) => Boolean(finals[i]) === final);
    const previous: Positions = {};
    ids.forEach((id, index) => {
      if (saved[id]) previous[index] = saved[id];
    });
    const grid = positions(ids.length, final ? Math.max(1, Math.ceil(ids.length / 3)) : columns, previous);
    const items: Positions = {};
    ids.forEach((id, index) => {
      items[id] = { ...grid[index], x: grid[index].x + origin };
    });
    const points = Object.values(items);
    if (!points.length) points.push({ x: origin, y: 0 });
    const left = Math.min(...points.map((p) => p.x)),
      top = Math.min(...points.map((p) => p.y));
    const right = Math.max(...points.map((p) => p.x)) + desktop.width,
      bottom = Math.max(...points.map((p) => p.y)) + desktop.height;
    const box = { x: left - 54, y: top - 106, width: right - left + 108, height: bottom - top + 160 };
    return { items, box };
  }
  const review = zone(false, 0);
  const offset = review.box.x + review.box.width + 164;
  const selected = zone(true, offset);
  return { items: { ...review.items, ...selected.items }, review: review.box, final: selected.box, offset };
}

export function inZone(point: Point, zone: Zone) {
  return (
    point.x >= zone.x && point.x <= zone.x + zone.width && point.y >= zone.y && point.y <= zone.y + zone.height
  );
}

export function fitZones(review: Zone, final: Zone, frame: Size, viewport: Size): Camera {
  const sx = frame.width / desktop.width,
    sy = frame.height / desktop.height;
  const minX = review.x * sx,
    minY = Math.min(review.y, final.y) * sy;
  const width = (final.x + final.width) * sx - minX,
    height = Math.max(review.y + review.height, final.y + final.height) * sy - minY;
  const zoom = limitZoom(Math.min(1, (viewport.width - 72) / width, (viewport.height - 164) / height));
  return {
    zoom,
    x: (viewport.width - zoom * width) / 2 - minX * zoom,
    y: (viewport.height - zoom * height - 34) / 2 - minY * zoom,
  };
}
