"use client";

import { WaitlistForm } from "@kilnui/react/porcelain";

/** Stands in for your server: waits a moment, then says where the address landed. Nothing is sent anywhere. */
async function join(): Promise<{ position: number }> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return { position: 39 };
}

export default function WaitlistFormExample() {
  return (
    <WaitlistForm
      title="Sourdough class, Sunday mornings"
      description="Six places a month at the big table in the bakehouse. You go home with a starter and two loaves you shaped yourself."
      count={38}
      joinedNote="We write about two weeks before each class, and you have three days to take the place."
      onJoin={join}
    />
  );
}
