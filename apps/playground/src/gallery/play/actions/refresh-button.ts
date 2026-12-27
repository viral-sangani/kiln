import type { Script } from "../index";
import { tap } from "../buttons";

// Refreshes, so the icon spins and the label swaps.
const play: Script = (hand) => tap(hand, [0], 1200);
export default play;
