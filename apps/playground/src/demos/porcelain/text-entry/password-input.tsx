"use client";

import {
  Button,
  PasswordInput,
  DEFAULT_PASSWORD_RULES,
  type PasswordRule,
  type PasswordStrength,
} from "@kilnui/react/porcelain";
import { useState } from "react";

/* The default rules, with a count of the characters still missing beside the length rule. */
const SIGN_UP_RULES: PasswordRule[] = [
  { label: "At least 12 characters", test: (v) => v.length >= 12, remaining: (v) => Math.max(0, 12 - v.length) },
  ...DEFAULT_PASSWORD_RULES.slice(1),
];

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
        eye="lids"
        rules={SIGN_UP_RULES}
        onStrengthChange={(s) => {
          setStrength(s);
          setCreated(false);
        }}
      />
      <Button type="submit" disabled={!ready}>
        Create account
      </Button>
      <p role="status" className="text-label text-positive-ink">
        {created ? "Account created. You can now track your repairs online." : ""}
      </p>
    </form>
  );
}
