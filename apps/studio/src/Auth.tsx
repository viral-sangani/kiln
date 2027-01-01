import { useState } from "react";
import { Button, EmptyState, Input, IconButton } from "@kilnui/react/porcelain";
import { LogOut, Plug } from "lucide-react";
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
      {signup ? "Sign in" : "Create an account"}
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
            title="Create an account"
            updatesLabel={null}
            description={invited ? "Invitation codes work once." : "This server stores your account and boards."}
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
            title="Sign in"
            footer={footer}
            onSubmit={async (values) => {
              await api("login", values);
              await refresh();
            }}
          />
        )}
        <Button size="sm" variant="ghost" href={base === "/studio/" ? "/sdk" : "https://kiln.sidemaxx.ing/sdk"}>
          Kiln docs ↗
        </Button>
      </div>
    </main>
  );
}

export function Welcome({
  connect,
  logout,
  name,
  start,
}: {
  start: () => void;
  connect: () => void;
  logout: () => void;
  name: string;
}) {
  return (
    <main className="canvas flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line-soft bg-panel px-4 py-3">
        <KilnLogo className="size-7" />
        <h1 className="mr-auto text-body-lg font-semibold">Kiln Studio</h1>
        <Button variant="ghost" size="sm" leadingIcon={<Plug />} onClick={connect}>
          Connect agent
        </Button>
        <IconButton variant="ghost" size="sm" aria-label={"Sign out · " + name} title="Sign out" onClick={logout}>
          <LogOut />
        </IconButton>
      </header>
      <div className="grid flex-1 place-items-center p-6">
        <EmptyState
          title="Waiting for your first review"
          description="Ask your agent to show a design or explanation in Kiln, or start a board yourself."
        >
          <Button onClick={start}>Create an explanation</Button>
        </EmptyState>
      </div>
    </main>
  );
}
