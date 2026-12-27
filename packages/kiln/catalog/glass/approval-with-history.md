# Approval with run history

Liquid Glass theme · Blocks · block · original Kiln work

An agent's request for permission next to the steps its run took. The decision is written into the history.

```tsx
import { ApprovalWithHistory } from "@kilnui/react/glass/blocks";
```

Search words: agent run, approval, run log, timeline, audit trail, human in the loop, steps.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { ApprovalWithHistory } from "@kilnui/react/glass/blocks";

export default function ApprovalDemo() {
  return (
    <ApprovalWithHistory
      headingLevel={3}
      runLabel="Run #4182"
      runDetail="Started 10:41 AM by the billing agent"
      visibleSteps={3}
      steps={[
        { id: "s1", title: "Read support ticket 8841", detail: "Customer reports two charges for one order", time: "10:41 AM" },
        { id: "s2", title: "Looked up order #10482", detail: "payments.lookup returned two settled charges", time: "10:42 AM" },
        { id: "s3", title: "Tried to void the second charge", detail: "It had already settled, so it can't be voided", time: "10:42 AM", status: "failed" },
        { id: "s4", title: "Checked the refund policy", detail: "Duplicate charges are refunded in full", time: "10:43 AM" },
        { id: "s5", title: "Notify the account manager", detail: "Not needed for refunds under $5,000", time: "10:43 AM", status: "skipped" },
      ]}
      request={{
        overline: "Billing agent · Ledger",
        title: "Refund $1,240.00 to Bramble Bakery",
        description: "Order #10482 was charged twice on Dec 8. The agent wants to refund the second charge.",
        risk: "high",
        warning: "Refunds can't be reversed once sent.",
        expiry: "Expires in 9 min",
        details: [
          { label: "Tool", value: "payments.refund", mono: true },
          { label: "Amount", value: "$1,240.00" },
          { label: "Charge", value: "ch_3PqL…9xT", mono: true },
        ],
        allowAlways: true,
      }}
    />
  );
}
```

## API

### ApprovalWithHistory

`ApprovalWithHistory(props: ApprovalWithHistoryProps)`. Defaults: `runLabel = "Run history"`, `visibleSteps = 4`, `defaultStatus = "pending"`, `locale = "en-US"`, `headingLevel = 2`, `className = ""`.

```ts
export interface ApprovalWithHistoryProps extends Omit<ComponentProps<"div">, "children"> {
  /** What the agent asks for. The block owns the decision, so status and its callbacks are left out: use `onDecision`. */
  request: Omit<ApprovalRequestProps, "status" | "defaultStatus" | "onApprove" | "onDeny" | "className">;
  /** The run so far, oldest first. It is shown newest first, under the waiting step. */
  steps: RunStep[];
  /** The history's heading, e.g. "Run #4182". */
  runLabel?: string;
  /** Muted line under it, e.g. "Started 10:42 AM by the billing agent". */
  runDetail?: ReactNode;
  /** Steps shown before the "Show N more" fold (default 4). */
  visibleSteps?: number;
  /** The decision, when you control it. */
  status?: ApprovalStatus;
  defaultStatus?: ApprovalStatus;
  /** Called once, when the person decides. */
  onDecision?: (decision: ApprovalDecision) => void;
  /** Stamps the decision step when the person decides. Defaults to the time of the click, written in `locale`. */
  now?: () => { time: string; dateTime: string };
  /** The language the default decision time is written in (default "en-US"). */
  locale?: string;
  /** Words the block writes itself; English by default. */
  labels?: Partial<ApprovalWithHistoryLabels>;
  /** The heading level of the history (default 2). */
  headingLevel?: HeadingLevel;
}
```

### Types

```ts
export type RunStepStatus = "done" | "failed" | "skipped";

export interface RunStep {
  id: string;
  title: ReactNode;
  /** A line under the title, e.g. the tool it called or what came back. */
  detail?: ReactNode;
  /** Shown on the right, e.g. "10:42 AM". */
  time?: string;
  /** Machine-readable time for the <time> element. */
  dateTime?: string;
  /** Done is neutral; Failed is red; Skipped is faint. Default "done". */
  status?: RunStepStatus;
}

export type ApprovalDecision = Exclude<ApprovalStatus, "pending">;

/** Words the block writes itself. */
export interface ApprovalWithHistoryLabels {
  /** The newest step while the request waits. */
  waiting: string;
  /** The newest step after "Approve once". */
  approved: string;
  /** The newest step after "Always allow". */
  always: string;
  /** The newest step after "Deny". */
  denied: string;
  /** The history's accessible name, from its heading. */
  history: (runLabel: string) => string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/approval-with-history. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/approval-with-history.tsx`.
