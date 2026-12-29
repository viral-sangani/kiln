import { useState } from "react";
import { Button, EmptyState, Input } from "@kilnui/react/porcelain";
import { SignIn, SignUp } from "@kilnui/react/porcelain/blocks";
import { KilnLogo } from "../../playground/src/gallery/KilnLogo";
import { api, base } from "./client";

export function Auth({
  registration,
  invited,
  refresh,
}: {
  registration: boolean;
  invited?: boolean;
  refresh: () => Promise<void>;
}) {
  const [invite, setInvite] = useState("");
  const [signup, change] = useState(false);
  const brand = (
    <>
      <KilnLogo className="size-6" />
      Kiln Studio
    </>
  );
  const signupBrand = invited ? (
    <div data-invitation="" className="grid w-full min-w-0 gap-5">
      <div className="flex items-center gap-2">{brand}</div>
      <Input
        name="invite"
        label="Invitation code"
        type="text"
        autoComplete="off"
        spellCheck={false}
        required
        value={invite}
        onValueChange={setInvite}
      />
    </div>
  ) : (
    brand
  );
  const footer = registration ? (
    <Button type="button" size="sm" variant="ghost" onClick={() => change(!signup)}>
      {signup ? "Sign in instead" : "Create an account"}
    </Button>
  ) : undefined;
  return (
    <main className="canvas scroll grid h-full place-items-center overflow-auto p-4">
      <h1 className="sr-only">Kiln Studio</h1>
      <div className="flex w-full max-w-md flex-col items-center gap-5">
        {signup ? (
          <SignUp
            className="[&_div:has(>_[data-invitation])]:w-full"
            brand={signupBrand}
            title="Create your workspace"
            updatesLabel={null}
            description={
              invited
                ? "Use your one-time invitation to join Kiln Studio."
                : "Your account and boards stay on this Studio server."
            }
            confirmPassword
            footer={footer}
            passwordRules={[{ label: "At least 12 characters", test: (v) => v.length >= 12 }]}
            onSubmit={async ({ name, email, password }) => {
              if (invited && !invite.trim()) throw Error("Enter your invitation code.");
              await api("register", { name, email, password, ...(invited ? { invite } : {}) });
              await refresh();
            }}
          />
        ) : (
          <SignIn
            brand={brand}
            title="Sign in to Studio"
            description="Open your projects, review designs and pick up where you left off."
            footer={footer}
            onSubmit={async (values) => {
              await api("login", values);
              await refresh();
            }}
          />
        )}
        <Button size="sm" variant="ghost" href={base === "/studio/" ? "/sdk" : "https://kiln.sidemaxx.ing/sdk"}>
          Kiln UI documentation ↗
        </Button>
      </div>
    </main>
  );
}

export function Welcome({ create, logout, name }: { create: () => void; logout: () => void; name: string }) {
  return (
    <main className="canvas scroll grid h-full place-items-center overflow-auto p-5">
      <div className="flex w-full max-w-lg flex-col items-center gap-5">
        <div className="flex items-center gap-2 text-title font-semibold">
          <KilnLogo className="size-7" /> Kiln Studio
        </div>
        <div className="rounded-panel bg-panel p-7 shadow-resting">
          <EmptyState
            title="Start your first project"
            description="Connect your coding agent to a blank board, or explore eight directions with a ready-made Kiln example."
          >
            <Button onClick={create}>New project</Button>
          </EmptyState>
        </div>
        <Button variant="ghost" size="sm" onClick={logout}>
          Sign out · {name}
        </Button>
      </div>
    </main>
  );
}
