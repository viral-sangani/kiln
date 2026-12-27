import type { Script } from "../index";
import { tap } from "../buttons";

// Claps a few times, so the count climbs.
const play: Script = (hand) => tap(hand, [0, 0, 0], 320);
export default play;
