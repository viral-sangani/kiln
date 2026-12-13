import { Badge, DropdownMenu, IconButton } from "@kiln/ui/porcelain";
import {
  CompanyRecord,
  ContactRecord,
  DesignerProfile,
  type CompanyRecordFact,
  type CompanyRecordGroup,
  type CompanyRecordTeamMember,
  type ContactRecordActivity,
  type ContactRecordCall,
  type ContactRecordCompany,
  type ContactRecordContact,
  type ContactRecordDeal,
  type ContactRecordEmail,
  type ContactRecordFact,
  type ContactRecordLayout,
  type ContactRecordTask,
  type DesignerProfileCaseStudy,
  type DesignerProfileMessage,
  type DesignerProfilePerson,
} from "@kiln/ui/porcelain/blocks";
import { Building2, CalendarDays, CircleDollarSign, Ellipsis, Globe, MapPin, Tag, User, Users } from "lucide-react";
import { useRef, useState } from "react";
import type { Demo } from "../types";

// Sample data is invented for the playground. Blocks take everything through props.

/* Company record ------------------------------------------------------------------------------------ */

const LENA = { name: "Lena Park", role: "Account executive", email: "lena@fieldwork.example" };
const OMAR = { name: "Omar Haddad", role: "Solutions engineer", email: "omar@fieldwork.example" };
const RUTH = { name: "Ruth Achebe", role: "Customer success", email: "ruth@fieldwork.example" };
const MAYA = { name: "Maya Ortiz", role: "Co-founder and CEO", email: "maya@northwind.example" };
const JONAS = { name: "Jonas Weber", role: "Head of design systems", email: "jonas@northwind.example" };
const PRIYA = { name: "Priya Nair", role: "Head of IT", email: "priya@northwind.example" };
const TOMAS = { name: "Tomás Silva", role: "VP finance", email: "tomas@northwind.example" };

const NORTHWIND_ACTIVITY: CompanyRecordGroup[] = [
  {
    id: "upcoming",
    label: "Upcoming",
    upcoming: true,
    items: [
      {
        id: "e1",
        kind: "meeting",
        dateTime: "2026-12-14T15:00",
        when: "Tomorrow",
        title: "Rollout planning",
        time: "3:00 PM – 3:45 PM",
        status: "scheduled",
        guests: [
          { person: MAYA, rsvp: "yes" },
          { person: JONAS, rsvp: "yes" },
          { person: LENA, rsvp: "yes" },
          { person: RUTH, rsvp: "yes" },
          { person: OMAR, rsvp: "maybe" },
          { person: PRIYA, rsvp: "pending" },
        ],
      },
      { id: "t1", kind: "task", dateTime: "2026-12-16T12:00", when: "Due Wed", actor: OMAR, title: "Send the SSO setup guide to Priya", done: false },
      { id: "t2", kind: "task", dateTime: "2027-01-12T12:00", when: "Due Jan 12", actor: RUTH, title: "Run the 30-day health check", done: false },
    ],
  },
  {
    id: "this-week",
    label: "This week",
    year: 2026,
    items: [
      { id: "f1", kind: "file", dateTime: "2026-12-12T12:04", when: "2 hours ago", actor: RUTH, name: "northwind-msa-signed.pdf", href: "#files/msa" },
      { id: "c1", kind: "comment", dateTime: "2026-12-11T17:20", when: "1 day ago", actor: OMAR, text: "Contract is signed. Ruth owns onboarding from here: SSO goes live first, then the design team joins in week two." },
      { id: "s1", kind: "stage", dateTime: "2026-12-11T16:55", when: "1 day ago", actor: LENA, deal: "Team plan", from: "Negotiation", to: "Won" },
      {
        id: "m1",
        kind: "email",
        dateTime: "2026-12-10T09:12",
        when: "3 days ago",
        actor: MAYA,
        subject: "Re: Signed agreement",
        snippet: "Signed copy attached. The team is keen to start. Could admin training land before our holiday freeze on the 19th?",
        messages: 4,
      },
    ],
  },
  {
    id: "last-week",
    label: "Last week",
    year: 2026,
    items: [
      { id: "n1", kind: "note", dateTime: "2026-12-04T11:05", when: "Dec 4", actor: OMAR, title: "Security review", text: "Priya needs SAML SSO and audit-log export on day one. SCIM can follow in Q1." },
      { id: "l1", kind: "list", dateTime: "2026-12-03T09:30", when: "Dec 3", actor: LENA, list: "Enterprise customers", href: "#lists/enterprise" },
    ],
  },
  {
    id: "dec-2025",
    label: "December",
    year: 2025,
    items: [{ id: "m2", kind: "email", dateTime: "2025-12-09T08:45", when: "Dec 9, 2025", actor: MAYA, subject: "Intro: who owns the rollout", snippet: "Looping in Tomás for budget and Priya for IT." }],
  },
];

