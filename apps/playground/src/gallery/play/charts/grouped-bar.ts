import type { Script } from "../index";
import { sweep } from "../charts";

// Points at a few months' bars, so each shows its figures.
const play: Script = (hand) => sweep(hand, { marks: "[role='listitem']" });
export default play;
