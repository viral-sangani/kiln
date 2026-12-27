import type { Script } from "../index";

// Picks two tabs in turn, so the panel morphs between them.
const play: Script = async (hand) => {
  const tabs = hand.all("[role='tab']");
  for (const tab of [tabs[2], tabs[1]]) if (tab) (await hand.press(tab), await hand.wait(700));
  await hand.leave();
};
export default play;
