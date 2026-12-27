import type { Script } from "../index";
import { sweep } from "../charts";

// Points at a few days, so each shows this week against the last.
const play: Script = (hand) => sweep(hand, { marks: "[role='listitem']" });
export default play;
