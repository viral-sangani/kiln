/*!
 * Kiln · Porcelain · Designer profile
 * Ported from Panelo UI (https://github.com/raycanvas-ai/paneloui), components/panelo/blocks/profile-pages/one/index.tsx @ e619cf0
 * (with actions.tsx and data.ts from the same folder).
 * Copyright (c) 2026 Raycanvas. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: rebuilt on Kiln's Button, Icon button, Avatar, Badge, Filter chips, Checkbox, Select, Input,
 * Textarea, Dialog, Dropdown menu, Popover and Tooltip with Porcelain tokens; the person, their case studies and the
 * message thread are props and requests go out through callbacks, while the block keeps only UI state (skill filter,
 * following, muted and saved lists as controlled or uncontrolled pairs, the dialogs); feedback shows in a chip on the
 * cover and a live region instead of a toast; Read more animates with Motion and honours reduced motion; the layout
 * follows the block's own width with container queries; the case-study carousel is a focusable region. Left out:
 * Panelo's cover print, its client logos and site artwork (a case study shows its own image, or a plain drawing of
 * a site made from tokens) and the country flag.
 */
"use client";

import { useCallback, useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode, type RefObject, type SubmitEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, ArrowUpRight, BadgeCheck, Check, ChevronLeft, ChevronRight, CircleAlert, Ellipsis, Flag, Link2, MapPin, Plus, Share2, VolumeX, X } from "lucide-react";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings } from "../../../core/motion.js";
import { useControllableState } from "../../../core/state.js";
import { crmAbsoluteUrl, crmCopy, useCrmNotice } from "../../../core/crm-pages.js";
import { fillLabel, fillNodes } from "../../../core/controls.js";
import { Button } from "../components/actions/button.js";
import { IconButton } from "../components/actions/icon-button.js";
import { Checkbox } from "../components/choice/checkbox.js";
import { FilterChips } from "../components/choice/filter-chips.js";
import { Select } from "../components/choice/select.js";
import { Avatar } from "../components/data-display/avatar.js";
import { Badge } from "../components/feedback/badge.js";
import { Dialog } from "../components/overlays/dialog.js";
import { DropdownMenu, type DropdownMenuEntry } from "../components/overlays/dropdown-menu.js";
import { Popover } from "../components/overlays/popover.js";
import { Tooltip } from "../components/overlays/tooltip.js";
import { Input } from "../components/text-entry/input.js";
import { Textarea } from "../components/text-entry/textarea.js";
import type { HeadingLevel } from "./parts.js";

/* ---------------------------------------------------------------------------------------------- */
/* Types                                                                                          */
/* ---------------------------------------------------------------------------------------------- */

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

/** Every word the profile writes itself, for translation. `{name}` is the person's first name; other slots are filled in. */
export interface DesignerProfileLabels {
  // Header
  /** The badge on the avatar, "Verified designer". */
  verified: string;
  /** The dot beside the name, "Online now". */
  onlineNow: string;
  /** The menu button, "More options". */
  moreOptions: string;
  /** "Hire me". */
  hireMe: string;
  /** "Follow". */
  follow: string;
  /** "Following". */
  following: string;
  /** Announced after Follow, "You’re following {name}". */
  followed: string;
  /** Announced after unfollowing, "You unfollowed {name}". */
  unfollowed: string;
  // Menu
  /** "Copy profile link". */
  copyProfileLink: string;
  /** "Share profile". */
  shareProfile: string;
  /** "Mute updates". */
  muteUpdates: string;
  /** "Report profile". */
  reportProfile: string;
  /** "Profile link copied". */
  profileLinkCopied: string;
  /** "Couldn’t copy the link." */
  copyFailed: string;
  /** "Updates from {name} muted". */
  mutedNotice: string;
  /** "Updates from {name} back on". */
  unmutedNotice: string;
  /** "Thanks. We’ll review this profile." */
  reported: string;
  // About and details
  /** "Experience". */
  experience: string;
  /** "About me". */
  aboutMe: string;
  /** The featured sentence; `{links}` is the list of links, "My work has been featured on {links}." */
  featured: string;
  /** "Read more". */
  readMore: string;
  /** "Read less". */
  readLess: string;
  /** The details card's hidden heading, "Details". */
  details: string;
  /** The skills row and a case study's skill list, "Skills". */
  skills: string;
  /** Names the skill chips, "Filter case studies by skill". */
  filterBySkill: string;
  /** The chip that shows every case study, "All". */
  all: string;
  /** "Location". */
  location: string;
  /** "Website". */
  website: string;
  /** "Email". */
  email: string;
  /** Read after a link that opens a new tab, ", opens in a new tab". */
  opensInNewTab: string;
  // Lists and message
  /** The lists button before any list, "Add to list". */
  addToList: string;
  /** The lists button with one list, "In {list}". */
  inList: string;
  /** The lists button with several, e.g. "In 2 lists". `n` is `count` formatted. */
  inLists: (count: number, n: string) => string;
  /** The lists popover's title, "Save {name} to". */
  saveTo: string;
  /** Names the new-list field, "New list name". */
  newListName: string;
  /** "New list, then Enter". */
  newListPlaceholder: string;
  /** "Saved to {list}". */
  savedTo: string;
  /** "Removed from {list}". */
  removedFrom: string;
  /** "Message". */
  message: string;
  // Case studies
  /** "Case studies". */
  caseStudies: string;
  /** Names the scrolling row, e.g. "Case studies, 4 projects". */
  caseStudiesRegion: (count: number, n: string) => string;
  /** The skill filter's chip, "Clear the {skill} filter". */
  clearSkill: string;
  /** "Previous case studies". */
  previous: string;
  /** "Next case studies". */
  next: string;
  /** "View all {count}". */
  viewAll: string;
  /** "Show fewer". */
  showFewer: string;
  /** When no case study has the skill, "No case studies tagged {skill} yet." */
  noStudies: string;
  /** "Visit site". */
  visitSite: string;
  /** "Ask about this". */
  askAboutThis: string;
  /** The message it starts, "About “{title}”: ". */
  askDraft: string;
  // Hire me
  /** "Hire {name}". */
  hireTitle: string;
  /** "Share the basics and {name} will reply with availability and a quote." */
  hireHint: string;
  /** The confirmation's title and announcement, "Request sent to {name}". */
  requestSent: string;
  /** The confirmation's line, given how fast they reply when known, e.g. "Nadia usually replies within a few hours. The reply lands in your inbox." */
  requestSentHint: (name: string, replies?: string) => string;
  /** "Done". */
  done: string;
  /** "Cancel". */
  cancel: string;
  /** "Send request". */
  sendRequest: string;
  /** "Project type". */
  projectType: string;
  /** "Budget". */
  budget: string;
  /** "Start". */
  start: string;
  /** "Project details". */
  projectDetails: string;
  /** "What are you building, and where could {name} help?" */
  detailsPlaceholder: string;
  /** "A sentence or two is plenty." */
  detailsHint: string;
  /** "Add a sentence or two so {name} can quote." */
  detailsError: string;
  /** "The request didn’t go through. Try again." */
  requestFailed: string;
  // Messages
  /** The message dialog's line when they give no reply time, "Send {name} a message." */
  messageHint: string;
  /** Names the thread, "Conversation with {name}". */
  conversation: string;
  /** Who wrote your messages, "You". */
  you: string;
  /** Under a message, "{name} · {at}". */
  messageMeta: string;
  /** An empty thread, "Say hello, or ask {name} about a project. Messages stay in your inbox." */
  emptyThread: string;
  /** Names the composer, "Message {name}". */
  messageTo: string;
  /** The composer's placeholder, "Message {name}…". */
  messagePlaceholder: string;
  /** "Send". */
  send: string;
  /** "Message sent". */
  messageSent: string;
  /** The dialogs' and the popover's close button, "Close". */
  close: string;
}

