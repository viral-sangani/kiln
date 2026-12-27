import type { Script } from "../index";
import { tap } from "../buttons";

// Upvotes the first two products.
const play: Script = (hand) => tap(hand, [0, 1]);
export default play;
