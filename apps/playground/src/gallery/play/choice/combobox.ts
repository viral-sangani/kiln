import { openList } from "../layers";
import type { Script } from "../index";

// Opens the list and runs down its options.
const play: Script = (hand) => openList(hand);
export default play;
