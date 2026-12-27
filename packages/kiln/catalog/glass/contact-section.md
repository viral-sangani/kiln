# Contact section

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A contact form that turns into a confirmation, ways to reach support, or office cards with live local time.

```tsx
import { ContactSection } from "@kilnui/react/glass/blocks";
```

Search words: contact form, contact us, support channels, get in touch, office locations, help center, sales enquiry.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { Button, CopyField, SegmentedControl } from "@kilnui/react/glass";
import {
  ContactSection,
  type ContactSectionChannel,
  type ContactSectionOffice,
} from "@kilnui/react/glass/blocks";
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
```

## API

### ContactSection

A contact section in three layouts: a validated form whose card springs into a confirmation, ways to reach you
whose detail panel morphs to each one, and office cards with the live local time and whether they are open.

`ContactSection(props: ContactSectionProps)`. Defaults: `variant = "form"`, `channels = []`, `channelsLabel = "Ways to reach us"`, `offices = []`, `locale = "en-US"`, `headingLevel = 2`, `className = ""`.

```ts
export interface ContactSectionProps extends Omit<ComponentProps<"section">, "title" | "children" | "onSubmit"> {
  /** "form": a validated form that turns into a confirmation. "channels": ways to reach you with a detail panel. "offices": cards with live local time. */
  variant?: ContactSectionVariant;
  /** e.g. "Talk to our team". */
  title: ReactNode;
  /** One or two sentences under the title. */
  description?: ReactNode;
  /** Facts under the description, e.g. an email to copy and a reply time. */
  details?: ContactSectionDetail[];
  /** Topics offered in the form, e.g. ["Sales", "Support", "Press"]. Leave out to hide the picker. */
  topics?: string[];
  /** The topic chosen at first (default the first). */
  defaultTopic?: string;
  /** Called with a valid message. Reject to keep the form and show an error; resolve to show the confirmation. */
  onSubmit?: (message: ContactSectionMessage) => void | Promise<void>;
  /** Fine print beside the send button, e.g. "We reply within one business day.". */
  note?: ReactNode;
  /** The confirmation's line under "Thanks, {first name}". Defaults to where the reply will go. */
  successMessage?: (message: ContactSectionMessage) => ReactNode;
  /** The channels variant's list. */
  channels?: ContactSectionChannel[];
  /** The selected channel (controlled), e.g. "email". */
  channel?: string;
  /** The first selected channel when uncontrolled (default the first). */
  defaultChannel?: string;
  /** Called with the channel's value when another is chosen. */
  onChannelChange?: (value: string) => void;
  /** Names the channel list (default "Ways to reach us"). */
  channelsLabel?: string;
  /** The offices variant's cards. */
  offices?: ContactSectionOffice[];
  /** Pins the offices' clock (tests, screenshots). Without it the time ticks every 15 seconds. */
  now?: Date;
  /** BCP 47 locale for the offices' times (default "en-US"). */
  locale?: string;
  /** Level of the title (default 2). Office names and the confirmation are one level below. */
  headingLevel?: 2 | 3;
  /** The words it writes itself, e.g. `{ send: "Nachricht senden", closedNow: "Jetzt geschlossen" }`. See `ContactSectionLabels`. */
  labels?: Partial<ContactSectionLabels>;
}
```

### Types

```ts
export type ContactSectionVariant = "form" | "channels" | "offices";

export interface ContactSectionMessage {
  /** e.g. "Maya Ortiz". */
  name: string;
  /** e.g. "maya@northwind.example". */
  email: string;
  /** The chosen topic, e.g. "Support". Empty when there are no topics. */
  topic: string;
  /** What they wrote, at least 20 characters. */
  message: string;
}

export interface ContactSectionDetail {
  /** A 16 px glyph, e.g. `<Mail />`. */
  icon?: ReactNode;
  /** e.g. "hello@fieldnote.so" or "Replies within one business day". */
  label: string;
  /** Adds a copy button for this value, e.g. "hello@fieldnote.so". */
  copyValue?: string;
  /** Names the copy button, e.g. "Copy email address" (default "Copy" and the label). */
  copyLabel?: string;
}

export interface ContactSectionChannel {
  /** Stable id, also what `channel` matches, e.g. "chat". */
  value: string;
  /** e.g. "Chat with support". */
  label: string;
  /** One line under the label, e.g. "Replies in about 4 minutes". Hidden when narrow. */
  meta?: string;
  /** An 18 px glyph, e.g. `<MessageCircle />`. */
  icon?: ReactNode;
  /** What the panel shows for this channel: a heading, a few lines, a button or a copy row. */
  detail: ReactNode;
}

export interface ContactSectionOffice {
  /** e.g. "Lisbon". */
  city: string;
  /** IANA time zone for the live local time and open status, e.g. "Europe/Lisbon". */
  timeZone: string;
  /** Address lines, e.g. ["Rua das Flores 12", "1200-195 Lisboa"]. */
  address: string[];
  /** e.g. "lisbon@fieldnote.so". */
  email?: string;
  /** Opening hours in local 24 h time (default [9, 18]). Open Monday to Friday. */
  hours?: [number, number];
}

/** Every word Contact section writes itself, for translation. */
export interface ContactSectionLabels {
  // Form
  /** Names the form: "Contact form". */
  form: string;
  /** "Name". */
  name: string;
  /** "Email". */
  email: string;
  /** The topic picker's label: "Topic". */
  topic: string;
  /** "Message". */
  message: string;
  /** "Send message". */
  send: string;
  /** "Enter your name". */
  nameRequired: string;
  /** "Enter your email address". */
  emailRequired: string;
  /** "Enter an email like name@example.com". */
  emailInvalid: string;
  /** The message field is empty: "Tell us how we can help". */
  messageRequired: string;
  /** The message is short: "Add a little more detail, at least {count} characters". */
  messageTooShort: string;
  /** When `onSubmit` rejects: "We couldn't send your message. Check your connection and try again.". */
  sendFailed: string;
  // Confirmation
  /** Its heading, with the first name: "Thanks, {name}". */
  thanks: string;
  /** Its line when `successMessage` is not set; `{email}` is the address: "Your message is on its way. We’ll reply to {email}.". */
  onItsWay: string;
  /** "Send another message". */
  sendAnother: string;
  // Details and offices
  /** A detail's copy button name without `copyLabel`: "Copy {label}". */
  copyDetail: string;
  /** Read after an office's time: "local time". */
  localTime: string;
  /** Before the time is known: "Checking hours". */
  checkingHours: string;
  /** An open office; `time` is the closing hour in `locale` ("18 Uhr"), `hour` the 24 h number. English writes "Open until 6pm". */
  openUntil: (time: string, hour: number) => string;
  /** "Closed now". */
  closedNow: string;
  /** An office's copy button: "Copy address". */
  copyAddress: string;
  /** Its name: "Copy the {city} address". */
  copyOfficeAddress: string;
  /** The copy buttons' own words, such as "Press ⌘C" when the clipboard refuses. */
  copyButton: CopyButtonLabels;
  /** The message field's own words: "characters used". */
  textarea: Partial<TextareaLabels>;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/contact-section. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/contact-section.tsx`.
