import type { Script } from "../index";
import { sweep } from "../charts";

// Runs along the weeks, so the tooltip and the guide follow.
const play: Script = (hand) => sweep(hand, { at: 0.6 });
export default play;
