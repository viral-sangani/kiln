import { text } from "../engine";
import type { Script } from "../index";

// Makes the seat a member's, refreshes the seats left, and moves the dome on.
const play: Script = async (hand) => {
  await hand.press(text("Member"));
  await hand.wait(800);
  await hand.press(text("Refresh"));
  await hand.wait(500);
  await hand.press(text("Next"));
  await hand.wait(700);
  await hand.leave();
};
export default play;
