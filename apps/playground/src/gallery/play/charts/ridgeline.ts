import type { Script } from "../index";
import { sweep } from "../charts";

// Runs across the months, so each shows its reading.
const play: Script = (hand) => sweep(hand, { at: 0.5 });
export default play;
