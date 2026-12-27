import { openList } from "../layers";
import type { Script } from "../index";

// Opens the account menu and runs down it.
const play: Script = (hand) => openList(hand);
export default play;
