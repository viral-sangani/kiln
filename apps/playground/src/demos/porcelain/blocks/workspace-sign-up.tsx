"use client";

import { WorkspaceSignUp, type WorkspaceSignUpPlan } from "@kilnui/react/porcelain/blocks";
import { Feather } from "lucide-react";

const authPause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function CartographBrand() {
  return (
    <>
      <span aria-hidden className="grid size-7 place-items-center rounded-chip bg-contrast text-on-contrast">
        <Feather size={15} strokeWidth={2} />
      </span>
      Cartograph
    </>
  );
}

const SIGN_UP_PLANS: WorkspaceSignUpPlan[] = [
  { value: "free", label: "Free", description: "Up to 3 projects and 5 members", price: "$0" },
  { value: "team", label: "Team", description: "Unlimited projects and shared views", price: "$12 / seat" },
  { value: "business", label: "Business", description: "SSO, audit log and priority support", price: "$24 / seat" },
];

export default function WorkspaceSignUpDemo() {
  return (
    <WorkspaceSignUp
      headingLevel={3}
      title="Create your Cartograph account"
      brand={<CartographBrand />}
      domain="cartograph.app"
      plans={SIGN_UP_PLANS}
      defaultValues={{ plan: "team" }}
      onStepSubmit={(step) => (step === "account" ? authPause(700) : undefined)}
      onComplete={() => authPause(900)}
      continueHref="#workspace"
    />
  );
}
