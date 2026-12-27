import type { Script } from "../index";

// Ticks off two objects, one after the other.
const play: Script = async (hand) => {
  const boxes = hand.all("input[type='checkbox']:not(:checked)");
  for (const box of boxes.slice(0, 2)) {
    await hand.press(box.closest("label") ?? box);
    await hand.wait(600);
  }
};
export default play;
