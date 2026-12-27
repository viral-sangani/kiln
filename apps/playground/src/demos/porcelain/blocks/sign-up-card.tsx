"use client";

import { SignUpCard, type SignUpCardProvider } from "@kiln/ui/porcelain/blocks";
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

const linkClass =
  "rounded-chip font-medium text-ink underline underline-offset-4 decoration-rail-strong hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal";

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

// ─── Sign up card ───────────────────────────────────────────────────────────────────────────────
const SIGN_UP_PROVIDERS: SignUpCardProvider[] = [SSO_PROVIDER];

export default function SignUpCardDemo() {
  return (
    <div className="grid w-full place-items-center">
      <SignUpCard
        brand={<HarborBrand />}
        description="Free for teams of up to five. No card needed."
        providers={SIGN_UP_PROVIDERS}
        termsLabel="I agree to the Terms of Service and Privacy Policy"
        continueHref="#workspace"
        onProviderSelect={async () => {
          await wait(900);
          return { name: "Mira Chen", email: "mira.chen@harbor.dev" };
        }}
        onSubmit={async (values) => {
          await wait(900);
          if (values.email.toLowerCase() === "taken@harbor.dev") throw new Error("An account with that email already exists. Sign in instead.");
        }}
        footer={
          <>
            Already have an account?{" "}
            <a href="#sign-in" className={linkClass}>
              Sign in
            </a>
          </>
        }
      />
    </div>
  );
}
