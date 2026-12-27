import type { Script } from "../index";

// Runs along the review's actions, which open one at a time, then saves it.
const play: Script = async (hand) => {
  const review = hand.all("[aria-label='Review actions'] button");
  for (const button of review.slice(0, 2)) await hand.hover(button, 450);
  if (review[1]) await hand.press(review[1]);
  await hand.wait(1200);
};
export default play;
