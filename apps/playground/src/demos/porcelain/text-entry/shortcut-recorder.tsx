"use client";

import { useState } from "react";
import { ShortcutRecorder, type ShortcutRecorderBinding } from "@kilnui/react/porcelain";

const APP_SHORTCUTS: ShortcutRecorderBinding[] = [
  { shortcut: "mod+f", label: "Search parts" },
  { shortcut: "mod+shift+n", label: "New repair ticket" },
];

export default function ShortcutRecorderDemo() {
  const [palette, setPalette] = useState<string | null>("mod+k");
  const [focusMode, setFocusMode] = useState<string | null>(null);
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <ShortcutRecorder label="Open command menu" value={palette} onValueChange={setPalette} resetValue="mod+k" bindings={APP_SHORTCUTS} />
      <ShortcutRecorder label="Mark repair ready" value={focusMode} onValueChange={setFocusMode} bindings={APP_SHORTCUTS} hint="Click, then press the keys. Esc cancels." />
    </div>
  );
}
