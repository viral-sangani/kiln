import type { Script } from "../index";
import { tap } from "../buttons";

// Presses once, so the button asks for a second press.
const play: Script = (hand) => tap(hand, [0], 900);
export default play;
