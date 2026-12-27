import { ExpandableText } from "@kilnui/react/porcelain";

const tile = "w-full rounded-panel bg-panel p-5 shadow-resting";

// ─── Expandable text ────────────────────────────────────────────────────────────────────────────
export default function ExpandableTextDemo() {
  return (
    <div className={tile}>
      <h3 className="mb-2 text-body font-medium leading-5 text-ink">About this template</h3>
      <ExpandableText lines={3}>
        <p>
          A planning board for small product teams: a backlog that sorts itself by impact, a cycle view that shows what is due this week, and a release
          lane that turns finished cards into notes for customers.
        </p>
        <p>
          It comes with eight starter automations, such as moving a card to Review when its pull request opens, and posting to your team channel when a
          release ships. Every automation can be paused or edited from the board&apos;s settings.
        </p>
        <p>Works with the tools you already use, and imports from spreadsheets in one step.</p>
      </ExpandableText>
    </div>
  );
}
