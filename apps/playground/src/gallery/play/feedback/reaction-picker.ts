import type { Script } from "../index";
import { browse, open } from "../layers";

// Opens the picker and runs along the reactions.
const play: Script = async (hand) => {
  await open(hand);
  const choices = hand.all("[role='menuitem'], [role='option'], [role='radio'], [role='menu'] button, [role='listbox'] button");
  if (choices.length) for (const choice of choices.slice(0, 4)) await hand.hover(choice, 260);
  else await browse(hand);
  hand.stay();
};
export default play;
