import type { Script } from "../index";

// Scrolls the page down, so the sky, the dome and the hills part. With reduced motion nothing drifts, so the header
// stays as it is.
const play: Script = async (hand) => {
  if (hand.instant) return;
  const box = await hand.find("[role='region']");
  await hand.hover({ target: box, x: 0.5, y: 0.6 }, 200);
  await hand.scroll(box, 180, { duration: 2200 });
  await hand.wait(300);
  await hand.leave();
};
export default play;
