import type { Script } from "../index";
import { tap } from "../buttons";

// Saves the tart, then mutes the timer's alarm.
const play: Script = (hand) => tap(hand, [0, 1], 700);
export default play;
