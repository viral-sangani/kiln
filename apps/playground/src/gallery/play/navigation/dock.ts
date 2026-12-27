import type { Script } from "../index";

// Runs along the dock, so the icons swell under the pointer, and rests on one.
const play: Script = async (hand) => {
  const icons = hand.all("button");
  const first = icons[0];
  const last = icons[icons.length - 2] ?? icons[icons.length - 1];
  if (!first || !last) return;
  await hand.hover(first, 200);
  await hand.move(last, { duration: 1500 });
  await hand.hover(icons[Math.floor(icons.length / 2)]!, 500);
  hand.stay();
};
export default play;
