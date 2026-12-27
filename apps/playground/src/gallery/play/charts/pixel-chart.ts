import type { Script } from "../index";
import { sweep } from "../charts";

// Runs along the days, so each column shows its orders.
const play: Script = (hand) => sweep(hand, { at: 0.72 });
export default play;
