/* The same scene as Kiln's password-input demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: the count of missing characters and the eyelid reveal. */
import { Button } from "../components/actions/button";
import { PasswordInput, type PasswordStrength } from "../components/text-entry/password-input";
import { useState } from "react";

export default function PasswordInputDemo() {
  const [strength, setStrength] = useState<PasswordStrength>("empty");
  const [created, setCreated] = useState(false);
  const ready = strength === "good" || strength === "strong";
  return (
    <form
      className="flex w-full max-w-[320px] flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) setCreated(true);
      }}
    >
      <PasswordInput
        label="Create a password"
        name="new-password"
        onStrengthChange={(s) => {
          setStrength(s);
          setCreated(false);
        }}
      />
      <Button type="submit" disabled={!ready}>
        Create account
      </Button>
      <p role="status" className="text-[13px] text-success-text">
        {created ? "Account created. Check your inbox to confirm your email." : ""}
      </p>
    </form>
  );
}
