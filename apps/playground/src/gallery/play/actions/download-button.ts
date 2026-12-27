import type { Script } from "../index";
import { tap } from "../buttons";

// Starts the download, so the button shows its progress.
const play: Script = (hand) => tap(hand, [0], 1800);
export default play;
