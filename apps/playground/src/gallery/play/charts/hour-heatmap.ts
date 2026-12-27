import type { Script } from "../index";
import { sweep } from "../charts";

// Points at a few hours, so each shows its count.
const play: Script = (hand) => sweep(hand, { at: 0.5 });
export default play;
