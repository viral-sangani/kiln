"use client";

import { NewsletterSignup } from "@kilnui/react/porcelain";
import { CalendarDays, Croissant, Flame, Leaf, Sprout, Sun, Wheat } from "lucide-react";

/** Stands in for your server: waits a moment as a real request would. Nothing is sent anywhere. */
const subscribe = () => new Promise<void>((resolve) => setTimeout(resolve, 900));

/** Past letters for the stack, newest first; the next one lands on top when someone subscribes. */
const LETTERS = {
  name: "Notes from the bakery",
  upcoming: {
    number: 13,
    date: "Friday, April 2",
    subject: "Hot cross buns, and why they take two days",
    stories: [
      { title: "The spice mix we have used since 1988", minutes: 3, icon: <Flame size={16} strokeWidth={1.75} /> },
      { title: "Easter opening hours", minutes: 1, icon: <CalendarDays size={16} strokeWidth={1.75} /> },
      { title: "Ordering for a crowd", minutes: 2, icon: <Croissant size={16} strokeWidth={1.75} /> },
    ],
  },
  recent: [
    {
      number: 12,
      date: "Friday, March 5",
      subject: "Weekly orders are here",
      stories: [
        { title: "Choose your loaf once", minutes: 2, icon: <CalendarDays size={16} strokeWidth={1.75} /> },
        { title: "Why rye needs a longer rest", minutes: 4, icon: <Wheat size={16} strokeWidth={1.75} /> },
        { title: "The mill we buy our flour from", minutes: 5, icon: <Sprout size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 11,
      date: "Friday, February 5",
      subject: "Baking through the cold snap",
      stories: [
        { title: "What frost does to a starter", minutes: 3, icon: <Leaf size={16} strokeWidth={1.75} /> },
        { title: "Soup loaves are back", minutes: 1, icon: <Croissant size={16} strokeWidth={1.75} /> },
        { title: "A warm corner for proving at home", minutes: 2, icon: <Flame size={16} strokeWidth={1.75} /> },
      ],
    },
    {
      number: 10,
      date: "Friday, January 8",
      subject: "A quiet January",
      stories: [
        { title: "Shorter hours until the 20th", minutes: 1, icon: <CalendarDays size={16} strokeWidth={1.75} /> },
        { title: "Spelt, seeds and a new tin", minutes: 3, icon: <Wheat size={16} strokeWidth={1.75} /> },
        { title: "Morning light in the bakehouse", minutes: 2, icon: <Sun size={16} strokeWidth={1.75} /> },
      ],
    },
  ],
};

export default function NewsletterSignupExample() {
  return (
    <NewsletterSignup
      title="A letter from the bakery, once a month"
      description="What we're baking, when orders open for the holidays, and the odd recipe."
      privacy="One email a month. Leave with one click."
      onSubscribe={subscribe}
      issues={LETTERS}
    />
  );
}
