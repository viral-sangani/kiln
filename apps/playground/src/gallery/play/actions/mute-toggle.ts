import type { Script } from "../index";
import { tap } from "../buttons";

// Mutes the preview.
const play: Script = (hand) => tap(hand, [0], 900);
export default play;
