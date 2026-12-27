import { text } from "../engine";
import type { Script } from "../index";

// Pays, and the confirmation washes in.
const play: Script = async (hand) => {
  await hand.press(text(/^Pay /));
  await hand.leave();
  await hand.wait(1400);
};
export default play;
