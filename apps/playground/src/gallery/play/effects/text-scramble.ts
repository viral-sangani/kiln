import { text } from "../engine";
import type { Script } from "../index";

// Passes over the nav, then asks for a new door code.
const play: Script = async (hand) => {
  for (const link of hand.all("nav a")) await hand.hover({ target: link, y: 0.6 }, 320);
  await hand.press(text("New code"));
  await hand.wait(900);
  await hand.leave();
};
export default play;
