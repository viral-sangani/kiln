import { text } from "../engine";
import type { Script } from "../index";

// Asks for a new forecast and watches it resolve in.
const play: Script = async (hand) => {
  await hand.press(text("Check the forecast again"));
  await hand.leave();
  await hand.wait(3200);
};
export default play;
