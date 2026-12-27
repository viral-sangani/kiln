import type { Hand } from "./engine";

/*
 * Charts show their numbers when pointed at. A chart's script runs the pointer across the plot, pausing on a few
 * points, and rests on the last, so its tooltip stays up as the hand goes. Scripts find the plot and its marks by
 * what they are, not by the demo's data, so a demo can change its numbers without breaking its script.
 */

export interface Sweep {
  /** Where the plot is: its card's first child by default, the whole chart. */
  plot?: string;
  /** Marks to visit, e.g. bars or slices: a few spread across them, the last one held. Else points along a line. */
  marks?: string;
  /** How many stops. */
  stops?: number;
  /** For a line: where it crosses the plot, 0 at the top or start, and where it starts and ends along it. */
  at?: number;
  from?: number;
  to?: number;
  /** A line across the plot (default) or down it, as for a funnel. */
  axis?: "x" | "y";
}

/** Visits a few points of a chart and rests on the last, so its tooltip shows. */
export async function sweep(hand: Hand, { plot, marks, stops = 3, at = 0.55, from = 0.25, to = 0.75, axis = "x" }: Sweep = {}) {
  if (marks) {
    const list = hand.all(marks).filter((el) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    });
    if (list.length) {
      const picks = Array.from({ length: Math.min(stops, list.length) }, (_, i) => list[Math.round(((list.length - 1) * (i + 1)) / (stops + 1))]!);
      for (const [i, mark] of picks.entries()) await hand.hover(mark, i === picks.length - 1 ? 400 : 650);
      hand.stay();
      return;
    }
  }
  const area = plot ? await hand.find(plot) : (hand.root.firstElementChild ?? hand.root);
  for (let i = 0; i < stops; i++) {
    const along = stops > 1 ? from + ((to - from) * i) / (stops - 1) : from;
    await hand.hover(axis === "x" ? { target: area, x: along, y: at } : { target: area, x: at, y: along }, i === stops - 1 ? 400 : 650);
  }
  hand.stay();
}
