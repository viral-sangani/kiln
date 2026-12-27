"use client";

import { Button } from "@kilnui/react/porcelain";
import { useState } from "react";
import { SignIn, type SignInProvider } from "@kilnui/react/porcelain/blocks";
import { Building2, Feather, Fingerprint } from "lucide-react";

const authPause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function MarlowBrand() {
  return (
    <>
      <span aria-hidden className="grid size-7 place-items-center rounded-chip bg-contrast text-on-contrast">
        <Feather size={15} strokeWidth={2} />
      </span>
      Marlow
    </>
  );
}

const SIGN_IN_PROVIDERS: SignInProvider[] = [
  { id: "sso", name: "SSO", icon: <Building2 size={16} strokeWidth={1.75} /> },
  { id: "passkey", name: "Passkey", icon: <Fingerprint size={16} strokeWidth={1.75} /> },
];

export default function SignInDemo() {
  const [user, setUser] = useState<string | null>(null);
  if (user) {
    return (
      <div className="grid min-h-[600px] place-items-center rounded-panel-lg bg-panel p-6 text-center shadow-resting">
        <div>
          <p className="text-body-lg font-semibold leading-6 text-ink">Signed in as {user}</p>
          <p className="mt-1 text-label leading-5 text-ink-muted">Any password of 8 or more characters works in this demo.</p>
          <Button className="mt-4" variant="secondary" size="sm" onClick={() => setUser(null)}>
            Sign out
          </Button>
        </div>
      </div>
    );
  }
  return (
    <SignIn
      layout="split"
      headingLevel={3}
      title="Sign in to Marlow"
      description="Welcome back. Enter your details to continue."
      brand={<MarlowBrand />}
      action={
        <a href="#sign-up" className="inline-flex min-h-6 items-center rounded-chip text-label font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal">
          Create account
        </a>
      }
      providers={SIGN_IN_PROVIDERS}
      forgotPasswordHref="#reset"
      artCaption={
        <>
          <p className="text-pretty">“Month-end used to take a whole weekend. Now the books close before Monday’s delivery comes in.”</p>
          <p className="mt-2 text-caption text-ink-muted">Jonah Weiss, owner of Tern Hardware</p>
        </>
      }
      onSubmit={async ({ email, password }) => {
        await authPause(900);
        if (password.length < 8) throw new Error("That email and password don't match. Try again or reset your password.");
        setUser(email);
      }}
    />
  );
}
