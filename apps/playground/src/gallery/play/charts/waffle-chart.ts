import type { Script } from "../index";
import { sweep } from "../charts";

// Points at a few squares, so each source shows its share.
const play: Script = (hand) => sweep(hand, { at: 0.35, from: 0.1, to: 0.3 });
export default play;
