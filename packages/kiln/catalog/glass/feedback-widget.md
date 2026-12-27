# Feedback widget

Liquid Glass theme · Feedback · component · ported from beUI (MIT)

A corner button that grows into a short feedback form that posts like a real form, shows the server's error, and thanks the person before closing.

```tsx
import { FeedbackWidget } from "@kilnui/react/glass";
```

Search words: feedback form, send feedback, bug report, suggestion box, floating button, intercom, canny.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { FeedbackWidget, Switch } from "@kilnui/react/glass";
import { useState } from "react";

/* Feedback widget: in the corner of the shop page. It sends after a short wait, or fails, to show the error. */
export default function FeedbackWidgetDemo() {
  const [fail, setFail] = useState(false);
  // Stands in for your server. With a server action, pass it as `action` instead and the message posts as a form.
  const send = () => new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error("We couldn't send that. Check your connection and try again.")) : resolve()), 900));
  return (
    <div className="grid w-full gap-3">
      <Switch label="Fail the next send" checked={fail} onCheckedChange={setFail} />
      <div className="relative h-80 w-full overflow-hidden rounded-panel bg-inset">
        <div className="grid gap-2 p-5">
          <p className="text-body font-medium leading-5 text-ink">This week's bread</p>
          <p className="max-w-[28rem] text-label leading-5 text-ink-muted">White sourdough, dark rye, spelt and seeds. Orders close on Friday at 6 pm.</p>
        </div>
        <FeedbackWidget strategy="absolute" title="How was ordering?" placeholder="Tell us what was hard, or what you'd like us to bake" onSubmit={send} />
      </div>
    </div>
  );
}
```

## API

### FeedbackWidget

A feedback button that sits in a corner and grows into a short form: a message field, Cancel and Submit. Sending
shows on the button; a thank-you bursts in and closes itself, and an error keeps the message for another try.

`FeedbackWidget(props: FeedbackWidgetProps)`. Defaults: `method = "post"`, `name = "message"`, `position = "bottom-right"`, `strategy = "fixed"`, `title = "Help us improve"`, `placeholder = "Share an idea or report a bug"`, `defaultOpen = false`, `className = ""`.

```ts
export interface FeedbackWidgetProps extends Omit<ComponentProps<"div">, "children" | "title" | "onSubmit"> {
  /** Sends the message on the client. May return a promise: the form shows a sending state until it settles, and an error if it rejects. */
  onSubmit?: (data: FeedbackWidgetData) => void | Promise<void>;
  /** Where the form posts without `onSubmit`: a URL the browser posts to, or a React form action that gets the FormData.
   *  A thrown error shows the error state. */
  action?: SignupAction;
  /** How a URL `action` is sent (default "post"). */
  method?: "post" | "get";
  /** The field's name in the posted form (default "message"). */
  name?: string;
  /** A message from the server, e.g. from your action's state: the error state shows it. */
  error?: ReactNode;
  /** Idle (the form), sending or done (the thank-you), when you track it yourself. */
  status?: SignupStatus;
  /** Called when the status changes. */
  onStatusChange?: (status: SignupStatus) => void;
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

Live demo: https://kiln.sidemaxx.ing/glass/feedback/feedback-widget. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/feedback/feedback-widget.tsx`.
