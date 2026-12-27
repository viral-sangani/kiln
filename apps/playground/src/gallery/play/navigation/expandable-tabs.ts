import type { Script } from "../index";

// Picks two tabs in turn, so each opens out to show its name.
const play: Script = async (hand) => {
  const tabs = hand.all("[role='tab']");
  for (const tab of [tabs[1], tabs[2]]) if (tab) (await hand.press(tab), await hand.wait(700));
  await hand.leave();
};
export default play;
