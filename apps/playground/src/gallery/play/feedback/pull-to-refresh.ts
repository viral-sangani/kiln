import type { Script } from "../index";

// Pulls the list down past the line and lets go, so it refreshes.
const play: Script = async (hand) => {
  const list = hand.root.firstElementChild;
  if (!list) return;
  await hand.drag({ target: list, x: 0.5, y: 0.25 }, { target: list, x: 0.5, y: 0.7 }, { duration: 900 });
  await hand.wait(1200);
  await hand.leave();
};
export default play;
