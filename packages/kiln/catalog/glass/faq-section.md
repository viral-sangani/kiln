# FAQ section

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A frequently asked questions section as an accordion, a list split into topics, or a searchable list that highlights matches.

```tsx
import { FaqSection } from "@kilnui/react/glass/blocks";
```

Search words: FAQ, frequently asked questions, help center, questions and answers, accordion, support page, knowledge base.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
"use client";

import { SegmentedControl } from "@kilnui/react/glass";
import { FaqSection, type FaqSectionItem, type FaqSectionVariant } from "@kilnui/react/glass/blocks";
import { useState } from "react";

const FAQ_ITEMS: FaqSectionItem[] = [
  { category: "Billing", question: "Is there a free plan?", answer: "Yes. Solo is free for one person with up to three active projects, and it never expires." },
  { category: "Billing", question: "Can I change plans later?", answer: "Any time. Upgrades apply at once and are prorated; downgrades take effect at the end of the billing period." },
  { category: "Billing", question: "Do you offer discounts for nonprofits?", answer: "Registered nonprofits and schools get 50% off Team. Write to us from your organisation's address to apply." },
  { category: "Tracking", question: "Can I log time without a timer?", answer: "Yes. Type a duration such as 1h 30m into any day, or drag across the week view to fill a block." },
  { category: "Tracking", question: "What happens if I forget to stop the timer?", answer: "After ten idle minutes Hourglass asks whether to keep, trim or discard the time, so a lunch break never ends up on an invoice." },
  { category: "Tracking", question: "Does it work offline?", answer: "The desktop and phone apps record offline and sync when you reconnect. Edits made on two devices are merged entry by entry." },
  { category: "Teams", question: "How do approvals work?", answer: "A lead reviews each person's week, adds notes and approves it. Approved weeks are locked, so invoices always match." },
  { category: "Teams", question: "Can clients see our time?", answer: "Only if you share a project report. Each report is a read-only link you can revoke whenever you like." },
  { category: "Security", question: "Where is our data stored?", answer: "In the EU (Frankfurt) or the US (Oregon), chosen when you create the workspace. Backups stay in the same region." },
  { category: "Security", question: "Do you support single sign-on?", answer: "Team and Studio support SAML and OpenID Connect, with automatic provisioning through SCIM." },
];

const FAQ_LAYOUTS = [
  { value: "accordion", label: "Accordion" },
  { value: "columns", label: "Topics" },
  { value: "search", label: "Search" },
];

export default function FaqSectionDemo() {
  const [variant, setVariant] = useState<FaqSectionVariant>("accordion");
  return (
    <div className="grid w-full gap-4">
      <SegmentedControl aria-label="FAQ layout" size="sm" options={FAQ_LAYOUTS} value={variant} onValueChange={(next) => setVariant(next as FaqSectionVariant)} className="justify-self-center" />
      <FaqSection
        variant={variant}
        items={FAQ_ITEMS}
        description="Everything about plans, tracking and keeping your team's hours safe."
        contact={{ label: "Can't find your answer?", description: "Write to support and a person replies by the next working day.", href: "#support" }}
      />
    </div>
  );
}
```

## API

### FaqSection

A frequently asked questions section in three layouts: one centred accordion; a topic rail beside that topic's
questions; or a searchable list that filters and highlights as you type, showing the matching words of a closed
answer under its question. Answers open on a height spring while the plus turns into a close mark; arrow keys move
between questions. An optional card at the end points to a person.

`FaqSection(props: FaqSectionProps)`. Defaults: `variant = "accordion"`, `title = "Frequently asked questions"`, `headingLevel = 2`, `multiple = false`, `defaultQuery = ""`, `searchPlaceholder = "Search questions"`, `className = ""`.

```ts
export interface FaqSectionProps extends Omit<ComponentProps<"section">, "title" | "children" | "defaultValue" | "onChange"> {
  /** The questions, in order: `[{ question: "Is there a free plan?", answer: "Yes…", category: "Billing" }]`. */
  items: FaqSectionItem[];
  /** "accordion" is one centred list; "columns" puts a topic rail beside that topic's questions; "search" filters and
   *  highlights as you type. Default "accordion". */
  variant?: FaqSectionVariant;
  /** The heading (default "Frequently asked questions"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "Everything you need to know before you start." */
  description?: ReactNode;
  /** One action under the heading, e.g. a "Browse the guides" link button. */
  action?: ReactNode;
  /** Level of the heading (default 2); each question is one level below. */
  headingLevel?: HeadingLevel;
  /** Lets several answers stay open at once (default false: opening one closes the other). */
  multiple?: boolean;
  /** The open questions, by id, when you control them, e.g. ["refunds"]. */
  value?: string[];
  /** The questions open at first when uncontrolled (default the first one). */
  defaultValue?: string[];
  /** Called with the open ids whenever a question opens or closes. */
  onValueChange?: (value: string[]) => void;
  /** The topic shown in the columns variant, when you control it, e.g. "Billing". */
  category?: string;
  /** The topic shown at first when uncontrolled (default the first topic). */
  defaultCategory?: string;
  /** Called with the topic a person picks. */
  onCategoryChange?: (category: string) => void;
  /** The search text in the search variant, when you control it. */
  query?: string;
  /** The search text at first when uncontrolled, e.g. from the address bar. */
  defaultQuery?: string;
  /** Called with the text on every keystroke. */
  onQueryChange?: (query: string) => void;
  /** The search field's placeholder (default "Search questions"). */
  searchPlaceholder?: string;
  /** A card at the end for questions the list doesn't answer. Leave it out to hide it. */
  contact?: FaqSectionContact;
  /** Replaces the words the section writes itself, e.g. `{ general: "Allgemein" }`. */
  labels?: Partial<FaqSectionLabels>;
  className?: string;
}
```

### Types

```ts
export type FaqSectionVariant = "accordion" | "columns" | "search";

/** One question and its answer. */
export interface FaqSectionItem {
  /** Stable id for the open state, e.g. "refunds". Defaults to the question. */
  id?: string;
  /** e.g. "Can I change plans later?" */
  question: string;
  /** The answer as plain text, e.g. "Yes. Upgrades apply at once…". Search matches it and highlights it. */
  answer: string;
  /** A rich answer shown in place of `answer`, e.g. with a link: `<>See <a href="/billing">Billing</a>.</>`. Search
   *  still reads `answer`. */
  content?: ReactNode;
  /** The topic it is filed under in the columns variant, e.g. "Billing". Default "General". */
  category?: string;
}

/** The way to reach a person, at the end of the section. */
export interface FaqSectionContact {
  /** e.g. "Can't find your answer?" */
  label: string;
  /** e.g. "Write to support and a person replies by the next working day." */
  description?: string;
  /** Makes the card a link, e.g. "/support". */
  href?: string;
  /** Called when the card is pressed, e.g. to open a chat. */
  onClick?: () => void;
}

/** Every word the section writes itself, for translation. */
export interface FaqSectionLabels {
  /** The topic of a question without a `category`: "General". */
  general: string;
  /** Names the topic rail in the columns variant: "Question topics". */
  topics: string;
  /** Names the search field: "Search questions". */
  search: string;
  /** The count while searching: "3 answers". */
  answers: (count: number) => string;
  /** The count otherwise: "12 questions". */
  questions: (count: number) => string;
  /** When nothing matches: "No answers mention “{query}”". */
  noAnswers: string;
  /** Under it: "Try another word, or ask us directly.". */
  noAnswersHint: string;
  /** Empties the search: "Clear search". */
  clearSearch: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/faq-section. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/faq-section.tsx`.
