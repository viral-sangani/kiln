import type { Script } from "../index";
import { tap } from "../buttons";

// Moves down the list, so the highlight bounces to each pick.
const play: Script = (hand) => tap(hand, [2, 4], 650);
export default play;
