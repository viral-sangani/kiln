import { text } from "../engine";
import type { Script } from "../index";

// Shows the other two styles, ending on Waves.
const play: Script = async (hand) => {
  await hand.wait(600);
  await hand.press(text("Dots"));
  await hand.wait(1300);
  await hand.press(text("Waves"));
  await hand.leave();
};
export default play;
