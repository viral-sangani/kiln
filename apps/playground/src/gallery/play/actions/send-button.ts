import type { Script } from "../index";
import { tap } from "../buttons";

// Sends, so the label swaps.
const play: Script = (hand) => tap(hand, [0], 1200);
export default play;
