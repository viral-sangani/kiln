import { OnboardingChecklist, type OnboardingChecklistStep } from "@kiln/ui/porcelain";

/* Onboarding checklist: setting up a new workspace. One action fails once, to show the error. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let calendarTries = 0;

const SETUP_STEPS: OnboardingChecklistStep[] = [
  { id: "workspace", title: "Create your workspace" },
  {
    id: "invite",
    title: "Invite your team",
    description: "Teammates see the projects you share with them and can comment straight away.",
    actionLabel: "Send invites",
    onAction: () => wait(900),
  },
  {
    id: "calendar",
    title: "Connect a calendar",
    description: "Deadlines and reviews show up next to your meetings.",
    actionLabel: "Connect calendar",
    onAction: async () => {
      await wait(900);
      calendarTries += 1;
      if (calendarTries % 2 === 1) throw new Error("The calendar didn’t answer in time. Try again.");
    },
  },
  { id: "theme", title: "Pick a colour theme", description: "Light, dark or the system’s. Check it off when you’re happy." },
  {
    id: "publish",
    title: "Publish your first page",
    description: "A page goes live at your workspace address and can be unpublished any time.",
    actionLabel: "Publish page",
    onAction: () => wait(700),
  },
];

export default function OnboardingChecklistExample() {
  return <OnboardingChecklist title="Set up your workspace" steps={SETUP_STEPS} defaultCompleted={["workspace"]} />;
}
