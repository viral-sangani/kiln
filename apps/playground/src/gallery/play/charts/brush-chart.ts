import type { Script } from "../index";

// Drags the window back along the strip, so the chart above zooms to an earlier stretch.
const play: Script = async (hand) => {
  const range = hand.all("[role='slider']")[1];
  const strip = range?.parentElement;
  if (!range || !strip) return;
  await hand.drag({ target: range, x: 0.5 }, { target: () => strip, x: 0.42, y: 0.5 }, { duration: 1500 });
  await hand.wait(600);
  await hand.leave();
};
export default play;
