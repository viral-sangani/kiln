// The pure helpers behind Reactions, Poll and Comment thread.
import { describe, expect, it } from "vitest";
import {
  socialPollShares,
  socialReplyParent,
  socialSplitMentions,
  socialToggleReaction,
  socialTreeCount,
  socialTreeFind,
  socialTreeMap,
  socialTreePath,
  type SocialReaction,
} from "../src/core/social.js";

describe("socialToggleReaction", () => {
  const list: SocialReaction[] = [
    { id: "like", count: 3, reacted: false },
    { id: "love", count: 1, reacted: true },
  ];

  it("adds the viewer to a reaction they have not chosen", () => {
    const result = socialToggleReaction(list, "like");
    expect(result).toEqual({ next: [{ id: "like", count: 4, reacted: true }, list[1]], reacted: true, count: 4 });
    expect(list[0]).toEqual({ id: "like", count: 3, reacted: false });
  });

  it("takes the viewer's reaction back, and drops it when nobody is left", () => {
    const result = socialToggleReaction(list, "love");
    expect(result).toEqual({ next: [list[0]], reacted: false, count: 0 });
  });

  it("puts a new reaction at the end", () => {
    const result = socialToggleReaction(list, "fire");
    expect(result.next.map((reaction) => reaction.id)).toEqual(["like", "love", "fire"]);
    expect(result).toMatchObject({ reacted: true, count: 1 });
  });

  it("treats an emptied entry as new", () => {
    const result = socialToggleReaction([{ id: "haha", count: 0, reacted: false }], "haha");
    expect(result.next).toEqual([{ id: "haha", count: 1, reacted: true }]);
  });
});

describe("socialPollShares", () => {
  it("rounds to whole percentages that add up to 100", () => {
    expect(socialPollShares([1, 1, 1])).toEqual([34, 33, 33]);
    expect(socialPollShares([2, 1])).toEqual([67, 33]);
    expect(socialPollShares([10, 20, 70])).toEqual([10, 20, 70]);
    const shares = socialPollShares([7, 13, 29, 3]);
    expect(shares.reduce((sum, n) => sum + n, 0)).toBe(100);
  });

  it("gives the leftover points to the biggest remainders", () => {
    // 16.67, 16.67, 66.67: the floors make 98, and the three .67 remainders tie, so the first two win.
    expect(socialPollShares([1, 1, 4])).toEqual([17, 17, 66]);
  });

  it("is all zeros when nobody has voted, and ignores bad counts", () => {
    expect(socialPollShares([0, 0])).toEqual([0, 0]);
    expect(socialPollShares([])).toEqual([]);
    expect(socialPollShares([Number.NaN, -3, 5])).toEqual([0, 0, 100]);
  });
});

interface Node {
  id: string;
  text?: string;
  deleted?: boolean;
  replies?: Node[];
}

const TREE: Node[] = [
  { id: "a", replies: [{ id: "a1", replies: [{ id: "a1x" }] }, { id: "a2", deleted: true, replies: [{ id: "a2x" }] }] },
  { id: "b" },
];

describe("reply trees", () => {
  it("maps one node anywhere in the tree and keeps the rest", () => {
    const next = socialTreeMap(TREE, "a1x", (node) => ({ ...node, text: "edited" }));
    expect(socialTreeFind(next, "a1x")).toEqual({ id: "a1x", text: "edited" });
    expect(socialTreeFind(TREE, "a1x")).toEqual({ id: "a1x" });
    expect(next[1]).toBe(TREE[1]);
  });

  it("removes a node when the map returns null", () => {
    const next = socialTreeMap(TREE, "a1", () => null);
    expect(socialTreeFind(next, "a1")).toBeNull();
    expect(socialTreeFind(next, "a1x")).toBeNull();
    expect(next[0]!.replies!.map((node) => node.id)).toEqual(["a2"]);
  });

  it("counts nodes without the deleted placeholders", () => {
    expect(socialTreeCount(TREE)).toBe(5);
    expect(socialTreeCount([])).toBe(0);
  });

  it("finds the path from the root", () => {
    expect(socialTreePath(TREE, "a1x")).toEqual(["a", "a1", "a1x"]);
    expect(socialTreePath(TREE, "b")).toEqual(["b"]);
    expect(socialTreePath(TREE, "zz")).toBeNull();
  });

  it("caps where a reply nests", () => {
    expect(socialReplyParent(TREE, "a1x", 2)).toBe("a1");
    expect(socialReplyParent(TREE, "a1", 2)).toBe("a1");
    expect(socialReplyParent(TREE, "a1x", 1)).toBe("a");
    expect(socialReplyParent(TREE, "b", 3)).toBe("b");
    expect(socialReplyParent(TREE, "a1x", 0)).toBeNull();
    expect(socialReplyParent(TREE, "zz", 2)).toBeNull();
  });
});

describe("socialSplitMentions", () => {
  it("puts mentions at odd indexes, longest names first", () => {
    expect(socialSplitMentions("Thanks @Maya Chen and @Maya, see @Jon Park.", ["Maya", "Maya Chen", "Jon Park"])).toEqual([
      "Thanks ",
      "@Maya Chen",
      " and ",
      "@Maya",
      ", see ",
      "@Jon Park",
      ".",
    ]);
  });

  it("escapes names and leaves text without mentions whole", () => {
    expect(socialSplitMentions("Ask @A.J. (ops)", ["A.J."])).toEqual(["Ask ", "@A.J.", " (ops)"]);
    expect(socialSplitMentions("No one here", [])).toEqual(["No one here"]);
    expect(socialSplitMentions("Email a@b.c", ["Maya"])).toEqual(["Email a@b.c"]);
  });
});
