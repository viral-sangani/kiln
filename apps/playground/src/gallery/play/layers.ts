import type { Hand } from "./engine";

/*
 * Shared steps for previews that open a layer. They find the trigger by what it is (it says it opens something, with
 * aria-haspopup or aria-expanded), not by its words, so a demo can change its copy without breaking its script.
 */

/** What opens a layer: a control that says so, else the demo's first button. */
const TRIGGER = "[aria-haspopup]:not([aria-haspopup='false']), [aria-expanded], [role='combobox']";

/** The demo's trigger: the first control that opens something, or its first button. */
export async function trigger(hand: Hand) {
  return hand.all(TRIGGER)[0] ?? (await hand.find("button"));
}

/**
 * Presses the trigger and waits for the layer to show. `x` is where across it, from 0 at its start to 1 at its end: a
 * field full of chips opens from its arrow, not from the middle, where a chip's own button may be.
 */
export async function open(hand: Hand, how: "press" | "hover" | "context" = "press", x = 0.5) {
  const el = { target: await trigger(hand), x };
  if (how === "hover") await hand.hover(el, 900);
  else if (how === "context") await hand.context(el);
  else await hand.press(el);
  await hand.wait(350);
}

/** Runs the pointer down a few items of the open menu or list, so the highlight follows it. */
export async function browse(hand: Hand, items = "[role='menuitem'], [role='option'], [role='menuitemradio'], [role='menuitemcheckbox']", count = 3) {
  const list = hand.all(items).filter((el) => !el.closest("[hidden], [inert]"));
  for (const item of list.slice(0, count)) await hand.hover({ target: item, x: 0.35 }, 260);
}

/** Opens a dialog, sheet or other modal layer, and leaves it open with the hand off it. */
export async function openModal(hand: Hand) {
  await open(hand);
  await hand.wait(250);
  await hand.leave();
  await hand.wait(600);
}

/** Opens a menu or list, runs down it, and leaves it open. */
export async function openList(hand: Hand, how: "press" | "context" = "press", x?: number) {
  await open(hand, how, x);
  await browse(hand);
  await hand.wait(300);
}
