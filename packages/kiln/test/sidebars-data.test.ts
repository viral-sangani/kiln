// Tree moves, list windows and clocks behind AI sidebar, Data grid and Voice note (src/core/sidebars-data.ts).
import { describe, expect, it } from "vitest";
import { findTreeNode, flattenTree, formatClock, moveIndex, moveTreeNode, rowWindow, treeContains, updateTreeNode } from "../src/core/sidebars-data.js";

interface Node {
  id: string;
  kind: "folder" | "file";
  children?: Node[];
  disabled?: boolean;
}

const TREE: Node[] = [
  {
    id: "a",
    kind: "folder",
    children: [
      { id: "a1", kind: "file" },
      { id: "a2", kind: "folder", children: [{ id: "a2x", kind: "file" }] },
    ],
  },
  { id: "b", kind: "folder", children: [], disabled: true },
  { id: "c", kind: "file" },
];

const isFolder = (node: Node) => node.kind === "folder";
const ids = (items: Node[]): unknown => items.map((node) => (node.children ? { [node.id]: ids(node.children) } : node.id));

describe("flattenTree", () => {
  it("lists top-level rows and the children of expanded ones, depth first", () => {
    expect(flattenTree(TREE, new Set()).map((row) => row.node.id)).toEqual(["a", "b", "c"]);
    const rows = flattenTree(TREE, new Set(["a", "a2"]));
    expect(rows.map((row) => [row.node.id, row.depth, row.parentId])).toEqual([
      ["a", 0, null],
      ["a1", 1, "a"],
      ["a2", 1, "a"],
      ["a2x", 2, "a2"],
      ["b", 0, null],
      ["c", 0, null],
    ]);
  });

  it("skips a collapsed branch even when its children are expanded", () => {
    expect(flattenTree(TREE, new Set(["a2"])).map((row) => row.node.id)).toEqual(["a", "b", "c"]);
  });
});

describe("findTreeNode and treeContains", () => {
  it("finds a node at any depth", () => {
    expect(findTreeNode(TREE, "a2x")?.id).toBe("a2x");
    expect(findTreeNode(TREE, "missing")).toBeUndefined();
  });

  it("knows a node's own branch", () => {
    const a = findTreeNode(TREE, "a")!;
    expect(treeContains(a, "a")).toBe(true);
    expect(treeContains(a, "a2x")).toBe(true);
    expect(treeContains(a, "c")).toBe(false);
  });
});

describe("moveTreeNode", () => {
  it("moves a node before, after or inside another", () => {
    expect(ids(moveTreeNode(TREE, { itemId: "c", targetId: "a", position: "before" }, isFolder)!)).toEqual(["c", { a: ["a1", { a2: ["a2x"] }] }, { b: [] }]);
    expect(ids(moveTreeNode(TREE, { itemId: "a1", targetId: "c", position: "after" }, isFolder)!)).toEqual([{ a: [{ a2: ["a2x"] }] }, { b: [] }, "c", "a1"]);
    expect(ids(moveTreeNode(TREE, { itemId: "c", targetId: "a2", position: "inside" }, isFolder)!)).toEqual([{ a: ["a1", { a2: ["a2x", "c"] }] }, { b: [] }]);
  });

  it("moves to the end of the top level when there is no target", () => {
    expect(ids(moveTreeNode(TREE, { itemId: "a2x", targetId: null, position: "after" }, isFolder)!)).toEqual([{ a: ["a1", { a2: [] }] }, { b: [] }, "c", "a2x"]);
  });

  it("refuses moves that cannot happen", () => {
    // Into its own branch, or onto itself.
    expect(moveTreeNode(TREE, { itemId: "a", targetId: "a2", position: "inside" }, isFolder)).toBeNull();
    expect(moveTreeNode(TREE, { itemId: "a", targetId: "a", position: "before" }, isFolder)).toBeNull();
    // Inside something that holds no children, or a disabled folder.
    expect(moveTreeNode(TREE, { itemId: "a1", targetId: "c", position: "inside" }, isFolder)).toBeNull();
    expect(moveTreeNode(TREE, { itemId: "a1", targetId: "b", position: "inside" }, isFolder)).toBeNull();
    // A disabled node, or ids that are not there.
    expect(moveTreeNode(TREE, { itemId: "b", targetId: "c", position: "after" }, isFolder)).toBeNull();
    expect(moveTreeNode(TREE, { itemId: "missing", targetId: "c", position: "after" }, isFolder)).toBeNull();
    expect(moveTreeNode(TREE, { itemId: "c", targetId: "missing", position: "after" }, isFolder)).toBeNull();
  });

  it("leaves the tree it was given alone", () => {
    const before = JSON.stringify(TREE);
    moveTreeNode(TREE, { itemId: "a2x", targetId: "c", position: "before" }, isFolder);
    expect(JSON.stringify(TREE)).toBe(before);
  });
});

describe("updateTreeNode", () => {
  it("changes one node and keeps the identity of untouched branches", () => {
    const next = updateTreeNode(TREE, "a2x", { kind: "folder" });
    expect(findTreeNode(next, "a2x")?.kind).toBe("folder");
    expect(next[1]).toBe(TREE[1]);
    expect(next[2]).toBe(TREE[2]);
    expect(next[0]).not.toBe(TREE[0]);
    expect(next[0]!.children![0]).toBe(TREE[0]!.children![0]);
  });

  it("returns the same array when the id is not there", () => {
    expect(updateTreeNode(TREE, "missing", { kind: "file" })).toBe(TREE);
  });
});

describe("rowWindow", () => {
  it("renders the rows in view plus the overscan, and spaces for the rest", () => {
    expect(rowWindow({ scrollTop: 0, viewport: 400, rowHeight: 40, count: 1000, overscan: 5 })).toEqual({ start: 0, end: 16, before: 0, after: 984 * 40 });
    expect(rowWindow({ scrollTop: 4000, viewport: 400, rowHeight: 40, count: 1000, overscan: 5 })).toEqual({ start: 95, end: 116, before: 95 * 40, after: 884 * 40 });
  });

  it("stops at the ends of the list", () => {
    expect(rowWindow({ scrollTop: 39_800, viewport: 400, rowHeight: 40, count: 1000, overscan: 5 })).toMatchObject({ end: 1000, after: 0 });
    expect(rowWindow({ scrollTop: 0, viewport: 400, rowHeight: 40, count: 3 })).toEqual({ start: 0, end: 3, before: 0, after: 0 });
    expect(rowWindow({ scrollTop: -50, viewport: 400, rowHeight: 40, count: 3 }).start).toBe(0);
  });

  it("renders nothing for an empty list", () => {
    expect(rowWindow({ scrollTop: 0, viewport: 400, rowHeight: 40, count: 0 })).toEqual({ start: 0, end: 0, before: 0, after: 0 });
  });
});

describe("moveIndex", () => {
  it("moves an item to a new index", () => {
    expect(moveIndex(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveIndex(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
  });

  it("clamps the target and ignores a missing source", () => {
    expect(moveIndex(["a", "b", "c"], 0, 99)).toEqual(["b", "c", "a"]);
    expect(moveIndex(["a", "b", "c"], 5, 0)).toEqual(["a", "b", "c"]);
  });
});

describe("formatClock", () => {
  it("reads minutes and seconds", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(9_900)).toBe("0:09");
    expect(formatClock(75_000)).toBe("1:15");
    expect(formatClock(600_000)).toBe("10:00");
    expect(formatClock(-5)).toBe("0:00");
  });
});
