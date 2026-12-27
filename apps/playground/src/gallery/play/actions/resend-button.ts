import type { Script } from "../index";
import { tap } from "../buttons";

// Resends the code, so the button counts down.
const play: Script = (hand) => tap(hand, [0], 1200);
export default play;
