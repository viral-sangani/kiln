import type { Script } from "../index";
import { sweep } from "../charts";

// Runs across the flows, so each shows how many took it.
const play: Script = (hand) => sweep(hand, { at: 0.45, from: 0.2, to: 0.8 });
export default play;
