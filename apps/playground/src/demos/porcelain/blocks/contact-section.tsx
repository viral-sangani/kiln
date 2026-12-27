"use client";

import { Button, CopyField, SegmentedControl } from "@kilnui/react/porcelain";
import {
  ContactSection,
  type ContactSectionChannel,
  type ContactSectionOffice,
} from "@kilnui/react/porcelain/blocks";
import { Clock, Mail, MessageCircle, Phone, Users } from "lucide-react";
import { useState } from "react";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Contact section ────────────────────────────────────────────────────────────────────────────
const CONTACT_VARIANTS = [
  { value: "form", label: "Form" },
  { value: "channels", label: "Channels" },
  { value: "offices", label: "Offices" },
];

const CONTACT_OFFICES: ContactSectionOffice[] = [
  { city: "Portland", timeZone: "America/Los_Angeles", address: ["410 Alder Street, Floor 3", "Portland, OR 97204"], email: "portland@fieldnote.example" },
  { city: "Toronto", timeZone: "America/Toronto", address: ["88 Queen Street East, Suite 9", "Toronto, ON M5C 1S6"], email: "toronto@fieldnote.example" },
  { city: "Porto", timeZone: "Europe/Lisbon", address: ["Rua das Flores 61, 2º", "4050-266 Porto, Portugal"], email: "porto@fieldnote.example" },
];

function ChatChannel() {
  const [started, setStarted] = useState(false);
  return (
    <>
      <h3>Chat with support</h3>
      <p>Two people from the support team are online now. Chat suits quick questions about setup, billing or a sync that stalls.</p>
      <Button onClick={() => setStarted(true)} disabled={started}>
        {started ? "Chat started" : "Start a chat"}
      </Button>
      <p aria-live="polite">{started ? "Ines joined the chat. Say hello." : ""}</p>
    </>
  );
}

const CONTACT_CHANNELS: ContactSectionChannel[] = [
  { value: "chat", label: "Chat with support", meta: "Replies in about 4 minutes", icon: <MessageCircle />, detail: <ChatChannel /> },
  {
    value: "email",
    label: "Email support",
    meta: "Replies within a business day",
    icon: <Mail />,
    detail: (
      <>
        <h3>Email support</h3>
        <p>Send screenshots, links or the steps that went wrong. A person answers every message within one business day.</p>
        <CopyField value="support@fieldnote.example" label="Copy support email" icon={<Mail />} className="w-full max-w-[360px]" />
      </>
    ),
  },
  {
    value: "sales",
    label: "Talk to sales",
    meta: "Weekdays, 9am to 6pm PT",
    icon: <Phone />,
    detail: (
      <>
        <h3>Talk to sales</h3>
        <p>Plans for a larger team, invoicing or a security review, on a 20 minute call.</p>
        <CopyField value="+1 (503) 555-0148" label="Copy sales phone number" icon={<Phone />} className="w-full max-w-[360px]" />
      </>
    ),
  },
  {
    value: "community",
    label: "Ask the community",
    meta: "3,800 members",
    icon: <Users />,
    detail: (
      <>
        <h3>Ask the community</h3>
        <p>Teams who plan with Fieldnote share templates and answer questions, usually within the hour.</p>
      </>
    ),
  },
];

export default function ContactSectionDemo() {
  const [variant, setVariant] = useState("form");
  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl className="self-start" aria-label="Contact layout" size="sm" options={CONTACT_VARIANTS} value={variant} onValueChange={setVariant} />
      <div className="overflow-hidden rounded-panel shadow-[inset_0_0_0_1px_var(--kiln-line)]">
        {variant === "form" ? (
          <ContactSection
            variant="form"
            title="Talk to our team"
            description="Questions about plans, a sync you can't pin down, or a feature you wish existed. A person reads every message."
            details={[
              { icon: <Clock />, label: "Replies within one business day" },
              { icon: <Mail />, label: "hello@fieldnote.example", copyValue: "hello@fieldnote.example", copyLabel: "Copy email address" },
            ]}
            topics={["Sales", "Support", "Partnerships", "Press"]}
            onSubmit={() => wait(1100)}
            note="We reply within one business day."
            successMessage={(message) => `Your message is with our ${message.topic.toLowerCase()} team. We'll reply to ${message.email} within one business day.`}
          />
        ) : variant === "channels" ? (
          <ContactSection variant="channels" title="Get help your way" description="Pick whatever suits the question. Every channel reaches the same small team." channels={CONTACT_CHANNELS} />
        ) : (
          <ContactSection variant="offices" title="Visit us" description="We work across three time zones, so someone is usually awake. Drop by, just let us know first." offices={CONTACT_OFFICES} />
        )}
      </div>
    </div>
  );
}
