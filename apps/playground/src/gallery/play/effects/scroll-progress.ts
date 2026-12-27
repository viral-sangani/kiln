import type { Script } from "../index";

// Reads down the guide: the bar and the ring fill.
const play: Script = async (hand) => {
  const box = await hand.find("[role='region']");
  await hand.hover({ target: box, x: 0.6, y: 0.6 }, 200);
  await hand.scroll(box, "end", { duration: 2600 });
  await hand.leave();
};
export default play;
