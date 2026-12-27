import { openList } from "../layers";
import type { Script } from "../index";

// Opens the list from its arrow, so it never presses a chip's remove button, and runs down its options.
const play: Script = (hand) => openList(hand, "press", 0.94);
export default play;
