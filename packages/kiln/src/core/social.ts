/*!
 * Kiln · core · social helpers
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/components/comment-thread/comment-thread.tsx and
 * reactions/reactions.tsx @ 8302b52. Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in
 * THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: the tree walks, the mention split and the reaction toggle as pure functions with their own tests,
 * shared by Reactions and Comment thread; whole-number poll shares that add up to 100 for Poll (new). No Tailwind
 * classes, since core is not a Tailwind source.
 */

// Shared by Porcelain's social components: Reactions, Poll and Comment thread. Tested in packages/kiln/test/social.test.ts.

/* Reactions ----------------------------------------------------------------------------------------------------- */

/** One reaction under a post: which one, how many people chose it, and whether the viewer is one of them. */
export interface SocialReaction {
  id: string;
  count: number;
  reacted: boolean;
}

/**
 * Adds or takes back the viewer's reaction `id`. A reaction the viewer has not chosen gains one (a new one joins the
 * end); one they have chosen loses one, and leaves the list when nobody is left. Returns the next list, whether the
 * viewer now has it, and its new count.
 */
export function socialToggleReaction(list: readonly SocialReaction[], id: string): { next: SocialReaction[]; reacted: boolean; count: number } {
  const current = list.find((reaction) => reaction.id === id && reaction.count > 0);
  const reacted = !current?.reacted;
  const count = Math.max(0, (current?.count ?? 0) + (reacted ? 1 : -1));
  const next = current
    ? list.map((reaction) => (reaction.id === id ? { ...reaction, count, reacted } : reaction)).filter((reaction) => reaction.count > 0)
    : [...list.filter((reaction) => reaction.id !== id), { id, count: 1, reacted: true }];
  return { next, reacted, count };
}

/* Polls --------------------------------------------------------------------------------------------------------- */

/**
 * Each count's share of the total as whole percentages that add up to exactly 100 (largest remainder: the floors first,
 * then a point each to the biggest leftovers, ties to the earlier option). All zeros when nobody has voted.
 */
export function socialPollShares(votes: readonly number[]): number[] {
  const counts = votes.map((n) => (Number.isFinite(n) && n > 0 ? n : 0));
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (total === 0) return counts.map(() => 0);
  const exact = counts.map((n) => (n / total) * 100);
  const shares = exact.map(Math.floor);
  let left = 100 - shares.reduce((sum, n) => sum + n, 0);
  const order = exact.map((value, index) => ({ index, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (const { index } of order) {
    if (left <= 0) break;
    shares[index]! += 1;
    left -= 1;
  }
  return shares;
}

/* Threads ------------------------------------------------------------------------------------------------------- */

/** A node of a reply tree: an id, its replies, and whether it was deleted but kept for its replies. */
export interface SocialTreeNode<T> {
  id: string;
  replies?: T[];
  deleted?: boolean;
}

/** A new tree where the node `id` is replaced by `fn(node)`, or removed when `fn` returns null. Other nodes are kept. */
export function socialTreeMap<T extends SocialTreeNode<T>>(list: readonly T[], id: string, fn: (node: T) => T | null): T[] {
  return list.flatMap((node) => {
    if (node.id === id) {
      const next = fn(node);
      return next ? [next] : [];
    }
    return node.replies?.length ? [{ ...node, replies: socialTreeMap(node.replies, id, fn) }] : [node];
  });
}

/** How many nodes the tree holds, leaving out deleted ones kept as placeholders. */
export function socialTreeCount<T extends SocialTreeNode<T>>(list: readonly T[]): number {
  return list.reduce((sum, node) => sum + (node.deleted ? 0 : 1) + socialTreeCount(node.replies ?? []), 0);
}

/** The ids from the root down to `id`, both included, or null when it is not in the tree. */
export function socialTreePath<T extends SocialTreeNode<T>>(list: readonly T[], id: string, trail: string[] = []): string[] | null {
  for (const node of list) {
    if (node.id === id) return [...trail, id];
    const found = socialTreePath(node.replies ?? [], id, [...trail, node.id]);
    if (found) return found;
  }
  return null;
}

/** The node `id`, wherever it sits in the tree. */
export function socialTreeFind<T extends SocialTreeNode<T>>(list: readonly T[], id: string): T | null {
  for (const node of list) {
    if (node.id === id) return node;
    const found = socialTreeFind(node.replies ?? [], id);
    if (found) return found;
  }
  return null;
}

/**
 * Where a reply to `id` goes when replies may nest only `maxDepth` levels: the node itself, or its deepest allowed
 * ancestor. Null when `id` is not in the tree or `maxDepth` is 0: the reply then starts a new top-level comment.
 */
export function socialReplyParent<T extends SocialTreeNode<T>>(list: readonly T[], id: string, maxDepth: number): string | null {
  const path = socialTreePath(list, id);
  if (!path || maxDepth < 1) return null;
  return path[Math.min(path.length, Math.floor(maxDepth)) - 1] ?? null;
}

/** Splits text around the "@Full Name" mentions of the given names, longest names first: odd indexes are mentions. */
export function socialSplitMentions(text: string, names: readonly string[]): string[] {
  const escaped = [...new Set(names.filter(Boolean))].sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return [text];
  return text.split(new RegExp(`(@(?:${escaped.join("|")}))`, "g"));
}
