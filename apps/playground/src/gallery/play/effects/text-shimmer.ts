import { text } from "../engine";
import type { Script } from "../index";

// The plan runs by itself as the demo mounts; once it is done, plan again so the shimmer is seen.
const play: Script = async (hand) => {
  const again = (await hand.find(text("Plan again"))) as HTMLButtonElement;
  if (again.disabled) return;
  await hand.press(again);
  await hand.leave();
  await hand.wait(3000);
};
export default play;
