import type { Script } from "../index";

// Points along the stars, so they light up to the pointer, and gives four.
const play: Script = async (hand) => {
  const stars = await hand.find("[role='slider']");
  await hand.hover({ target: stars, x: 0.15 }, 250);
  await hand.move({ target: stars, x: 0.9 }, { duration: 900 });
  await hand.press({ target: stars, x: 0.7 });
  await hand.wait(400);
  await hand.leave();
};
export default play;
