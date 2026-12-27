import { OnboardingChecklist, type OnboardingChecklistStep } from "@kilnui/react/porcelain";

/* Onboarding checklist: the bakery setting up its online shop. One step fails once, to show the error. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let payoutTries = 0;

const SETUP_STEPS: OnboardingChecklistStep[] = [
  { id: "shop", title: "Name your shop" },
  {
    id: "menu",
    title: "Add this week's bread",
    description: "Each loaf gets a price, a weight and what goes into it. You can copy last week's list.",
    actionLabel: "Import from last week",
    onAction: () => wait(900),
  },
  {
    id: "payouts",
    title: "Connect your bank",
    description: "Card payments arrive in your account two working days after collection.",
    actionLabel: "Connect bank",
    onAction: async () => {
      await wait(900);
      payoutTries += 1;
      if (payoutTries % 2 === 1) throw new Error("The bank didn’t answer in time. Try again.");
    },
  },
  { id: "hours", title: "Set collection hours", description: "Saturday from 8 to 11 is the usual. Check it off when it looks right." },
  {
    id: "open",
    title: "Open the shop",
    description: "Your shop goes live at its own address, and you can close it any week you're not baking.",
    actionLabel: "Open shop",
    onAction: () => wait(700),
  },
];

export default function OnboardingChecklistExample() {
  return <OnboardingChecklist title="Set up your online shop" doneTitle="Your shop is open" steps={SETUP_STEPS} defaultCompleted={["shop"]} />;
}