const NORTHWIND_TEAM: CompanyRecordTeamMember[] = [
  { ...MAYA, strength: "very-strong" },
  { ...JONAS, strength: "strong" },
  { ...PRIYA, strength: "strong" },
  { ...TOMAS, strength: "good" },
];

const NORTHWIND_FACTS: CompanyRecordFact[] = [
  {
    label: "Domain",
    icon: <Globe />,
    value: (
      <a href="#northwind" className="rounded-mini text-ink underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal">
        northwind.example
      </a>
    ),
  },
  {
    label: "Categories",
    icon: <Tag />,
    value: ["Developer tools", "B2B"].map((c) => (
      <Badge key={c} size="lg">
        {c}
      </Badge>
    )),
  },
  { label: "Location", icon: <MapPin />, value: "Lisbon, Portugal" },
  { label: "Employees", icon: <Users />, value: <span className="tabular-nums">201–500</span> },
  { label: "Est. ARR", icon: <CircleDollarSign />, value: <span className="tabular-nums">$10M–$50M</span> },
  { label: "Founded", icon: <CalendarDays />, value: <span className="tabular-nums">2019</span> },
  { label: "Owner", icon: <User />, value: LENA.name },
];

function CompanyRecordDemo() {
  const [starred, setStarred] = useState(false);
  return (
    <CompanyRecord
      headingLevel={3}
      company={{
        name: "Northwind",
        subtitle: "Developer tools · Lisbon, Portugal",
        about: "Northwind makes design-to-code tooling for product teams. On the Team plan since December.",
        href: "#companies/northwind",
      }}
      breadcrumbs={[
        { label: "Companies", href: "#companies", icon: <Building2 aria-hidden /> },
        { label: "Customers", href: "#companies/customers" },
      ]}
      activity={NORTHWIND_ACTIVITY}
      team={NORTHWIND_TEAM}
      facts={NORTHWIND_FACTS}
      connection={{ strength: "very-strong", with: LENA.name, basis: "52 emails and 7 meetings in 90 days" }}
      lastEmail={{ from: MAYA.name, when: "3 days ago" }}
      deal={{ name: "Team plan", value: "$86,000", detail: "120 seats", stage: "Won", note: "Closed Dec 11", href: "#deals/team-plan" }}
      lists={[
        { name: "Onboarding", status: "Kickoff", href: "#lists/onboarding" },
        { name: "Enterprise customers", status: "Active", href: "#lists/enterprise" },
      ]}
      stageTones={{ Negotiation: "warning", Won: "success" }}
      starred={starred}
      onStarredChange={setStarred}
      action={
        <DropdownMenu
          align="end"
          items={[
            { id: "edit", label: "Edit record" },
            { id: "merge", label: "Merge with…" },
            { type: "separator" },
            { id: "archive", label: "Archive", tone: "danger" },
          ]}
          trigger={
            <IconButton aria-label="More actions" variant="ghost" shape="square" size="sm">
              <Ellipsis strokeWidth={1.75} />
            </IconButton>
          }
        />
      }
    />
  );
}

/* Contact record ------------------------------------------------------------------------------------ */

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
  bio: "Inés runs finance at Halden Freight and owns the budget for the carrier portal. She came over from operations, so she reads every invoice line and expects it to match the contract. She signs off anything over €50K and wants a phased rollout with a fixed integration quote before the Q1 board meeting.",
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

