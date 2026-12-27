import type { Script } from "../index";
import { tap } from "../buttons";

// Brings in a new notification, so the bell rings.
const play: Script = (hand) => tap(hand, [1], 900);
export default play;
