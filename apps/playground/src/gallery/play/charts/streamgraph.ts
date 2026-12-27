import type { Script } from "../index";
import { sweep } from "../charts";

// Runs along the weeks, so each topic shows its count.
const play: Script = (hand) => sweep(hand, { at: 0.6 });
export default play;
