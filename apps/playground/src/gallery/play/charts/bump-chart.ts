import type { Script } from "../index";
import { sweep } from "../charts";

// Runs along the months, so the ranks show.
const play: Script = (hand) => sweep(hand, { at: 0.4 });
export default play;
