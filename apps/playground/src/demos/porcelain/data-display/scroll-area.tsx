import { ScrollArea } from "@kilnui/react/porcelain";

/* Scroll area: a long activity feed in a short box, with soft edges and a thin overlay scrollbar. */
const ACTIVITY = [
  "Priya merged “Faster image uploads”",
  "Deploy 482 went out to production",
  "Leo commented on “Onboarding checklist”",
  "Nightly backup finished in 4 min",
  "Ana invited two people to Design",
  "Release notes for 3.8 were published",
  "Sam closed 6 stale issues",
  "Billing switched to the new ledger",
  "Deploy 481 was rolled back",
  "Marta renamed the “Growth” project",
];

export default function ScrollAreaDemo() {
  return (
    <div className="w-full max-w-sm rounded-panel bg-panel py-2 shadow-resting">
      <ScrollArea label="Recent activity" maxHeight={220}>
        <ol className="flex flex-col px-4">
          {ACTIVITY.map((line) => (
            <li key={line} className="border-b border-line-soft py-2.5 text-body leading-5 text-ink last:border-0">
              {line}
            </li>
          ))}
        </ol>
      </ScrollArea>
    </div>
  );
}
