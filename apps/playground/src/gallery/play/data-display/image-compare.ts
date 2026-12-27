import type { Script } from "../index";

// Drags the divider back and forth, so both sides of the comparison show.
const play: Script = async (hand) => {
  const handle = await hand.find("[role='slider']");
  const frame = hand.root.firstElementChild;
  if (!frame) return;
  await hand.drag({ target: handle }, { target: () => frame, x: 0.22, y: 0.5 }, { duration: 1000 });
  await hand.drag({ target: handle }, { target: () => frame, x: 0.7, y: 0.5 }, { duration: 1100 });
  await hand.leave();
};
export default play;
