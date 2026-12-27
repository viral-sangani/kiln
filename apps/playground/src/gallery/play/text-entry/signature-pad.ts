import type { Script } from "../index";

// Signs in three strokes.
const STROKES = [
  [0.18, 0.62, 0.32, 0.38],
  [0.32, 0.38, 0.46, 0.66],
  [0.5, 0.58, 0.82, 0.5],
] as const;

const play: Script = async (hand) => {
  const pad = await hand.find("[role='img']");
  for (const [x1, y1, x2, y2] of STROKES) await hand.drag({ target: pad, x: x1, y: y1 }, { target: pad, x: x2, y: y2 }, { duration: 420 });
  await hand.wait(400);
  await hand.leave();
};
export default play;
