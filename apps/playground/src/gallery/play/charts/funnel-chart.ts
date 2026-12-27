import type { Script } from "../index";
import { sweep } from "../charts";

// Runs down the steps, so each shows how many went on.
const play: Script = (hand) => sweep(hand, { axis: "y", at: 0.5, from: 0.3, to: 0.6 });
export default play;
