import type { Script } from "../index";
import { sweep } from "../charts";

// Runs along the months, so each shows its shares.
const play: Script = (hand) => sweep(hand, { at: 0.5 });
export default play;
