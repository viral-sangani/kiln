import type { Script } from "../index";
import { sweep } from "../charts";

// Runs along one line, so its values show.
const play: Script = (hand) => sweep(hand, { at: 0.5, from: 0.75, to: 0.92 });
export default play;
