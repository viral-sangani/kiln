"use client";

import { NewsletterSignup } from "@kiln/ui/porcelain";
import {
  BookOpen,
  ChartColumn,
  Code,
  Contrast,
  Keyboard,
  MessageSquare,
  MousePointerClick,
  Palette,
  SquareTerminal,
  Type,
} from "lucide-react";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// ─── Newsletter signup ──────────────────────────────────────────────────────────────────────────
/** Past issues for the tray, newest first; the upcoming one lands on top when someone subscribes. */
const NEWSLETTER_ISSUES = {
  name: "Kiln Dispatch",
  upcoming: {
    number: 25,
    date: "Thursday, January 7",
    subject: "Tokens that survive a rebrand",
    stories: [
      { title: "Naming colours by role, not by hue", minutes: 5, icon: <Palette size={16} strokeWidth={1.75} /> },
      { title: "A type scale that reads at 12 px", minutes: 4, icon: <Type size={16} strokeWidth={1.75} /> },
      { title: "Checking contrast in both modes", minutes: 6, icon: <Contrast size={16} strokeWidth={1.75} /> },
    ],
  },
  recent: [
    {
      number: 24,
      date: "Thursday, December 3",
      subject: "Charts that follow your theme",
      stories: [
        { title: "Five data colours, one accent", minutes: 4, icon: <ChartColumn size={16} strokeWidth={1.75} /> },
        { title: "Keyboard paths through a scatter plot", minutes: 6, icon: <Keyboard size={16} strokeWidth={1.75} /> },
        { title: "Writing alt text for a sparkline", minutes: 3, icon: <BookOpen size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 23,
      date: "Thursday, November 5",
      subject: "Press states you can feel",
      stories: [
        { title: "How far a button should sink", minutes: 3, icon: <MousePointerClick size={16} strokeWidth={1.75} /> },
        { title: "Motion that finishes in 300 ms", minutes: 5, icon: <Code size={16} strokeWidth={1.75} /> },
        { title: "When to skip the animation", minutes: 4, icon: <SquareTerminal size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 22,
      date: "Thursday, October 1",
      subject: "Empty states worth reading",
      stories: [
        { title: "One sentence, one next step", minutes: 4, icon: <MessageSquare size={16} strokeWidth={1.75} /> },
        { title: "Illustrations without the clip art", minutes: 5, icon: <Palette size={16} strokeWidth={1.75} /> },
        { title: "Search that admits it found nothing", minutes: 3, icon: <BookOpen size={16} strokeWidth={1.75} /> },
      ],
    },
  ],
};

export default function NewsletterSignupExample() {
  return (
    <NewsletterSignup
      title="Get the Kiln changelog by email"
      description="New components, fixes and upgrade notes, once a month."
      onSubscribe={() => wait(900)}
      issues={NEWSLETTER_ISSUES}
    />
  );
}
