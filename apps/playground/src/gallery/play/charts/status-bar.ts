import type { Script } from "../index";
import { sweep } from "../charts";

// Runs along the days, so each shows its status.
const play: Script = (hand) => sweep(hand, { at: 0.42, from: 0.2, to: 0.8 });
export default play;
