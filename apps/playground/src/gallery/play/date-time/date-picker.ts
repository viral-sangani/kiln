import { open } from "../layers";
import type { Script } from "../index";

// Opens the picker, and leaves it open.
const play: Script = async (hand) => {
  await open(hand);
  await hand.leave();
  await hand.wait(500);
};
export default play;
