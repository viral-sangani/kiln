"use client";

import { PasswordlessSignIn, type PasswordlessSignInDetail, type PasswordlessSignInProvider } from "@kilnui/react/porcelain/blocks";
import { Anchor, Building2 } from "lucide-react";

// Stands in for a network call in these examples. A signal lets a cancelled passkey prompt stop waiting.
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new Error("Cancelled"));
      },
      { once: true },
    );
  });

const DEMO_CODE = "123456";

function HarborBrand() {
  return (
    <>
      <span aria-hidden className="grid size-7 place-items-center rounded-chip bg-contrast text-on-contrast">
        <Anchor size={15} strokeWidth={2} />
      </span>
      Harbor
    </>
  );
}

const SSO_PROVIDER = { id: "sso", name: "SSO", icon: <Building2 size={16} strokeWidth={1.75} /> };

// ─── Passwordless sign in ──────────────────────────────────────────────────────────────────────────────
const SIGN_IN_PROVIDERS: PasswordlessSignInProvider[] = [SSO_PROVIDER];

const SIGN_IN_DETAILS: PasswordlessSignInDetail[] = [
  { label: "Workspace", value: "Harbor Studio" },
  { label: "Role", value: "Editor" },
];

export default function PasswordlessSignInDemo() {
  return (
    <div className="grid w-full place-items-center">
      <PasswordlessSignIn
        brand={<HarborBrand />}
        title="Sign in to Harbor"
        description="Enter your work email and we'll send you a code."
        providers={SIGN_IN_PROVIDERS}
        details={SIGN_IN_DETAILS}
        codeHint={`For this demo, the code is ${DEMO_CODE}.`}
        continueLabel="Open Harbor"
        continueHref="#workspace"
        // The block goes back to its first step; an app would end the session here too.
        onSignOut={() => {}}
        onEmailSubmit={() => wait(700)}
        onCodeSubmit={async (code, email) => {
          await wait(700);
          if (code !== DEMO_CODE) throw new Error("That code isn't right. Check the email and try again.");
          return { email };
        }}
        onResend={() => wait(500)}
        onPasskey={async () => {
          await wait(900);
          return { email: "dana.whitfield@harbor.dev", name: "Dana Whitfield" };
        }}
        onProviderSelect={async () => {
          await wait(900);
          return { email: "dana.whitfield@harbor.dev", name: "Dana Whitfield" };
        }}
      />
    </div>
  );
}
