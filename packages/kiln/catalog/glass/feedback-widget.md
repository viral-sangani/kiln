# Feedback widget

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

A corner button that grows into a short feedback form, shows sending on its button, and thanks the person with a burst before closing.

```tsx
import { FeedbackWidget } from "@kiln/ui/glass";
```

Search words: feedback form, send feedback, bug report, suggestion box, floating button, intercom, canny.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import { FeedbackWidget, Switch } from "@kiln/ui/glass";
import { useState } from "react";

/* Feedback widget: in the corner of a page, sending after a short wait (or failing, to show the error). */
export default function FeedbackWidgetDemo() {
  const [fail, setFail] = useState(false);
  const send = () => new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error("Offline")) : resolve()), 900));
  return (
    <div className="grid w-full gap-3">
      <Switch label="Fail the next send" checked={fail} onCheckedChange={setFail} />
      <div className="relative h-80 w-full overflow-hidden rounded-panel bg-inset">
        <div className="grid gap-2 p-5" aria-hidden>
          <div className="h-3 w-2/5 rounded-mini bg-rail-strong" />
          <div className="h-2.5 w-4/5 rounded-mini bg-rail" />
          <div className="h-2.5 w-3/5 rounded-mini bg-rail" />
        </div>
        <FeedbackWidget strategy="absolute" onSubmit={send} />
      </div>
    </div>
  );
}
```

## API

### FeedbackWidget

A feedback button that sits in a corner and grows into a short form: a message field, Cancel and Submit. Sending
shows on the button; a thank-you bursts in and closes itself, and an error keeps the message for another try.

`FeedbackWidget(props: FeedbackWidgetProps)`. Defaults: `position = "bottom-right"`, `strategy = "fixed"`, `title = "Help us improve"`, `placeholder = "Share an idea or report a bug"`, `defaultOpen = false`, `className = ""`.

```ts
export interface FeedbackWidgetProps extends Omit<ComponentProps<"div">, "children" | "title" | "onSubmit"> {
  /** Sends the message. May return a promise: the form shows a sending state until it settles, and an error if it rejects. */
  onSubmit?: (data: FeedbackWidgetData) => void | Promise<void>;
  /** The corner it sits in and grows from. */
  position?: "bottom-right" | "bottom-left";
  /** Fixed pins it to the viewport; Absolute sits in the nearest positioned ancestor, for previews. */
  strategy?: "fixed" | "absolute";
  /** The form's heading, which also names the field, e.g. "Help us improve". */
  title?: string;
  /** The field's placeholder, e.g. "Share an idea or report a bug". */
  placeholder?: string;
  /** The corner button's icon. Defaults to a speech bubble. */
  icon?: ReactNode;
  /** Whether the form is open (controlled). */
  open?: boolean;
  /** Open on first render (uncontrolled). */
  defaultOpen?: boolean;
  /** Called when the form opens or closes, including when the thank-you closes itself. */
  onOpenChange?: (open: boolean) => void;
  /** Replace any of the words, e.g. { submit: "Send" }. */
  labels?: Partial<FeedbackWidgetLabels>;
}
```

### Types

```ts
export interface FeedbackWidgetData {
  /** The message as typed. Never blank. */
  message: string;
}

export interface FeedbackWidgetLabels {
  /** The corner button's spoken name. */
  trigger: string;
  close: string;
  cancel: string;
  submit: string;
  sentTitle: string;
  sentDescription: string;
  errorTitle: string;
  errorDescription: string;
  retry: string;
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/feedback-widget.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/feedback/feedback-widget` in the playground.
