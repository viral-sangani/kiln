import type { Script } from "../index";
import { tap } from "../buttons";

// Unlocks the budget and locks it again, then locks the aspect ratio.
const play: Script = (hand) => tap(hand, [0, 0, 1], 450);
export default play;
