import type { Script } from "../index";
import { sweep } from "../charts";

// Points at a few slices, so each grows and shows its share.
const play: Script = (hand) => sweep(hand, { marks: "[data-active]" });
export default play;
