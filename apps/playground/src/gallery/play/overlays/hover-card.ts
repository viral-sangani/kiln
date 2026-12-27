import type { Script } from "../index";

// Points at what has one, and rests there with it showing.
const play: Script = async (hand) => {
  const targets = hand.all("[aria-describedby], a, button");
  const first = targets[0];
  if (!first) return;
  await hand.hover(first, 1300);
  if (targets[1]) await hand.hover(targets[1], 1100);
  hand.stay();
};
export default play;
