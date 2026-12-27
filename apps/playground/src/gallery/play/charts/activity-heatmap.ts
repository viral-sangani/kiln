import type { Script } from "../index";
import { sweep } from "../charts";

// Points at a few days, so each shows its count.
const play: Script = (hand) => sweep(hand, { at: 0.55 });
export default play;
