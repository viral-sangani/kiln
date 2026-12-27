import type { Script } from "../index";
import { tap } from "../buttons";

// Saves the article and one from the list.
const play: Script = (hand) => tap(hand, [0, 1]);
export default play;
