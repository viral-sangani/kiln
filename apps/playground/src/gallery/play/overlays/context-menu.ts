import { openList } from "../layers";
import type { Script } from "../index";

// Right-clicks the area, then runs down the menu.
const play: Script = async (hand) => {
  const area = hand.all("[data-context-menu-trigger], [aria-haspopup='menu']")[0];
  if (area) {
    await hand.context({ target: area, x: 0.4, y: 0.4 });
    await hand.wait(350);
    const items = hand.all("[role='menuitem']");
    for (const item of items.slice(0, 3)) await hand.hover({ target: item, x: 0.35 }, 260);
    return;
  }
  await openList(hand, "context");
};
export default play;
