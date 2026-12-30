import { test } from "node:test";
import { strict as assert } from "node:assert";
import {
  boardGeometry,
  fitZones,
  inZone,
  desktop,
  phone,
  fit,
  positions,
  regroup,
  move,
  zoomAt,
} from "../src/CanvasGeometry.ts";

test("streaming new frames skips both occupied and partly covered slots, leaving the original positions intact", () => {
  const saved = { 0: { x: 280, y: 0 }, 1: { x: 0, y: -350 } };
  const layout = positions(12, 4, saved);
  assert.deepEqual(Object.keys(saved), ["0", "1"]);
  assert.deepEqual(layout[0], saved[0]);
  assert.deepEqual(layout[1], saved[1]);
  assert.deepEqual(layout[2], positions(3, 4)[2]);
  for (let i = 2; i < 12; i++) {
    for (let j = 0; j < i; j++) {
      const dx = Math.abs(layout[i].x - layout[j].x);
      const dy = Math.abs(layout[i].y - layout[j].y);
      assert.ok(dx >= desktop.width || dy >= desktop.height);
    }
  }
});

test("joining groups moves all members together, clamps as a unit and can be undone with ungroup", () => {
  const board = positions(5, 3);
  const a = regroup(board, [0, 1]);
  const b = regroup(a, [2, 3]);
  assert.notEqual(b[1].group, b[3].group);
  const merged = regroup(b, [1, 3]);
  const moved = move(merged, 2, { x: 123456, y: -123456 });
  assert.equal(moved[2].x, 100000);
  assert.equal(moved[0].y, -100000);
  for (const i of [0, 1, 2, 3]) {
    assert.equal(moved[i].group, a[0].group);
    assert.equal(moved[i].x - moved[0].x, board[i].x);
    assert.equal(moved[i].y - moved[0].y, board[i].y);
  }
  assert.deepEqual(moved[4], board[4]);
  assert.deepEqual(regroup(merged, [3], true), board);
  assert.equal(board[0].group, undefined);
});

test("fit includes negative origins and a consistent screen-space gutter at either preview width", () => {
  const points = Object.values(move(positions(8, 4), 0, { x: -180, y: -70 }));
  for (const frame of [desktop, phone]) {
    for (const size of [
      { width: 390, height: 550 },
      { width: 1440, height: 720 },
    ]) {
      const c = fit(points, frame, size);
      for (const p of points) {
        const x = c.x + (p.x * c.zoom * frame.width) / desktop.width;
        const y = c.y + (p.y * c.zoom * frame.height) / desktop.height;
        assert.ok(x >= 21 && y >= 55);
        assert.ok(x + frame.width * c.zoom <= size.width - 21);
        assert.ok(y + frame.height * c.zoom <= size.height - 21);
      }
    }
  }
});

test("wheel zoom preserves the pointer anchor, pinch follows its moving centre even at zoom limits", () => {
  const c = { x: -65, y: 30, zoom: 0.5 };
  const origin = { x: 170, y: 210 };
  for (const target of [0, 1.4, 10]) {
    for (const dest of [origin, { x: 235, y: 185 }]) {
      const result = zoomAt(c, target, origin, dest);
      assert.ok(result.zoom > 0 && result.zoom <= 2.5);
      for (const axis of ["x", "y"]) {
        const before = (origin[axis] - c[axis]) / c.zoom;
        const after = (dest[axis] - result[axis]) / result.zoom;
        assert.ok(Math.abs(after - before) < 1e-6);
      }
    }
  }
});

test("Final has a visible drop target, independent coordinates and space for new arrivals", () => {
  for (const ids of [{}, { 0: 1 }, { 0: 1, 1: 2, 2: 3 }]) {
    const layout = boardGeometry(3, 2, ids);
    for (const [key, pt] of Object.entries(layout.items)) {
      const centre = { x: pt.x + desktop.width / 2, y: pt.y + desktop.height / 2 };
      assert.equal(inZone(centre, layout.review), !ids[key]);
      assert.equal(inZone(centre, layout.final), !!ids[key]);
    }
    for (const frame of [desktop, phone]) {
      const v = { width: 1440, height: 760 };
      const c = fitZones(layout.review, layout.final, frame, v);
      for (const box of [layout.review, layout.final]) {
        const left = c.x + (box.x * c.zoom * frame.width) / desktop.width;
        const top = c.y + (box.y * c.zoom * frame.height) / desktop.height;
        assert.ok(left >= 30 && top > 40);
        assert.ok(left + (box.width * c.zoom * frame.width) / desktop.width <= v.width - 30);
        assert.ok(top + (box.height * c.zoom * frame.height) / desktop.height <= v.height - 80);
      }
    }
  }
});
