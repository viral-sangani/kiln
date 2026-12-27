"use client";

import { Message, StreamingResponse } from "@kilnui/react/porcelain";
import { useState } from "react";

/* A research assistant answering a beekeeper: a question with a file, a reply with a table and its actions, and a
   reply that failed. Retry brings it back; Regenerate swaps in another wording. */
const QUESTION = "How long does a worker honey bee live? My hive log says the colony shrank fast in August.";

const ANSWERS = [
  "It depends on the season, because workers wear out from foraging rather than from age.\n\n| Workers born in | Typical life | Why |\n|:--|:-:|:--|\n| Spring and summer | 3 to 6 weeks | Heavy foraging |\n| Autumn | 4 to 6 months | They overwinter in the cluster |\n\nA fast drop in **August** is common: the queen lays less after midsummer while summer bees die off. Check for *Varroa* too, since a high mite load shortens lives further.",
  "Summer workers live about **3 to 6 weeks**; the \"winter bees\" raised in autumn live **4 to 6 months**. Your August drop fits the normal late-summer decline, but a mite count would rule out *Varroa*.",
];

const FOLLOW_UP = "Can you estimate my mite load from the log?";

const ESTIMATE = "From your sugar roll on 14 August: 9 mites in about 300 bees is **3 mites per 100 bees**.\n\nThat is at the usual treatment threshold for late summer, so treating now protects the winter bees being raised in September.";

export default function MessageDemo() {
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(true);
  const answer = ANSWERS[version % ANSWERS.length];
  return (
    <div className="flex w-full max-w-xl flex-col gap-6 rounded-panel bg-panel p-5 shadow-resting">
      <Message from="user" name="Mara" time="10:42 AM" attachments={[{ name: "hive-2-log-2026.csv", size: 48_200, type: "text/csv" }]} copyText={QUESTION} onEdit={() => {}}>
        {QUESTION}
      </Message>
      <Message from="assistant" name="Research assistant" time="10:42 AM" copyText={answer} onRegenerate={() => setVersion((v) => v + 1)} defaultFeedback="up" actionsVisibility="always">
        <StreamingResponse text={answer} />
      </Message>
      <Message from="user" name="Mara" time="10:44 AM" copyText={FOLLOW_UP}>
        {FOLLOW_UP}
      </Message>
      <Message
        from="assistant"
        name="Research assistant"
        time="10:44 AM"
        error={failed ? "The reply was cut off. Your question is saved." : undefined}
        onRetry={() => setFailed(false)}
        copyText={failed ? undefined : ESTIMATE}
        onFeedbackChange={() => {}}
      >
        {failed ? null : <StreamingResponse text={ESTIMATE} />}
      </Message>
    </div>
  );
}
