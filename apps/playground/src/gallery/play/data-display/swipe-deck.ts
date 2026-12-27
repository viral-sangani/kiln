import type { Script } from "../index";

// Throws the top card to the right, keeping it, and the next one comes up.
const play: Script = async (hand) => {
  const deck = await hand.find("[role='group']");
  await hand.drag({ target: deck, x: 0.5, y: 0.45 }, { target: deck, x: 1.25, y: 0.4 }, { duration: 650 });
  await hand.wait(700);
  await hand.leave();
};
export default play;
