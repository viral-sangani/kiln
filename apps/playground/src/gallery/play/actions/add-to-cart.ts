import type { Script } from "../index";
import { tap } from "../buttons";

// Adds the item to the cart.
const play: Script = (hand) => tap(hand, [0], 1400);
export default play;
