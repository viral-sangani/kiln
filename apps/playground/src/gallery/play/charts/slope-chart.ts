import type { Script } from "../index";
import { sweep } from "../charts";

// Runs across the lines, so each channel shows its change.
const play: Script = (hand) => sweep(hand, { at: 0.5, from: 0.4, to: 0.7 });
export default play;
