import type { Script } from "../index";

// Opens the second photo.
const play: Script = async (hand) => {
  const photos = hand.all("button");
  const photo = photos[1] ?? photos[0];
  if (!photo) return;
  await hand.press(photo);
  await hand.leave();
  await hand.wait(800);
};
export default play;
