import type { Script } from "../index";

// Drags the first divider, so the folders panel widens and the others give way.
const play: Script = async (hand) => {
  const divider = await hand.find("[role='separator']");
  const group = divider.parentElement;
  if (!group) return;
  await hand.drag({ target: divider }, { target: () => group, x: 0.42, y: 0.5 }, { duration: 1100 });
  await hand.wait(400);
  await hand.leave();
};
export default play;
