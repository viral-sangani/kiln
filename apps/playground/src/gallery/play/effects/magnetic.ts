import type { Script } from "../index";

// Circles near the button, which leans after the pointer, then rests on it.
const play: Script = async (hand) => {
  const button = await hand.find("button");
  await hand.move({ target: button, x: -0.15, y: 1.6 });
  await hand.move({ target: button, x: 0.1, y: 0.2 }, { duration: 500 });
  await hand.move({ target: button, x: 1.05, y: 0.1 }, { duration: 600 });
  await hand.move({ target: button, x: 0.85, y: 0.9 }, { duration: 500 });
  await hand.hover({ target: button, x: 0.5, y: 0.5 }, 500);
  await hand.leave();
};
export default play;
