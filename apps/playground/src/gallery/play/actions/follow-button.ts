import type { Script } from "../index";
import { tap } from "../buttons";

// Follows the first person.
const play: Script = (hand) => tap(hand, [0], 900);
export default play;
