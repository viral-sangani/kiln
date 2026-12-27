"use client";

import { Button, CookieConsent, type CookieConsentValue } from "@kilnui/react/porcelain";
import { useState } from "react";

/* Cookie consent: a bar at the foot of a preview page; the choice shows above it. */
export default function CookieConsentDemo() {
  const [choice, setChoice] = useState<CookieConsentValue | null>(null);
  const [settings, setSettings] = useState(false);
  const allowed = choice ? Object.entries(choice).filter(([, on]) => on).map(([id]) => id) : [];
  return (
    <div className="grid w-full gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={() => setSettings(true)}>
          Cookie settings
        </Button>
        <Button size="sm" variant="ghost" disabled={!choice} onClick={() => setChoice(null)}>
          Ask again
        </Button>
        <span className="text-label text-ink-muted">{choice ? `Allowed: ${allowed.join(", ")}` : "No choice yet"}</span>
      </div>
      <div className="relative h-[34rem] w-full overflow-hidden rounded-panel bg-inset">
        <CookieConsent
          strategy="absolute"
          value={choice}
          onValueChange={(next) => setChoice(next)}
          preferencesOpen={settings}
          onPreferencesOpenChange={setSettings}
          policy={{ label: "Cookie policy", onClick: () => setSettings(true) }}
        />
      </div>
    </div>
  );
}
