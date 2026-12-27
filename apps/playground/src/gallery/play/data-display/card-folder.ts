import type { Script } from "../index";

// Points at the card, so it lifts out of its folder, and opens its details.
const play: Script = async (hand) => {
  const card = await hand.find("button");
  await hand.hover(card, 900);
  const details = hand.all("button")[1];
  if (details) await hand.press(details);
  await hand.wait(700);
  await hand.leave();
};
export default play;
