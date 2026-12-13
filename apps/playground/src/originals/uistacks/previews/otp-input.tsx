/* The same scene as Kiln's otp-input demo, built from the UI Stacks original. */
import { OtpInput } from "../components/text-entry/otp-input";
import { useState } from "react";

const DEMO_CODE = "428193";

export default function OtpInputDemo() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<"pending" | "wrong" | "verified">("pending");
  return (
    <div className="flex flex-col items-center gap-3">
      <OtpInput
        label="Verification code"
        split
        value={code}
        onValueChange={(v) => {
          setCode(v);
          setResult("pending");
        }}
        onComplete={(c) => setResult(c === DEMO_CODE ? "verified" : "wrong")}
        error={result === "wrong" ? "That code didn’t match. Try again." : undefined}
        hint="Sent by text to the number ending 0132."
      />
      <p role="status" className={`text-[13px] ${result === "verified" ? "text-success-text" : "text-fg-muted"}`}>
        {result === "verified" ? "Verified. Signing you in…" : `Demo code: ${DEMO_CODE}`}
      </p>
    </div>
  );
}
