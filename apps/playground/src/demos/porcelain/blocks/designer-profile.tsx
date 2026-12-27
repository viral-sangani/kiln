"use client";

import {
  DesignerProfile,
  type DesignerProfileCaseStudy,
  type DesignerProfileMessage,
  type DesignerProfilePerson,
} from "@kilnui/react/porcelain/blocks";
import { useRef, useState } from "react";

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
    title: "Expense reports people finish on the train",
    summary: "A prototype-led redesign of receipt capture for a bookkeeping app, tested every week with its own customers.",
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

export default function DesignerProfileDemo() {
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
