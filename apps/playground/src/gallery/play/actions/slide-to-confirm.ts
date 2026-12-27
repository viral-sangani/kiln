import type { Script } from "../index";

// Slides the handle to the end of its track, so the payment confirms.
const play: Script = async (hand) => {
  const handle = await hand.find("button");
  const track = handle.parentElement;
  if (!track) return;
  await hand.drag({ target: handle }, { target: () => track, x: 0.98 }, { duration: 1300 });
  await hand.wait(500);
  await hand.leave();
};
export default play;
