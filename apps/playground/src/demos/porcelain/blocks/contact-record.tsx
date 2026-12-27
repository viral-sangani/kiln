"use client";

import { Badge } from "@kilnui/react/porcelain";
import {
  ContactRecord,
  type ContactRecordActivity,
  type ContactRecordCall,
  type ContactRecordCompany,
  type ContactRecordContact,
  type ContactRecordDeal,
  type ContactRecordEmail,
  type ContactRecordFact,
  type ContactRecordLayout,
  type ContactRecordTask,
} from "@kilnui/react/porcelain/blocks";
import { Users } from "lucide-react";
import { useRef, useState } from "react";

const INES: ContactRecordContact = {
  name: "Inés Moreau",
  role: "Head of finance",
  company: "Halden Freight",
  city: "Lyon",
  email: "ines@halden.example",
  phones: [
    { number: "+33 4 65 71 18 40", label: "Work" },
    { number: "+33 6 39 98 47 91", label: "Mobile" },
  ],
  address: "14 Quai Perrache, 69002 Lyon",
  timeZone: "Europe/Paris",
  bio: "Inés runs finance at Halden Freight and owns the budget for the carrier portal. She came over from operations, so she reads every line of a quote and expects it to match the contract. She signs off anything over €50K and wants a phased rollout with a fixed integration quote before the Q1 board meeting.",
  href: "#contacts/ines-moreau",
};

const HALDEN: ContactRecordCompany = {
  name: "Halden Freight",
  tagline: "Freight booking for mid-size shippers",
  about: "Halden Freight runs a booking and tracking platform for mid-size shippers across France and Benelux. Founded in Lyon in 2016, it moves about 9,000 loads a month for 1,400 shippers and is rolling out a carrier portal next year.",
  href: "#companies/halden-freight",
  facts: [
    { label: "Founded", value: "2016" },
    { label: "Employees", value: "320" },
    { label: "Headquarters", value: "Lyon, France" },
  ],
  industries: ["Logistics", "Freight", "Software"],
  keywords: ["Freight booking", "Tracking", "Carriers", "Invoicing", "Customs", "Pallets", "Cross-dock", "APIs", "Benelux", "Road freight"],
  links: [
    { label: "Website", href: "#halden/website", kind: "website" },
    { label: "LinkedIn", href: "#halden/linkedin" },
  ],
};

const INES_ABOUT: ContactRecordFact[] = [
  { label: "Lifecycle stage", value: "Customer" },
  {
    label: "Status",
    value: (
      <Badge tone="success" size="md" dot>
        Active
      </Badge>
    ),
  },
  { label: "Preferred contact", value: "Email" },
  { label: "Languages", value: "French, English" },
];

const INES_ACTIVITY: ContactRecordActivity[] = [
  { id: "a1", kind: "call", when: "Dec 11, 2026 at 14:00", dateTime: "2026-12-11T14:00", text: "Went through pricing and the timeline for the carrier portal integration." },
  { id: "a2", kind: "meeting", when: "Dec 8, 2026 at 10:30", dateTime: "2026-12-08T10:30", text: "Renewal review with Inés and her controller. Happy to renew if invoicing moves to monthly." },
  { id: "a3", kind: "note", when: "Nov 27, 2026 at 16:10", dateTime: "2026-11-27T16:10", text: "The board meets on Jan 21. Anything over €50K needs a fixed quote by then." },
  { id: "a4", kind: "follow-up", when: "Nov 20, 2026 at 09:15", dateTime: "2026-11-20T09:15", text: "Sent the phased rollout plan and the security questionnaire." },
];

const INES_TASKS: ContactRecordTask[] = [
  {
    id: "t1",
    kind: "follow-up",
    title: "Send the fixed integration quote",
    when: "Due Dec 16, 2026",
    dateTime: "2026-12-16T12:00",
    text: "Two phases, portal first. She wants it before her controller’s review.",
    status: "in-progress",
    priority: "high",
  },
  { id: "t2", kind: "note", title: "Prepare the SOC 2 report", when: "Due Dec 18, 2026", dateTime: "2026-12-18T12:00", text: "Her IT lead asked for the latest Type II report.", status: "todo", priority: "medium" },
  { id: "t3", kind: "meeting", title: "Book the Q1 business review", when: "Due Jan 8, 2027", dateTime: "2027-01-08T09:00", status: "todo", priority: "low" },
  { id: "t4", kind: "call", title: "Confirm monthly invoicing", when: "Done Dec 9, 2026", dateTime: "2026-12-09T15:00", status: "done", priority: "medium" },
];

