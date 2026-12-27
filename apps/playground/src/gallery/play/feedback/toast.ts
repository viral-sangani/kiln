import type { Script } from "../index";

// Presses the first button, which raises a toast.
const play: Script = async (hand) => {
  const button = await hand.find("button");
  await hand.press(button);
  await hand.leave();
  await hand.wait(1200);
};
export default play;
