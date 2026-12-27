import { openModal } from "../layers";
import type { Script } from "../index";

// Opens it, and leaves it open.
const play: Script = (hand) => openModal(hand);
export default play;