const DEFAULT_LABELS: DesignerProfileLabels = {
  verified: "Verified designer",
  onlineNow: "Online now",
  moreOptions: "More options",
  hireMe: "Hire me",
  follow: "Follow",
  following: "Following",
  followed: "You’re following {name}",
  unfollowed: "You unfollowed {name}",
  copyProfileLink: "Copy profile link",
  shareProfile: "Share profile",
  muteUpdates: "Mute updates",
  reportProfile: "Report profile",
  profileLinkCopied: "Profile link copied",
  copyFailed: "Couldn’t copy the link.",
  mutedNotice: "Updates from {name} muted",
  unmutedNotice: "Updates from {name} back on",
  reported: "Thanks. We’ll review this profile.",
  experience: "Experience",
  aboutMe: "About me",
  featured: "My work has been featured on {links}.",
  readMore: "Read more",
  readLess: "Read less",
  details: "Details",
  skills: "Skills",
  filterBySkill: "Filter case studies by skill",
  all: "All",
  location: "Location",
  website: "Website",
  email: "Email",
  opensInNewTab: ", opens in a new tab",
  addToList: "Add to list",
  inList: "In {list}",
  inLists: (_, n) => `In ${n} lists`,
  saveTo: "Save {name} to",
  newListName: "New list name",
  newListPlaceholder: "New list, then Enter",
  savedTo: "Saved to {list}",
  removedFrom: "Removed from {list}",
  message: "Message",
  caseStudies: "Case studies",
  caseStudiesRegion: (count, n) => `Case studies, ${n} ${count === 1 ? "project" : "projects"}`,
  clearSkill: "Clear the {skill} filter",
  previous: "Previous case studies",
  next: "Next case studies",
  viewAll: "View all {count}",
  showFewer: "Show fewer",
  noStudies: "No case studies tagged {skill} yet.",
  visitSite: "Visit site",
  askAboutThis: "Ask about this",
  askDraft: "About “{title}”: ",
  hireTitle: "Hire {name}",
  hireHint: "Share the basics and {name} will reply with availability and a quote.",
  requestSent: "Request sent to {name}",
  requestSentHint: (name, replies) => `${replies ? `${name} ${replies.charAt(0).toLowerCase()}${replies.slice(1)}. ` : ""}The reply lands in your inbox.`,
  done: "Done",
  cancel: "Cancel",
  sendRequest: "Send request",
  projectType: "Project type",
  budget: "Budget",
  start: "Start",
  projectDetails: "Project details",
  detailsPlaceholder: "What are you building, and where could {name} help?",
  detailsHint: "A sentence or two is plenty.",
  detailsError: "Add a sentence or two so {name} can quote.",
  requestFailed: "The request didn’t go through. Try again.",
  messageHint: "Send {name} a message.",
  conversation: "Conversation with {name}",
  you: "You",
  messageMeta: "{name} · {at}",
  emptyThread: "Say hello, or ask {name} about a project. Messages stay in your inbox.",
  messageTo: "Message {name}",
  messagePlaceholder: "Message {name}…",
  send: "Send",
  messageSent: "Message sent",
  close: "Close",
};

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
  /** Hire me's choices, which the caller writes, e.g. `{ budgets: ["Under €5k", "€5k and up"] }`. Each list you leave out keeps its English default. */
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
  /** BCP 47 locale for its counts and the list of featured links, e.g. "de-DE" (default "en-US"). */
  locale?: string;
  /** Replaces the words the profile writes itself, e.g. `{ hireMe: "Work with me" }`. */
  labels?: Partial<DesignerProfileLabels>;
  className?: string;
}

