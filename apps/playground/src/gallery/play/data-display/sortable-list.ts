import type { Script } from "../index";

// Drags the first stage down by its handle, below the third.
const play: Script = async (hand) => {
  const handle = await hand.find("[aria-label^='Reorder']");
  const items = hand.all("li");
  const below = items[2];
  if (!below) return;
  await hand.drag({ target: handle }, { target: below, x: 0.03, y: 0.85 }, { duration: 1200 });
  await hand.wait(500);
  await hand.leave();
};
export default play;
