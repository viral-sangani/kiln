import type { Script } from "../index";

// Runs down the menu, so the pill glides after the pointer, and picks one.
const play: Script = async (hand) => {
  const items = hand.all("button");
  for (const item of items.slice(0, 4)) await hand.hover({ target: item, x: 0.3 }, 260);
  await hand.press({ target: items[2] ?? items[0]!, x: 0.3 });
  await hand.wait(300);
  await hand.leave();
};
export default play;
