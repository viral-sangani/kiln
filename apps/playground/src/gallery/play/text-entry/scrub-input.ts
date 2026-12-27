import type { Script } from "../index";

// Drags the width field's label to the right, so its number scrubs up.
const play: Script = async (hand) => {
  const label = await hand.find("label");
  await hand.drag({ target: label }, { target: label, x: 6 }, { duration: 1300 });
  await hand.wait(400);
  await hand.leave();
};
export default play;
