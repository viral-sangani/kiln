import { text } from "../engine";
import type { Script } from "../index";

// Books the seats: the burst comes from the button.
const play: Script = async (hand) => {
  await hand.press(text("Book 2 seats"));
  await hand.wait(1600);
};
export default play;
