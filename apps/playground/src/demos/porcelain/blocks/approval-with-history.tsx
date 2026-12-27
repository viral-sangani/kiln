import { ApprovalWithHistory } from "@kilnui/react/porcelain/blocks";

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
