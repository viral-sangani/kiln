import type { Script } from "../index";

// Swipes the first message to the start, so its actions show from behind it.
const play: Script = async (hand) => {
  const more = await hand.find("[aria-label^='More actions']");
  const row = more.closest("li") ?? more.parentElement;
  if (!row) return;
  await hand.drag({ target: row, x: 0.75, y: 0.5 }, { target: row, x: 0.35, y: 0.5 }, { duration: 800 });
  await hand.wait(400);
  await hand.leave();
};
export default play;
