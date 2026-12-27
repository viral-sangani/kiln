import type { Script } from "../index";

// Drags the ruler along, so the value under the needle changes.
const play: Script = async (hand) => {
  const ruler = await hand.find("[role='slider']");
  await hand.drag({ target: ruler, x: 0.6 }, { target: ruler, x: 0.3 }, { duration: 1200 });
  await hand.wait(500);
  await hand.leave();
};
export default play;
