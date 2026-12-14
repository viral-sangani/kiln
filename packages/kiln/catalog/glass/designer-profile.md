# Designer profile

Liquid Glass theme · Blocks · block · ported from Panelo UI (MIT)

A creative’s public profile: cover and avatar with follow, hire and message, an about card that expands, details with skills that filter the case studies, and a case-study carousel.

```tsx
import { DesignerProfile } from "@kiln/ui/glass/blocks";
```

Search words: portfolio, profile page, freelancer profile, creator page, case studies, hire me, user profile, dribbble profile, contra profile.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
"use client";

import {
  DesignerProfile,
  type DesignerProfileCaseStudy,
  type DesignerProfileMessage,
  type DesignerProfilePerson,
} from "@kiln/ui/glass/blocks";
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
```

## API

### DesignerProfile

A creative's public profile: a cover and avatar with follow, hire and message, an about card that expands, a
details card whose skills filter the case studies, and a carousel of case studies that open in a dialog.

`DesignerProfile(props: DesignerProfileProps)`. Defaults: `about = NO_STRINGS`, `more = NO_STRINGS`, `skills = NO_STRINGS`, `caseStudies = NO_STUDIES`, `defaultSkill = null`, `defaultFollowing = false`, `defaultMuted = false`, `availableLists = NO_STRINGS`, `defaultLists = NO_STRINGS`, `messages = NO_MESSAGES`, `headingLevel = 2`, `className = ""`.

```ts
export interface DesignerProfileProps extends Omit<ComponentProps<"section">, "title" | "children" | "about"> {
  /** The person, e.g. `{ name: "Nadia Brandt", tagline: "Product designer in Lisbon", verified: true }`. */
  person: DesignerProfilePerson;
  /** A cover image. Without one the cover is a quiet pattern drawn from tokens. */
  coverSrc?: string;
  /** The Experience paragraph, e.g. "I work on design systems and onboarding." */
  experience?: string;
  /** About me paragraphs, shown at once. */
  about?: string[];
  /** More paragraphs behind Read more. */
  more?: string[];
  /** Where their work was featured, listed as a sentence of links. */
  featured?: DesignerProfileLink[];
  /** Skills to filter the case studies by, e.g. `["Product design", "Figma"]`. */
  skills?: string[];
  /** Projects for the carousel. */
  caseStudies?: DesignerProfileCaseStudy[];
  /** The skill the case studies are filtered by, controlled; null shows them all. */
  skill?: string | null;
  /** The skill it starts filtered by, uncontrolled. */
  defaultSkill?: string | null;
  /** Called with the picked skill, or null for all, e.g. setSkill. */
  onSkillChange?: (skill: string | null) => void;
  /** Following, controlled. */
  following?: boolean;
  /** Following at first, uncontrolled. */
  defaultFollowing?: boolean;
  /** Called when Follow is pressed, e.g. (on) => api.follow(id, on). */
  onFollowingChange?: (following: boolean) => void;
  /** Updates muted, controlled. */
  muted?: boolean;
  /** Muted at first, uncontrolled. */
  defaultMuted?: boolean;
  /** Called when Mute updates is toggled. */
  onMutedChange?: (muted: boolean) => void;
  /** Lists the person can be saved to, e.g. `["Shortlist", "Brand designers"]`. Lists made in the popover join them. */
  availableLists?: string[];
  /** The lists they are saved to, controlled. */
  lists?: string[];
  /** The lists they start in, uncontrolled. */
  defaultLists?: string[];
  /** Called with every list they are in after a change, including a list just made. */
  onListsChange?: (lists: string[]) => void;
  /** Hire me's choices. Each list you leave out keeps its default. */
  hireOptions?: Partial<DesignerProfileHireOptions>;
  /** Called by Hire me's Send request. Return a promise to show sending, and reject it to show an error. Leave it out to drop Hire me. */
  onHireRequest?: (request: DesignerProfileHireRequest) => void | Promise<void>;
  /** The conversation so far, oldest first. */
  messages?: DesignerProfileMessage[];
  /** Called with a message to send, e.g. (text) => setMessages((m) => [...m, toMessage(text)]). Leave it out to drop Message. */
  onMessageSend?: (text: string) => void;
  /** Called by Report profile. */
  onReport?: () => void;
  /** Replaces the person's name as the heading. */
  title?: ReactNode;
  /** More controls before the profile's actions, e.g. a share button. */
  action?: ReactNode;
  /** The heading level of the name, 2 to 4; section titles go one lower. */
  headingLevel?: HeadingLevel;
  className?: string;
}
```

### Types

```ts
/** The person the profile is about. */
export interface DesignerProfilePerson {
  name: string;
  /** Their photo. Without one the avatar shows their initial. */
  src?: string;
  /** One line under the name, e.g. "Product designer in Lisbon". */
  tagline?: string;
  /** Shows a verified check on the avatar. */
  verified?: boolean;
  /** Shows a green dot beside the name. */
  online?: boolean;
  /** How quickly they answer, e.g. "Usually replies within a few hours". */
  replies?: string;
  location?: string;
  /** Their site, e.g. "https://nadia.example". */
  website?: string;
  email?: string;
  /** This profile's address, which Copy and Share use, e.g. "/@nadia". Defaults to the page. */
  href?: string;
}

/** A named link, e.g. `{ label: "Studio Notes", href: "https://…" }`. */
export interface DesignerProfileLink {
  label: string;
  href: string;
}

/** A project on the case-study carousel. */
export interface DesignerProfileCaseStudy {
  id: string;
  /** Who it was for, shown on the card. */
  client: string;
  title: string;
  summary: string;
  role?: string;
  year?: number | string;
  /** Skills it shows; the skill filter matches these. */
  skills: string[];
  /** The live site, for Visit site. */
  href?: string;
  /** A screenshot or cover. Without one the card draws a plain site from tokens. */
  image?: string;
}

/** One message in the thread. */
export interface DesignerProfileMessage {
  id: string;
  text: string;
  /** When, as it should read, e.g. "10:42 AM". */
  at: string;
  /** Who wrote it. Defaults to "you". */
  from?: "you" | "them";
}

/** What Hire me hands to `onHireRequest`. */
export interface DesignerProfileHireRequest {
  project: string;
  budget: string;
  start: string;
  details: string;
}

/** The choices in Hire me's three selects. */
export interface DesignerProfileHireOptions {
  projects: string[];
  budgets: string[];
  starts: string[];
}
```

Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/designer-profile.tsx`. Live demo: run `pnpm dev` in the Kiln repo and open `/?theme=glass#/blocks/designer-profile` in the playground.
