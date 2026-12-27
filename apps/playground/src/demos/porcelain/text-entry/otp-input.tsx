"use client";

import { OtpInput } from "@kilnui/react/porcelain";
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
        hint="We texted it to the number ending 4567, to confirm the pickup."
      />
      <p role="status" className={`text-label ${result === "verified" ? "text-positive-ink" : "text-ink-muted"}`}>
        {result === "verified" ? "Verified. Your bike is at the counter." : `Demo code: ${DEMO_CODE}`}
      </p>
    </div>
  );
}