/* ---------------------------------------------------------------------------------------------- */
/* Constants                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

const HIRE: DesignerProfileHireOptions = {
  projects: ["Product design", "UX audit", "Design system", "Brand and website"],
  budgets: ["Under $5k", "$5k – $15k", "$15k – $40k", "$40k and up"],
  starts: ["As soon as possible", "Within a month", "In 1–3 months", "Just exploring"],
};
const NO_STRINGS: string[] = [];
const NO_STUDIES: DesignerProfileCaseStudy[] = [];
const NO_MESSAGES: DesignerProfileMessage[] = [];
const MIN_DETAILS = 10;

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-panel";
const card = "rounded-panel bg-inset p-5 @xl:p-6";
const textButton = `inline-flex h-7 items-center gap-1.5 rounded-control-xs px-1.5 text-label font-semibold text-ink transition-colors hover:bg-tint ${focusRing}`;
// Matches an outline Button at MD, for actions that are links.
const outlineLink = `relative inline-flex h-9 items-center justify-center gap-2 rounded-full bg-panel px-3.5 text-body font-medium leading-5 text-ink shadow-[0_0_0_1px_var(--kiln-line-soft)] transition-colors hover:bg-inset dark:bg-transparent dark:shadow-[0_0_0_1px_var(--kiln-line)] [&_svg]:size-4 ${focusRing}`;

type SubHeading = "h3" | "h4" | "h5";

/** "https://nadia.example/" → "nadia.example". */
const bareHost = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** The links as the locale lists them: "A", "A and B", "A, B, and C" in English. */
function joinLinks(links: DesignerProfileLink[], locale: string) {
  let i = 0;
  return new Intl.ListFormat(locale, { type: "conjunction" }).formatToParts(links.map((l) => l.label)).map((part, n) => {
    if (part.type === "literal") return <span key={`sep-${n}`}>{part.value}</span>;
    const l = links[i++]!;
    return (
      <a key={l.href} href={l.href} className={`rounded-micro text-ink underline decoration-line underline-offset-[3px] transition-colors hover:decoration-ink ${focusRing}`}>
        {l.label}
      </a>
    );
  });
}

/* ---------------------------------------------------------------------------------------------- */
/* Pictures                                                                                       */
/* ---------------------------------------------------------------------------------------------- */

/** The cover when there is no image: a dot grid over a soft wash, all from tokens. */
function CoverPattern() {
  return (
    <>
      <span className="absolute inset-0 bg-linear-to-br from-signal-wash via-inset to-tint" />
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--kiln-rail-strong)_1px,transparent_0)] bg-[length:14px_14px] opacity-70" />
    </>
  );
}

