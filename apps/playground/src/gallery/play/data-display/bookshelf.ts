import type { Script } from "../index";

// Points along the spines, so each book tips out, and pulls one.
const play: Script = async (hand) => {
  const books = hand.all("button");
  for (const book of books.slice(1, 4)) await hand.hover(book, 380);
  if (books[2]) await hand.press(books[2]);
  await hand.wait(600);
  await hand.leave();
};
export default play;
