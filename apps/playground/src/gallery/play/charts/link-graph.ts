import type { Script } from "../index";
import { sweep } from "../charts";

// Points at a few pages, so their links light up.
const play: Script = (hand) => sweep(hand, { marks: "[data-node]" });
export default play;
