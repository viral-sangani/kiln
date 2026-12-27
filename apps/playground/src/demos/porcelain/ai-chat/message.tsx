"use client";

import { useState } from "react";
import { Message } from "@kiln/ui/porcelain";
import { StreamingResponse } from "@kiln/ui/porcelain";

/* Message: a short exchange with a teammate's file, a reply with its actions, and a reply that failed. Retry brings it
   back; Regenerate swaps in another wording. */
const QUESTION = "Which plans had the most cancellations last quarter?";

const ANSWERS = [
  "**Starter** had the most: 41 of the 63 cancellations, mostly in the first month.\n\n- Team: 17\n- Business: 5\n\nMost Starter cancellations name *price* as the reason.",
  "Starter leads with **41** cancellations (65%). Team follows with 17 and Business with 5. Two thirds of the Starter ones came in the first 30 days.",
];

const FOLLOW_UP = "Can you split Starter by signup month?";

const SPLIT = "Sure. Starter cancellations by signup month:\n\n1. July: 9\n2. August: 14\n3. September: 18\n\nSeptember's spike lines up with the trial change on `2026-09-02`.";

export default function MessageDemo() {
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(true);
  const answer = ANSWERS[version % ANSWERS.length];
  return (
    <div className="flex w-full max-w-xl flex-col gap-6 rounded-panel bg-panel p-5 shadow-resting">
      <Message
        from="user"
        name="Ada"
        time="10:42 AM"
        attachments={[{ name: "q3-cancellations.csv", size: 184_000, type: "text/csv" }]}
        copyText={QUESTION}
        onEdit={() => {
          /* Put the text back in your prompt input. */
        }}
      >
        {QUESTION}
      </Message>
      <Message
        from="assistant"
        name="Kiln assistant"
        time="10:42 AM"
        copyText={answer}
        onRegenerate={() => setVersion((v) => v + 1)}
        defaultFeedback="up"
        actionsVisibility="always"
      >
        <StreamingResponse text={answer} />
      </Message>
      <Message from="user" name="Ada" time="10:44 AM" copyText={FOLLOW_UP}>
        {FOLLOW_UP}
      </Message>
      <Message
        from="assistant"
        name="Kiln assistant"
        time="10:44 AM"
        error={failed ? "The reply was cut off. Your question is saved." : undefined}
        onRetry={() => setFailed(false)}
        copyText={failed ? undefined : SPLIT}
        onFeedbackChange={() => {}}
      >
        {failed ? null : <StreamingResponse text={SPLIT} />}
      </Message>
    </div>
  );
}
