"use client";

import { TestimonialWall, type WallQuote } from "@kilnui/react/porcelain";

// What neighbours and regulars say about the village bakery, in their own words.
const QUOTES: WallQuote[] = [
  { quote: "The rye is the only bread my dad will eat now. I order two on Thursday and drop one round to him.", name: "Ruth A.", role: "Lives on Church Row" },
  { quote: "I used to queue at seven on Saturdays. Now I order on Friday night and the bag is waiting with my name on it.", name: "Owen", role: "Neighbour" },
  { quote: "They'd sold out of sourdough before I'd even asked, so they kept one back for me the next week.", name: "Priya S.", role: "Runs the flower stall" },
  { quote: "My kids call the cinnamon knots Saturday buns. I set them as a weekly order so I never forget.", name: "Joe M.", role: "Parent at the primary school" },
  { quote: "Our loaves arrive at half six. In three years they've been late once, and that was the snow.", name: "Hannah and Carl", role: "The Corner Café" },
  { quote: "I can't eat wheat, and the shop page says exactly what goes into everything. That's rarer than it should be.", name: "Miriam T.", role: "Neighbour" },
  { quote: "I ordered my mum's birthday cake from Leeds. She said it tasted like the ones from when she was little.", name: "Aisha K.", role: "Moved away, still orders" },
  { quote: "They know I like my loaf well done. There's a box for that on the order form now, too.", name: "Frank", role: "Neighbour since 1971" },
  { quote: "Mostly I just like walking past at five in the morning when the lights are on.", name: "Sam O.", role: "Postman" },
];

export default function TestimonialWallExample() {
  return <TestimonialWall quotes={QUOTES} height={380} labels={{ region: "What neighbours say" }} />;
}
