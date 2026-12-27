import type { Hand } from "./engine";

/*
 * Small buttons whose point is what they do when pressed: a heart that fills, a count that climbs, a label that swaps.
 * The script presses a few of the demo's buttons by their place in it, in order, so a demo can change its words.
 */

/** Presses the demo's buttons at these places (0 is the first), each as often as it is listed, then moves away. */
export async function tap(hand: Hand, places: number[], gap = 550) {
  const buttons = hand.all("button").filter((el) => !el.closest("[inert], [hidden]"));
  for (const place of places) {
    const button = buttons[place];
    if (!button) continue;
    await hand.press(button);
    await hand.wait(gap);
  }
  await hand.leave();
}
