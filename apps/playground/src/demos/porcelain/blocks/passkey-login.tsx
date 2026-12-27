"use client";

import { PasskeyLogin, type PasskeyLoginLink, type PasskeyLoginProvider } from "@kiln/ui/porcelain/blocks";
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

// ─── Passkey login ──────────────────────────────────────────────────────────────────────────────
const PASSKEY_PROVIDERS: PasskeyLoginProvider[] = [SSO_PROVIDER];

const PASSKEY_LEGAL: PasskeyLoginLink[] = [
  { label: "Terms", href: "#terms" },
  { label: "Privacy", href: "#privacy" },
];

export default function PasskeyLoginDemo() {
  return (
    <PasskeyLogin
      brand={<HarborBrand />}
      providers={PASSKEY_PROVIDERS}
      legalLinks={PASSKEY_LEGAL}
      codeHint={`For this demo, the code is ${DEMO_CODE}.`}
      continueLabel="Open Harbor"
      continueHref="#workspace"
      onSignOut={() => {}}
      onPasskey={async (signal) => {
        await wait(1400, signal);
        return { email: "mira.chen@harbor.dev", name: "Mira Chen" };
      }}
      onEmailSubmit={() => wait(700)}
      onCodeSubmit={async (code) => {
        await wait(700);
        if (code !== DEMO_CODE) throw new Error("That code isn't right. Check the email and try again.");
      }}
      onResend={() => wait(500)}
      onProviderSelect={async () => {
        await wait(900);
        return { email: "mira.chen@harbor.dev", name: "Mira Chen" };
      }}
    />
  );
}