/** A plain drawing of a website, for a case study without an image. Three layouts take turns. */
function SiteSketch({ variant }: { variant: number }) {
  const bar = "rounded-full bg-rail-strong";
  return (
    <span className="flex size-full flex-col overflow-hidden rounded-ss-control bg-panel shadow-floating">
      <span className="flex h-5 shrink-0 items-center gap-1 border-b border-line-faint px-2.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1.5 rounded-full bg-rail-strong" />
        ))}
      </span>
      {variant % 3 === 0 && (
        <span className="flex flex-1 flex-col gap-2.5 p-5">
          <span className="h-2.5 w-3/5 rounded-full bg-ink/75" />
          <span className={`h-1.5 w-2/5 ${bar}`} />
          <span className="mt-1 h-5 w-20 rounded-full bg-signal" />
          <span className="mt-3 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-14 rounded-mini bg-inset" />
            ))}
          </span>
        </span>
      )}
      {variant % 3 === 1 && (
        <span className="flex flex-1 flex-col items-center gap-2.5 p-5">
          <span className="h-2.5 w-1/2 rounded-full bg-ink/75" />
          <span className={`h-1.5 w-1/3 ${bar}`} />
          <span className="mt-2 h-20 w-4/5 rounded-mini bg-signal-wash" />
          <span className="flex gap-2">
            <span className="h-4 w-14 rounded-full bg-contrast" />
            <span className="h-4 w-14 rounded-full bg-inset" />
          </span>
        </span>
      )}
      {variant % 3 === 2 && (
        <span className="flex flex-1">
          <span className="flex w-1/4 flex-col gap-2 border-e border-line-faint p-3">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`h-1.5 ${i === 0 ? "w-full bg-signal" : "w-4/5 bg-rail-strong"} rounded-full`} />
            ))}
          </span>
          <span className="flex flex-1 flex-col gap-2 p-4">
            <span className="h-2 w-1/3 rounded-full bg-ink/75" />
            <span className="mt-1 grid grid-cols-2 gap-2">
              <span className="h-10 rounded-mini bg-inset" />
              <span className="h-10 rounded-mini bg-positive-wash" />
            </span>
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-1.5 ${i === 1 ? "w-2/3" : "w-full"} ${bar}`} />
            ))}
          </span>
        </span>
      )}
    </span>
  );
}

/** A case study's picture: its image, or the sketch set into the card's corner. */
function StudyPicture({ study, index, lift = false }: { study: DesignerProfileCaseStudy; index: number; lift?: boolean }) {
  const reduce = useReduceMotion();
  if (study.image) {
    return <img src={study.image} alt="" draggable={false} className={`absolute inset-0 size-full object-cover ${reduce ? "" : "transition-transform duration-300 ease-out"} ${lift ? "group-hover:scale-[1.03]" : ""}`} />;
  }
  return (
    <span className={`absolute start-[9%] top-[11%] h-[110%] w-[115%] ${reduce ? "" : "transition-transform duration-300 ease-out"} ${lift ? "group-hover:-translate-y-1.5" : ""}`}>
      <SiteSketch variant={index} />
    </span>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Case studies                                                                                   */
/* ---------------------------------------------------------------------------------------------- */

/** Whether a sideways scroller can go back or on, kept up to date as it scrolls and resizes. Works right to left too. */
function useScrollEnds(ref: RefObject<HTMLElement | null>, key: unknown) {
  const [ends, setEnds] = useState({ back: false, on: false, rtl: false });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    // In a right-to-left scroller scrollLeft runs from 0 to negative numbers.
    const at = Math.abs(el.scrollLeft);
    const room = el.scrollWidth - el.clientWidth;
    const back = at > 1;
    const on = room - at > 1;
    const rtl = getComputedStyle(el).direction === "rtl";
    setEnds((e) => (e.back === back && e.on === on && e.rtl === rtl ? e : { back, on, rtl }));
  }, [ref]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, [ref, measure, key]);
  return ends;
}

/** Fades the edges that have more behind them. The mask only reads alpha, so the colour is any opaque token. */
function edgeMask(back: boolean, on: boolean, rtl: boolean): CSSProperties | undefined {
  if (!back && !on) return undefined;
  const [left, right] = rtl ? [on, back] : [back, on];
  const solid = "var(--kiln-ink)";
  const image = `linear-gradient(to right, ${left ? "transparent" : solid}, ${solid} 2.5rem, ${solid} calc(100% - 2.5rem), ${right ? "transparent" : solid})`;
  return { maskImage: image, WebkitMaskImage: image };
}

/** A card that opens the case study. Its caption sits on a blur that deepens into the panel colour, so it reads on any picture. */
function StudyCard({ study, index, onOpen }: { study: DesignerProfileCaseStudy; index: number; onOpen: () => void }) {
  const reduce = useReduceMotion();
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`${study.client}: ${study.title}`}
      className={`group relative block aspect-[290/246] w-full overflow-hidden rounded-nested bg-tint text-start shadow-resting ${focusRing}`}
    >
      <StudyPicture study={study} index={index} lift />
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%]">
        <span className="absolute inset-0 backdrop-blur-[2px] [mask-image:linear-gradient(to_bottom,transparent,var(--kiln-ink)_45%)]" />
        <span className="absolute inset-0 backdrop-blur-md [mask-image:linear-gradient(to_bottom,transparent_25%,var(--kiln-ink)_80%)]" />
        <span className="absolute inset-0 bg-linear-to-b from-transparent via-panel/85 via-45% to-panel" />
      </span>
      <span aria-hidden className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-4 pb-3.5">
        <span className="min-w-0">
          <span className="block truncate text-body-lg font-semibold leading-6 text-ink">{study.client}</span>
          <span className="line-clamp-2 text-label leading-5 text-ink-muted [overflow-wrap:anywhere]">{study.title}</span>
        </span>
        <ArrowUpRight size={20} strokeWidth={1.75} className={`mb-0.5 shrink-0 text-ink ${reduce ? "" : "transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"}`} />
      </span>
    </button>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Dialogs                                                                                        */
/* ---------------------------------------------------------------------------------------------- */

type HireStatus = "editing" | "sending" | "sent" | "failed";

/** Hire me: three selects and a short brief. It checks the brief on submit and ends on a confirmation. */
function HireDialog({
  open,
  onOpenChange,
  first,
  replies,
  options,
  onSend,
  t,
}: {
  t: DesignerProfileLabels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  first: string;
  replies?: string;
  options: DesignerProfileHireOptions;
  onSend: (request: DesignerProfileHireRequest) => void | Promise<void>;
}) {
  const id = useId();
  const [wasOpen, setWasOpen] = useState(open);
  const [project, setProject] = useState(options.projects[0] ?? "");
  const [budget, setBudget] = useState(options.budgets[1] ?? options.budgets[0] ?? "");
  const [start, setStart] = useState(options.starts[1] ?? options.starts[0] ?? "");
  const [details, setDetails] = useState("");
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState<HireStatus>("editing");
  const detailsRef = useRef<HTMLTextAreaElement>(null);

  // Each opening starts on the form again, keeping what was typed unless it was sent.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      if (status === "sent") setDetails("");
      setStatus("editing");
      setTried(false);
    }
  }

  const short = details.trim().length < MIN_DETAILS;
  const submit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (short) return detailsRef.current?.focus();
    setStatus("sending");
    try {
      await onSend({ project, budget, start, details: details.trim() });
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  const sent = status === "sent";
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={fillLabel(sent ? t.requestSent : t.hireTitle, { name: first })}
      description={sent ? t.requestSentHint(first, replies) : fillLabel(t.hireHint, { name: first })}
      labels={{ close: t.close }}
      initialFocus={sent ? undefined : detailsRef}
      footer={({ close }) =>
        sent ? (
          <Button onClick={close}>{t.done}</Button>
        ) : (
          <>
            <Button variant="outline" onClick={close}>
              {t.cancel}
            </Button>
            <Button type="submit" form={`${id}-form`} loading={status === "sending"}>
              {t.sendRequest}
            </Button>
          </>
        )
      }
    >
      {sent ? (
        <div className="grid justify-items-center py-3">
          <span className="grid size-11 place-items-center rounded-full bg-positive-wash text-positive-ink">
            <Check aria-hidden size={20} strokeWidth={2.5} />
          </span>
        </div>
      ) : (
        <form id={`${id}-form`} noValidate onSubmit={submit} className="flex flex-col gap-4 pb-1">
          <Select label={t.projectType} value={project} onValueChange={setProject} options={options.projects.map((v) => ({ value: v, label: v }))} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label={t.budget} value={budget} onValueChange={setBudget} options={options.budgets.map((v) => ({ value: v, label: v }))} />
            <Select label={t.start} value={start} onValueChange={setStart} options={options.starts.map((v) => ({ value: v, label: v }))} />
          </div>
          <Textarea
            ref={detailsRef}
            label={t.projectDetails}
            value={details}
            onValueChange={setDetails}
            // Auto-grow measures on mount, while the dialog is still hidden, and would collapse the box to one line.
            autoGrow={false}
            minRows={4}
            required
            placeholder={fillLabel(t.detailsPlaceholder, { name: first })}
            hint={t.detailsHint}
            error={tried && short ? fillLabel(t.detailsError, { name: first }) : undefined}
          />
          {status === "failed" && (
            <p role="alert" className="flex items-center gap-2 rounded-control bg-critical-wash px-3 py-2 text-body leading-5 text-critical-ink">
              <CircleAlert aria-hidden size={16} strokeWidth={2} className="shrink-0" />
              {t.requestFailed}
            </p>
          )}
        </form>
      )}
    </Dialog>
  );
}

/** The conversation with a composer under it. Enter sends; Shift+Enter starts a new line. */
function MessageDialog({
  open,
  onOpenChange,
  person,
  first,
  messages,
  draft,
  onDraftChange,
  onSend,
  t,
}: {
  t: DesignerProfileLabels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  person: DesignerProfilePerson;
  first: string;
  messages: DesignerProfileMessage[];
  draft: string;
  onDraftChange: (draft: string) => void;
  onSend: (text: string) => void;
}) {
  const id = useId();
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "nearest" });
  }, [open, messages.length]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    onDraftChange("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={person.name} description={person.replies ?? fillLabel(t.messageHint, { name: first })} labels={{ close: t.close }} initialFocus={draftRef}>
      <ol aria-label={fillLabel(t.conversation, { name: first })} className="flex min-h-40 flex-col gap-3 py-1">
        {messages.length > 0 ? (
          messages.map((m) => {
            const theirs = m.from === "them";
            return (
              <li key={m.id} className={`flex flex-col gap-1 ${theirs ? "items-start" : "items-end"}`}>
                <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-panel px-4 py-2.5 text-body leading-6 text-ink ${theirs ? "rounded-es-mini bg-inset" : "rounded-ee-mini bg-tint"}`}>{m.text}</p>
                <span className="text-caption leading-4 text-ink-muted">{fillLabel(t.messageMeta, { name: theirs ? first : t.you, at: m.at })}</span>
              </li>
            );
          })
        ) : (
          <li className="m-auto max-w-64 text-center text-body leading-6 text-ink-muted">{fillLabel(t.emptyThread, { name: first })}</li>
        )}
        <li ref={endRef} aria-hidden />
      </ol>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="mt-3 flex items-end gap-2 border-t border-line-faint pt-3"
      >
        <Textarea
          ref={draftRef}
          id={`${id}-draft`}
          aria-label={fillLabel(t.messageTo, { name: first })}
          value={draft}
          onValueChange={onDraftChange}
          autoGrow={false}
          minRows={2}
          placeholder={fillLabel(t.messagePlaceholder, { name: first })}
          className="min-w-0 flex-1"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <IconButton type="submit" aria-label={t.send} variant="solid" size="md" disabled={!draft.trim()} className="mb-1">
          <ArrowUp strokeWidth={2} />
        </IconButton>
      </form>
    </Dialog>
  );
}

