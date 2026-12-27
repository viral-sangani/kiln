import type { Script } from "../index";
import { tap } from "../buttons";

// Follows, then sends the report.
const play: Script = (hand) => tap(hand, [0, 1]);
export default play;
