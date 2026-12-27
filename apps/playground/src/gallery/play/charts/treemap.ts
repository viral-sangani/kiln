import type { Script } from "../index";
import { sweep } from "../charts";

// Points at a few regions, so each shows its revenue.
const play: Script = (hand) => sweep(hand, { at: 0.5, from: 0.2, to: 0.8 });
export default play;
