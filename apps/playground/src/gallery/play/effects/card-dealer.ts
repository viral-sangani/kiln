import { text } from "../engine";
import type { Script } from "../index";

// Looks over the hand, plays a card onto the pile, and deals more.
const play: Script = async (hand) => {
  const cards = hand.all("section button");
  for (const card of cards.slice(1, 3)) await hand.hover({ target: card, y: 0.3 }, 350);
  if (cards[2]) await hand.press({ target: cards[2], y: 0.3 });
  await hand.wait(700);
  await hand.press(text("Deal 3"));
  await hand.leave();
  await hand.wait(800);
};
export default play;