function ContactRecordDemo() {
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

/* Designer profile ---------------------------------------------------------------------------------- */

const ROSA: DesignerProfilePerson = {
  name: "Rosa Vidal",
  tagline: "Product designer in Porto",
  verified: true,
  online: true,
  replies: "Usually replies within a few hours",
  location: "Porto, Portugal",
  website: "https://rosavidal.example",
  email: "hello@rosavidal.example",
  href: "#people/rosa-vidal",
};

const ROSA_ABOUT = [
  "I design calm, useful software for teams that move a lot of information around: logistics, health and money.",
  "Most projects start with a week of interviews and a messy wall of screenshots, and end with a design system the team can keep building on without me.",
];

const ROSA_MORE = [
  "Before going independent I spent six years on in-house teams, first on a grocery delivery app and then on a bank’s small-business tools.",
  "I take on two clients at a time so each gets real attention. Workshops and design reviews can run in English, Portuguese or Spanish.",
];

const ROSA_FEATURED = [
  { label: "Interface Almanac", href: "https://almanac.example/rosa-vidal" },
  { label: "The Grid Review", href: "https://gridreview.example/issues/48" },
  { label: "Product Notes", href: "https://productnotes.example/calm-software" },
];

const ROSA_SKILLS = ["Product design", "Design systems", "UX research", "Prototyping", "Webflow"];

const ROSA_WORK: DesignerProfileCaseStudy[] = [
  {
    id: "larkspur",
    client: "Larkspur Health",
    title: "Booking a clinic visit in three taps",
    summary: "A new booking flow and the design system behind it, for a network of forty clinics. No-shows fell by a fifth in the first quarter.",
    role: "Lead designer",
    year: 2026,
    skills: ["Product design", "Design systems", "UX research"],
    href: "https://larkspur.example",
  },
  {
    id: "orbit",
    client: "Orbit Freight",
    title: "A dispatcher’s board that fits on one screen",
    summary: "Interviews with twelve dispatchers shaped a board that shows every truck, its load and its delays without switching tabs.",
    role: "Product designer",
    year: 2025,
    skills: ["Product design", "UX research", "Prototyping"],
    href: "https://orbitfreight.example",
  },
  {
    id: "mesa",
    client: "Mesa Grocers",
    title: "A marketing site the team can edit",
    summary: "A Webflow site with a small component library, so the marketing team ships seasonal pages without a developer.",
    role: "Designer and builder",
    year: 2025,
    skills: ["Webflow", "Design systems"],
    href: "https://mesagrocers.example",
  },
  {
    id: "quillon",
    client: "Quillon",
    title: "Invoices freelancers actually finish",
    summary: "A prototype-led redesign of invoicing for a bookkeeping app, tested every week with its own customers.",
    role: "Product designer",
    year: 2024,
    skills: ["Prototyping", "Product design"],
  },
];

const ROSA_THREAD: DesignerProfileMessage[] = [
  { id: "m1", text: "Hi Rosa, loved the Orbit case study. Are you taking on new work in January?", at: "Dec 11, 9:12 AM" },
  { id: "m2", text: "Thanks! I have one slot opening mid-January. Happy to hear what you’re working on.", at: "Dec 11, 11:40 AM", from: "them" },
];

const PROFILE_LISTS = ["Shortlist", "Brand designers", "Q1 hiring"];

function DesignerProfileDemo() {
  const [skill, setSkill] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [lists, setLists] = useState<string[]>([]);
  const [messages, setMessages] = useState(ROSA_THREAD);
  const seq = useRef(0);
  return (
    <DesignerProfile
      headingLevel={3}
      person={ROSA}
      experience="Eight years designing products for logistics, health and fintech teams, from first sketches to shipped design systems."
      about={ROSA_ABOUT}
      more={ROSA_MORE}
      featured={ROSA_FEATURED}
      skills={ROSA_SKILLS}
      caseStudies={ROSA_WORK}
      skill={skill}
      onSkillChange={setSkill}
      following={following}
      onFollowingChange={setFollowing}
      availableLists={PROFILE_LISTS}
      lists={lists}
      onListsChange={setLists}
      onHireRequest={() => new Promise<void>((done) => setTimeout(done, 900))}
      messages={messages}
      onMessageSend={(text) =>
        setMessages((list) => [...list, { id: `m-new-${++seq.current}`, text, at: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) }])
      }
    />
  );
}

export const crmPagesDemos: Demo[] = [
  {
    slug: "company-record",
    name: "Company record",
    category: "blocks",
    origin: "ported",
    summary: "A CRM company page: the company with how close you are, tabs over a filterable activity timeline with meeting guests, the team, and its facts, deal and lists.",
    keywords: ["CRM", "company page", "account page", "record page", "activity feed", "account timeline", "attio", "hubspot company", "salesforce account"],
    span: "full",
    render: () => <CompanyRecordDemo />,
  },
  {
    slug: "contact-record",
    name: "Contact record",
    category: "blocks",
    origin: "ported",
    summary: "A CRM contact page: the person with quick actions, contact, about and company panels you can rearrange, and a tabbed history of activity, tasks, calls, deals and email.",
    keywords: ["CRM", "contact page", "person record", "lead profile", "customer profile", "people page", "hubspot contact", "salesforce contact", "attio person"],
    span: "full",
    render: () => <ContactRecordDemo />,
  },
  {
    slug: "designer-profile",
    name: "Designer profile",
    category: "blocks",
    origin: "ported",
    summary: "A creative’s public profile: cover and avatar with follow, hire and message, an about card that expands, details with skills that filter the case studies, and a case-study carousel.",
    keywords: ["portfolio", "profile page", "freelancer profile", "creator page", "case studies", "hire me", "user profile", "dribbble profile", "contra profile"],
    span: "full",
    render: () => <DesignerProfileDemo />,
  },
];