/* ---------------------------------------------------------------------------------------------- */
/* Designer profile                                                                               */
/* ---------------------------------------------------------------------------------------------- */

/**
 * A creative's public profile: a cover and avatar with follow, hire and message, an about card that expands, a
 * details card whose skills filter the case studies, and a carousel of case studies that open in a dialog.
 */
export function DesignerProfile({
  person,
  coverSrc,
  experience,
  about = NO_STRINGS,
  more = NO_STRINGS,
  featured,
  skills = NO_STRINGS,
  caseStudies = NO_STUDIES,
  skill: skillProp,
  defaultSkill = null,
  onSkillChange,
  following: followingProp,
  defaultFollowing = false,
  onFollowingChange,
  muted: mutedProp,
  defaultMuted = false,
  onMutedChange,
  availableLists = NO_STRINGS,
  lists: listsProp,
  defaultLists = NO_STRINGS,
  onListsChange,
  hireOptions = HIRE,
  onHireRequest,
  messages = NO_MESSAGES,
  onMessageSend,
  onReport,
  title,
  action,
  headingLevel = 2,
  locale = "en-US",
  labels,
  className = "",
  ...rest
}: DesignerProfileProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const reduce = useReduceMotion();
  const [skill, setSkill] = useControllableState<string | null>(skillProp, defaultSkill, onSkillChange);
  const [following, setFollowing] = useControllableState(followingProp, defaultFollowing, onFollowingChange);
  const [muted, setMuted] = useControllableState(mutedProp, defaultMuted, onMutedChange);
  const [lists, setLists] = useControllableState(listsProp, defaultLists, onListsChange);
  const [moreOpen, setMoreOpen] = useState(false);
  const [all, setAll] = useState(false);
  const [study, setStudy] = useState<{ item: DesignerProfileCaseStudy; index: number } | null>(null);
  const [studyOpen, setStudyOpen] = useState(false);
  const [hiring, setHiring] = useState(false);
  const [messaging, setMessaging] = useState(false);
  const [draft, setDraft] = useState("");
  const [newList, setNewList] = useState("");
  const { notice, shown, say, liveText } = useCrmNotice();
  const scroller = useRef<HTMLDivElement>(null);

  const first = person.name.trim().split(/\s+/)[0] || person.name;
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const Sub = `h${headingLevel + 1}` as SubHeading;
  const options: DesignerProfileHireOptions = { ...HIRE, ...hireOptions };
  const shownLists = [...availableLists, ...lists.filter((l) => !availableLists.includes(l))];
  const studies = skill ? caseStudies.filter((c) => c.skills.includes(skill)) : caseStudies;
  const ends = useScrollEnds(scroller, `${all}-${skill}-${studies.length}`);
  const page = (step: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: step * (ends.rtl ? -1 : 1) * el.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };
  const link = () => crmAbsoluteUrl(person.href ?? (typeof location === "undefined" ? "" : location.href));

  const copyLink = async () => {
    const ok = await crmCopy(link());
    say(ok ? t.profileLinkCopied : t.copyFailed, ok);
  };

  const moreItems: DropdownMenuEntry[] = [
    { id: "copy", label: t.copyProfileLink, icon: <Link2 strokeWidth={1.75} />, onSelect: () => void copyLink() },
    {
      id: "share",
      label: t.shareProfile,
      icon: <Share2 strokeWidth={1.75} />,
      onSelect: () => {
        if (typeof navigator !== "undefined" && navigator.share) {
          // Closing the share sheet rejects; that is not an error.
          navigator.share({ title: person.name, url: link() }).catch(() => {});
        } else void copyLink();
      },
    },
    { type: "separator", id: "sep" },
    {
      type: "checkbox",
      id: "mute",
      label: t.muteUpdates,
      icon: <VolumeX strokeWidth={1.75} />,
      checked: muted,
      onCheckedChange: (on) => {
        setMuted(on);
        say(fillLabel(on ? t.mutedNotice : t.unmutedNotice, { name: first }));
      },
    },
    {
      id: "report",
      label: t.reportProfile,
      tone: "danger",
      icon: <Flag strokeWidth={1.75} />,
      onSelect: () => {
        onReport?.();
        say(t.reported);
      },
    },
  ];

  const toggleList = (name: string, on: boolean) => {
    setLists(on ? [...lists.filter((l) => l !== name), name] : lists.filter((l) => l !== name));
    say(fillLabel(on ? t.savedTo : t.removedFrom, { list: name }));
  };
  const createList = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = newList.trim();
    if (!name) return;
    if (!lists.includes(name)) setLists([...lists, name]);
    setNewList("");
    say(fillLabel(t.savedTo, { list: name }));
  };

  const listLabel =
    lists.length === 0 ? (
      t.addToList
    ) : (
      <>
        <Check aria-hidden size={16} strokeWidth={2} className="shrink-0" />
        <span className="truncate">{lists.length === 1 ? fillLabel(t.inList, { list: lists[0]! }) : t.inLists(lists.length, lists.length.toLocaleString(locale))}</span>
      </>
    );

  return (
    <section {...rest} aria-labelledby={`${id}-name`} className={`@container relative min-w-0 overflow-hidden rounded-panel bg-panel kiln-glass-panel text-ink shadow-resting ${className}`}>
      <div aria-hidden className="relative h-32 overflow-hidden bg-inset @xl:h-44">
        {coverSrc ? <img src={coverSrc} alt="" draggable={false} className="absolute inset-0 size-full object-cover" /> : <CoverPattern />}
      </div>

      <AnimatePresence initial={false}>
        {notice && shown && (
          <motion.span
            key={notice.n}
            aria-hidden
            initial={{ opacity: 0, y: reduce ? 0 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.fast } }}
            transition={{ duration: reduce ? 0 : durations.base, ease: easings.out }}
            className="absolute end-3 top-3 z-10 inline-flex h-8 max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full bg-panel px-3 text-label leading-5 text-ink shadow-floating"
          >
            {notice.ok ? <Check size={14} strokeWidth={2} className="shrink-0 text-positive" /> : <CircleAlert size={14} strokeWidth={2} className="shrink-0 text-critical" />}
            <span className="truncate">{notice.text}</span>
          </motion.span>
        )}
      </AnimatePresence>

      <div className="mx-auto max-w-[56rem] px-5 pb-8 @xl:px-8 @xl:pb-10">
        <div className="flex flex-col gap-4 @xl:flex-row @xl:items-end @xl:gap-5">
          <div className="relative -mt-12 w-fit shrink-0 @xl:-mt-10">
            <Avatar name={person.name} src={person.src} size="xl" aria-hidden className="ring-4 ring-panel [&>span]:text-display-lg" style={{ width: 104, height: 104 }} />
            {person.verified && (
              // Tooltip's wrapper sets its own position, so a span around it does the placing.
              <span className="absolute bottom-0.5 end-0.5 flex">
                <Tooltip content={t.verified}>
                  <span role="img" aria-label={t.verified} tabIndex={0} className={`grid rounded-full bg-panel ${focusRing}`}>
                    <BadgeCheck aria-hidden size={28} strokeWidth={2} className="fill-signal text-panel" />
                  </span>
                </Tooltip>
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 @xl:pb-1">
            <div className="flex items-center gap-2">
              <Heading id={`${id}-name`} className="min-w-0 break-words text-heading font-semibold leading-8 tracking-[-0.02em] text-ink">
                {title ?? person.name}
              </Heading>
              {person.online && (
                <Tooltip content={t.onlineNow}>
                  <span role="img" aria-label={t.onlineNow} tabIndex={0} className={`grid size-6 shrink-0 place-items-center rounded-full ${focusRing}`}>
                    <span className="size-2 rounded-full bg-positive shadow-[0_0_0_3px_var(--kiln-positive-wash)]" />
                  </span>
                </Tooltip>
              )}
            </div>
            {person.tagline && <p className="mt-0.5 text-body-lg leading-6 text-ink-muted">{person.tagline}</p>}
          </div>

          <div className="flex items-center gap-2 @max-xl:w-full @xl:pb-1">
            {action}
            <DropdownMenu
              align="end"
              items={moreItems}
              trigger={
                <IconButton aria-label={t.moreOptions} variant="outline" shape="square" size="md">
                  <Ellipsis strokeWidth={1.75} />
                </IconButton>
              }
            />
            {onHireRequest && (
              <Button variant="outline" aria-haspopup="dialog" className="@max-xl:flex-1" onClick={() => setHiring(true)}>
                {t.hireMe}
              </Button>
            )}
            <Button
              variant={following ? "outline" : "primary"}
              aria-pressed={following}
              leadingIcon={following ? <Check strokeWidth={2} /> : <Plus strokeWidth={2} />}
              className="@max-xl:flex-1"
              onClick={() => {
                setFollowing(!following);
                say(fillLabel(following ? t.unfollowed : t.followed, { name: first }));
              }}
            >
              {following ? t.following : t.follow}
            </Button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 @3xl:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] @3xl:items-start @3xl:gap-6">
          {(experience || about.length > 0 || more.length > 0 || featured?.length) && (
            <section aria-labelledby={`${id}-about`} className={card}>
              {experience && (
                <>
                  <Sub className="text-body-lg font-semibold leading-6 tracking-[-0.01em] text-ink">{t.experience}</Sub>
                  <p className="mt-1.5 text-body leading-6 text-ink-muted">{experience}</p>
                  <div aria-hidden className="my-6 h-px bg-line-soft" />
                </>
              )}
              <Sub id={`${id}-about`} className="text-body-lg font-semibold leading-6 tracking-[-0.01em] text-ink">
                {t.aboutMe}
              </Sub>
              <div className="mt-1.5 grid gap-3.5 text-body leading-6 text-ink-muted">
                {about.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {featured && featured.length > 0 && <p>{fillNodes(t.featured, { links: joinLinks(featured, locale) })}</p>}
              </div>
              {more.length > 0 && (
                <>
                  <AnimatePresence initial={false}>
                    {moreOpen && (
                      <motion.div
                        key="more"
                        id={`${id}-more`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={reduce ? { duration: 0 } : { duration: durations.slow, ease: easings.out }}
                        className="overflow-hidden"
                      >
                        <div className="grid gap-3.5 pt-3.5 text-body leading-6 text-ink-muted">
                          {more.map((p) => (
                            <p key={p}>{p}</p>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <button type="button" aria-expanded={moreOpen} aria-controls={moreOpen ? `${id}-more` : undefined} onClick={() => setMoreOpen((o) => !o)} className={`-ms-1.5 mt-2 ${textButton}`}>
                    {moreOpen ? t.readLess : t.readMore}
                    <ArrowDown aria-hidden size={14} strokeWidth={2} className={`${reduce ? "" : "transition-transform duration-300"} ${moreOpen ? "rotate-180" : ""}`} />
                  </button>
                </>
              )}
            </section>
          )}

          <section aria-labelledby={`${id}-details`} className={`${card} grid gap-5`}>
            <Sub id={`${id}-details`} className="sr-only">
              {t.details}
            </Sub>
            <dl className="grid gap-5">
              {skills.length > 0 && (
                <div>
                  <dt className="text-label font-medium leading-5 text-ink-muted">{t.skills}</dt>
                  <dd className="mt-2">
                    <FilterChips
                      aria-label={t.filterBySkill}
                      size="sm"
                      multiple={false}
                      all={t.all}
                      // A case study can show several skills, so the sum of the chips' counts would count it twice.
                      allCount={caseStudies.length}
                      clearLabel={false}
                      value={skill ? [skill] : []}
                      onValueChange={(v) => setSkill(v[0] ?? null)}
                      options={skills.map((s) => ({ value: s, label: s, count: caseStudies.filter((c) => c.skills.includes(s)).length }))}
                    />
                  </dd>
                </div>
              )}
              {person.location && (
                <div>
                  <dt className="text-label font-medium leading-5 text-ink-muted">{t.location}</dt>
                  <dd className="mt-1.5 flex items-center gap-2 text-body-lg font-medium leading-6 text-ink">
                    <MapPin aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
                    {person.location}
                  </dd>
                </div>
              )}
              {person.website && (
                <div>
                  <dt className="text-label font-medium leading-5 text-ink-muted">{t.website}</dt>
                  <dd className="mt-1">
                    <a href={person.website} target="_blank" rel="noreferrer" className={`-ms-1 inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-control-xs px-1 text-body-lg font-semibold leading-6 text-ink hover:underline hover:underline-offset-4 ${focusRing}`}>
                      <span className="truncate">{bareHost(person.website)}</span>
                      <ArrowUpRight aria-hidden size={16} strokeWidth={1.75} className="shrink-0" />
                      <span className="sr-only">{t.opensInNewTab}</span>
                    </a>
                  </dd>
                </div>
              )}
              {person.email && (
                <div>
                  <dt className="text-label font-medium leading-5 text-ink-muted">{t.email}</dt>
                  <dd className="mt-1">
                    <a href={`mailto:${person.email}`} className={`-ms-1 inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-control-xs px-1 text-body-lg font-semibold leading-6 text-ink hover:underline hover:underline-offset-4 ${focusRing}`}>
                      <span className="truncate">{person.email}</span>
                      <ArrowUpRight aria-hidden size={16} strokeWidth={1.75} className="shrink-0" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
            {(shownLists.length > 0 || onListsChange || onMessageSend) && (
              <div className={`mt-1 grid gap-3 ${onMessageSend ? "grid-cols-2" : ""}`}>
                <Popover
                  portal
                  side="bottom"
                  align="start"
                  width={264}
                  padding="sm"
                  title={fillLabel(t.saveTo, { name: first })}
                  labels={{ close: t.close }}
                  trigger={
                    <Button variant="outline" className="min-w-0">
                      {listLabel}
                    </Button>
                  }
                >
                  {shownLists.length > 0 && (
                    <ul className="flex flex-col gap-0.5 px-1.5 pb-1">
                      {shownLists.map((name) => (
                        <li key={name} className="flex min-h-8 items-center">
                          <Checkbox label={name} checked={lists.includes(name)} onCheckedChange={(on) => toggleList(name, on)} />
                        </li>
                      ))}
                    </ul>
                  )}
                  <form onSubmit={createList} className="mt-1 border-t border-line-faint px-0.5 pt-1.5">
                    <Input size="sm" aria-label={t.newListName} placeholder={t.newListPlaceholder} leadingIcon={<Plus strokeWidth={1.75} />} value={newList} onValueChange={setNewList} autoComplete="off" />
                  </form>
                </Popover>
                {onMessageSend && (
                  <Button aria-haspopup="dialog" onClick={() => setMessaging(true)}>
                    {t.message}
                  </Button>
                )}
              </div>
            )}
          </section>
        </div>

        {caseStudies.length > 0 && (
          <section aria-labelledby={`${id}-cases`} className="mt-10">
            <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sub id={`${id}-cases`} className="text-title-sm font-semibold leading-7 tracking-[-0.01em] text-ink">
                  {t.caseStudies}
                </Sub>
                {skill && (
                  <button
                    type="button"
                    onClick={() => setSkill(null)}
                    aria-label={fillLabel(t.clearSkill, { skill })}
                    className={`inline-flex h-7 items-center gap-1 rounded-full bg-contrast px-2.5 text-label font-medium text-on-contrast transition-opacity hover:opacity-85 ${focusRing}`}
                  >
                    {skill}
                    <X aria-hidden size={12} strokeWidth={2.25} />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!all && (ends.back || ends.on) && (
                  <div className="flex gap-1.5">
                    <IconButton aria-label={t.previous} aria-controls={`${id}-list`} variant="outline" size="sm" disabled={!ends.back} onClick={() => page(-1)}>
                      <ChevronLeft strokeWidth={1.75} className="rtl:-scale-x-100" />
                    </IconButton>
                    <IconButton aria-label={t.next} aria-controls={`${id}-list`} variant="outline" size="sm" disabled={!ends.on} onClick={() => page(1)}>
                      <ChevronRight strokeWidth={1.75} className="rtl:-scale-x-100" />
                    </IconButton>
                  </div>
                )}
                {studies.length > 2 && (
                  <button type="button" aria-expanded={all} aria-controls={`${id}-list`} onClick={() => setAll((a) => !a)} className={textButton}>
                    {all ? t.showFewer : fillLabel(t.viewAll, { count: studies.length.toLocaleString(locale) })}
                    <ArrowDown aria-hidden size={14} strokeWidth={2} className={`${reduce ? "" : "transition-transform duration-300"} ${all ? "rotate-180" : ""}`} />
                  </button>
                )}
              </div>
            </div>

            {studies.length > 0 ? (
              all ? (
                <ul id={`${id}-list`} className="mt-4 grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
                  {studies.map((c, i) => (
                    <li key={c.id}>
                      <StudyCard study={c} index={i} onOpen={() => (setStudy({ item: c, index: i }), setStudyOpen(true))} />
                    </li>
                  ))}
                </ul>
              ) : (
                // A scrolling row is a focusable region, so arrow keys can scroll it.
                <div
                  ref={scroller}
                  role="region"
                  aria-label={t.caseStudiesRegion(studies.length, studies.length.toLocaleString(locale))}
                  tabIndex={0}
                  style={edgeMask(ends.back, ends.on, ends.rtl)}
                  className={`-mx-5 mt-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] @xl:mx-0 @xl:rounded-nested @xl:px-0 ${focusRing}`}>
                  <ul id={`${id}-list`} className="flex snap-x snap-mandatory gap-4 scroll-px-5 @xl:scroll-px-0">
                    {studies.map((c, i) => (
                      <li key={c.id} className="w-64 shrink-0 snap-start @xl:w-72">
                        <StudyCard study={c} index={i} onOpen={() => (setStudy({ item: c, index: i }), setStudyOpen(true))} />
                      </li>
                    ))}
                  </ul>
                </div>
              )
            ) : (
              <p className="mt-4 rounded-panel bg-inset p-6 text-body text-ink-muted">{fillLabel(t.noStudies, { skill: skill ?? "" })}</p>
            )}
          </section>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {liveText}
      </p>

      {study && (
        <Dialog
          open={studyOpen}
          onOpenChange={setStudyOpen}
          size="lg"
          title={study.item.title}
          description={study.item.summary}
          labels={{ close: t.close }}
          footer={({ close }) => (
            <>
              {study.item.href && (
                <a href={study.item.href} target="_blank" rel="noreferrer" className={outlineLink}>
                  {t.visitSite}
                  <ArrowUpRight aria-hidden strokeWidth={1.75} />
                  <span className="sr-only">{t.opensInNewTab}</span>
                </a>
              )}
              {onMessageSend && (
                <Button
                  onClick={() => {
                    close();
                    setDraft(fillLabel(t.askDraft, { title: study.item.title }));
                    setMessaging(true);
                  }}
                >
                  {t.askAboutThis}
                </Button>
              )}
            </>
          )}
        >
          <div aria-hidden className="relative aspect-[16/8] overflow-hidden rounded-nested bg-tint">
            <StudyPicture study={study.item} index={study.index} />
          </div>
          <p className="mt-4 text-label leading-5 text-ink-muted">{[study.item.client, study.item.year, study.item.role].filter(Boolean).join(" · ")}</p>
          <ul aria-label={t.skills} className="mt-2.5 flex flex-wrap gap-1.5 pb-1">
            {study.item.skills.map((s) => (
              <li key={s}>
                <Badge size="md" variant="outline">
                  {s}
                </Badge>
              </li>
            ))}
          </ul>
        </Dialog>
      )}

      {onHireRequest && (
        <HireDialog
          open={hiring}
          onOpenChange={setHiring}
          first={first}
          replies={person.replies}
          options={options}
          t={t}
          onSend={async (request) => {
            await onHireRequest(request);
            say(fillLabel(t.requestSent, { name: first }));
          }}
        />
      )}

      {onMessageSend && (
        <MessageDialog
          open={messaging}
          onOpenChange={setMessaging}
          person={person}
          first={first}
          messages={messages}
          draft={draft}
          onDraftChange={setDraft}
          t={t}
          onSend={(text) => {
            onMessageSend(text);
            say(t.messageSent);
          }}
        />
      )}
    </section>
  );
}
