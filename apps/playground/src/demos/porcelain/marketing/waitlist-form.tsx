"use client";

import { WaitlistForm } from "@kiln/ui/porcelain";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function WaitlistFormExample() {
  return (
    <WaitlistForm
      title="Get early access to Kiln Studio"
      description="We open the visual token editor to small groups each week. Leave your email and we'll write when your turn comes."
      count={2417}
      people={["Odile Brandt", "Kenji Varga", "Sela Moreau"]}
      shareUrl="https://kiln.example/studio"
      joinedNote="Every friend who joins with your link moves you up five places."
      onJoin={() => wait(900)}
    />
  );
}
