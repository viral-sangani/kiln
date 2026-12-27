import type { Script } from "../index";

// Leans the pass one way, then the other.
const play: Script = async (hand) => {
  const card = await hand.find(":scope > *");
  await hand.move({ target: card, x: 0.15, y: 0.2 });
  await hand.move({ target: card, x: 0.85, y: 0.25 }, { duration: 900 });
  await hand.move({ target: card, x: 0.75, y: 0.85 }, { duration: 700 });
  await hand.move({ target: card, x: 0.2, y: 0.75 }, { duration: 800 });
  await hand.leave();
};
export default play;
