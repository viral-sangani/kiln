import type { Script } from "../index";

// Presses three of the controls, so each morphs into its other state.
const play: Script = async (hand) => {
  const buttons = hand.all("button");
  for (const at of [0, 2, 3]) {
    const button = buttons[at];
    if (!button) continue;
    await hand.press(button);
    await hand.wait(450);
  }
  await hand.leave();
};
export default play;
