import type { Script } from "../index";

// Holds the publish button down until it fills and fires.
const play: Script = async (hand) => {
  const button = hand.all("button")[1] ?? (await hand.find("button"));
  await hand.drag({ target: button, x: 0.4 }, { target: button, x: 0.42 }, { duration: 2100 });
  await hand.wait(500);
  await hand.leave();
};
export default play;
