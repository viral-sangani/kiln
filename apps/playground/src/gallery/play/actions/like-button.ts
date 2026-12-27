import type { Script } from "../index";
import { tap } from "../buttons";

// Likes the post, then the comment.
const play: Script = (hand) => tap(hand, [0, 1]);
export default play;
