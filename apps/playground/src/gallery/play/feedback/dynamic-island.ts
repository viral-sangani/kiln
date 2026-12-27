import type { Script } from "../index";
import { tap } from "../buttons";

// Switches the island to a call, then to an upload, so it morphs between them.
const play: Script = (hand) => tap(hand, [1, 3], 1100);
export default play;
