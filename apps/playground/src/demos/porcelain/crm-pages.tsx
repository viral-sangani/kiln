import { Badge, DropdownMenu, IconButton } from "@kiln/ui/porcelain";
import { CompanyRecord, type CompanyRecordFact, type CompanyRecordGroup, type CompanyRecordTeamMember } from "@kiln/ui/porcelain/blocks";
import { Building2, CalendarDays, CircleDollarSign, Ellipsis, Globe, MapPin, Tag, User, Users } from "lucide-react";
import { useState } from "react";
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
];
