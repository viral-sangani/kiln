import { text } from "../engine";
import type { Script } from "../index";

// Opens the dome and waits for the roof.
const play: Script = async (hand) => {
  await hand.press(text("Open the dome"));
  await hand.leave();
  await hand.wait(2200);
};
export default play;