const INES_CALLS: ContactRecordCall[] = [
  { id: "c1", direction: "outgoing", when: "Dec 11, 2026 at 14:00", dateTime: "2026-12-11T14:00", minutes: 26, text: "Pricing and timeline. Wants a fixed quote by Wednesday." },
  { id: "c2", direction: "incoming", when: "Dec 2, 2026 at 11:20", dateTime: "2026-12-02T11:20", minutes: 9, text: "Asked whether the portal can launch before the API work." },
  { id: "c3", direction: "missed", when: "Nov 30, 2026 at 17:45", dateTime: "2026-11-30T17:45", minutes: 0, text: "No voicemail. Called back the next morning." },
];

const INES_DEALS: ContactRecordDeal[] = [
  { id: "d1", name: "Carrier portal integration", value: 96000, stage: "Proposal", closes: "Jan 30, 2027", owner: "Sam Okafor", href: "#deals/carrier-portal" },
  { id: "d2", name: "Platform renewal", value: 42000, stage: "Negotiation", closes: "Dec 31, 2026", owner: "You", href: "#deals/renewal" },
];

const INES_EMAILS: ContactRecordEmail[] = [
  { id: "m1", subject: "Re: Integration quote", snippet: "Two phases works for us. Could the portal go live before the API work?", when: "Dec 12, 2026", dateTime: "2026-12-12", from: "them", unread: true, href: "#mail/m1" },
  { id: "m2", subject: "Phased rollout plan", snippet: "Attached is the plan with the portal first and a fixed quote for the integration.", when: "Dec 9, 2026", dateTime: "2026-12-09", from: "you", href: "#mail/m2" },
  { id: "m3", subject: "SOC 2 report", snippet: "Our IT lead would like the latest Type II report before the review.", when: "Dec 3, 2026", dateTime: "2026-12-03", from: "them", href: "#mail/m3" },
];

const CONTACT_LISTS = ["Renewals in Q1", "Finance leads", "Event invites", "Champions"];

/** "Dec 13, 2026 at 15:00", the format the logged rows use. */
const stamp = (d: Date) => `${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} at ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

export default function ContactRecordDemo() {
  const [contact, setContact] = useState(INES);
  const [activity, setActivity] = useState(INES_ACTIVITY);
  const [tasks, setTasks] = useState(INES_TASKS);
  const [layout, setLayout] = useState<ContactRecordLayout>({ start: ["contact", "about"], end: ["company"] });
  const seq = useRef(0);
  const nextId = (prefix: string) => `${prefix}-new-${++seq.current}`;
  return (
    <ContactRecord
      headingLevel={3}
      contact={contact}
      company={HALDEN}
      about={INES_ABOUT}
      activity={activity}
      tasks={tasks}
      calls={INES_CALLS}
      deals={INES_DEALS}
      emails={INES_EMAILS}
      currency="EUR"
      breadcrumbs={[{ label: "Contacts", href: "#contacts", icon: <Users aria-hidden /> }]}
      availableLists={CONTACT_LISTS}
      defaultLists={["Finance leads"]}
      layout={layout}
      onLayoutChange={setLayout}
      onTaskCreate={(draft) =>
        setTasks((list) => [
          { id: nextId("t"), kind: draft.kind, title: draft.title, text: draft.text, priority: draft.priority, status: "todo", when: `Due ${stamp(draft.due)}`, dateTime: draft.due.toISOString() },
          ...list,
        ])
      }
      onActivityLog={(draft) => setActivity((list) => [{ id: nextId("a"), kind: draft.kind, text: draft.text, when: stamp(draft.at), dateTime: draft.at.toISOString() }, ...list])}
      onTaskStatusChange={(id, status) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, status } : t)))}
      onContactSave={(edit) => setContact((c) => ({ ...c, ...edit }))}
    />
  );
}
