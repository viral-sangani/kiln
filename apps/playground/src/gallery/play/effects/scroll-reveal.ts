import type { Script } from "../index";

// Scrolls down to the tips, which rise into place.
const play: Script = async (hand) => {
  const box = await hand.find("[role='region']");
  await hand.hover({ target: box, x: 0.6, y: 0.6 }, 200);
  await hand.scroll(box, "end", { duration: 1800 });
  await hand.leave();
  await hand.wait(900);
};
export default play;
