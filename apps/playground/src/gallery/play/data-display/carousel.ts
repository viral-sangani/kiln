import type { Script } from "../index";

// Moves on two slides with the next button.
const play: Script = async (hand) => {
  const next = await hand.find("[aria-label='Next slide'], [aria-label^='Next']");
  await hand.press(next);
  await hand.wait(650);
  await hand.press(next);
  await hand.wait(600);
  await hand.leave();
};
export default play;
