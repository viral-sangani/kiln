import type { Script } from "../index";
import { tap } from "../buttons";

// Pins the note and one from the list.
const play: Script = (hand) => tap(hand, [0, 1]);
export default play;
