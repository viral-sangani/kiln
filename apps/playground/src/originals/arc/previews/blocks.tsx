/*
 * Arc previews: page blocks. Most render the block's own showcase export (the `*Block` component Arc ships, which is
 * the preview on Arc's site), so the comparison shows Arc's real layout and motion. Their sample people, brands and
 * photos were swapped for invented ones by vendor.mjs. The FAQ takes Kiln's own copy instead, because Arc's sample
 * answers describe Arc itself.
 */
import { BlogGridBlock } from "../vendor/registry/blocks/blog-grid/blog-grid";
import { ChangelogFeed } from "../vendor/registry/blocks/changelog-feed/changelog-feed";
import { ComparisonTableBlock } from "../vendor/registry/blocks/comparison-table/comparison-table";
import { ContactSectionBlock } from "../vendor/registry/blocks/contact-section/contact-section";
import { CtaSectionBlock } from "../vendor/registry/blocks/cta-section/cta-section";
import { EmptyStates } from "../vendor/registry/blocks/empty-states/empty-states";
import { FaqSection } from "../vendor/registry/blocks/faq-section/faq-section";
import { HeroSectionBlock } from "../vendor/registry/blocks/hero-section/hero-section";
import { LoginCentered } from "../vendor/registry/blocks/login-centered/login-centered";
import { LogoMarquee } from "../vendor/registry/blocks/logo-marquee/logo-marquee";
import { NewsletterSignupBlock } from "../vendor/registry/blocks/newsletter-signup/newsletter-signup";
import { PageHeader } from "../vendor/registry/blocks/page-header/page-header";
import { PlanComparison } from "../vendor/registry/blocks/plan-comparison/plan-comparison";
import { SignIn } from "../vendor/registry/blocks/sign-in/sign-in";
import { SignupForm } from "../vendor/registry/blocks/signup-form/signup-form";
import { SiteFooterBlock } from "../vendor/registry/blocks/site-footer/site-footer";
import { SiteHeaderBlock } from "../vendor/registry/blocks/site-header/site-header";
import { StatsBandBlock } from "../vendor/registry/blocks/stats-band/stats-band";

const FAQ = [
  { question: "Can I change plans later?", answer: "Yes. Upgrades apply at once and are prorated; downgrades apply at the end of the billing period.", category: "Billing" },
  { question: "Do you offer refunds?", answer: "Within 14 days of any charge, no questions asked. Write to support and we refund the full amount.", category: "Billing" },
  { question: "Where is my data stored?", answer: "In the region you pick when you create the workspace: Europe, the US or Asia Pacific.", category: "Security" },
  { question: "Can I export everything?", answer: "Any time, as CSV or JSON, from Settings. Exports include comments and file history.", category: "Data" },
  { question: "Is there an API?", answer: "A REST API with webhooks for every event. Rate limits scale with your plan.", category: "Data" },
];

function FaqPreview() {
  return <FaqSection title="Questions, answered" description="Everything about plans, billing and your data." items={FAQ} contact={{ label: "Contact support", description: "We reply within a day." }} />;
}

export const blockPreviews = {
  "blog-grid": BlogGridBlock,
  "changelog-feed": () => <ChangelogFeed />,
  "comparison-table": ComparisonTableBlock,
  "contact-section": () => <ContactSectionBlock />,
  "cta-section": CtaSectionBlock,
  "empty-scenes": EmptyStates,
  "faq-section": FaqPreview,
  "hero-section": () => <HeroSectionBlock />,
  marquee: () => <div style={{ width: "100%" }}><LogoMarquee /></div>,
  "newsletter-signup": NewsletterSignupBlock,
  "page-header": PageHeader,
  "plan-comparison": PlanComparison,
  "sign-in-steps": () => <SignIn />,
  "passkey-login": () => <LoginCentered />,
  "sign-up-card": () => <SignupForm />,
  "site-footer": () => <SiteFooterBlock />,
  "site-header": () => <SiteHeaderBlock />,
  "stats-band": () => <div style={{ width: "100%" }}><StatsBandBlock /></div>,
};

import { scoped } from "../wrap";

/** The previews above, each in an ArcScope. arc.tsx loads this module the first time one of them is shown. */
export const previews = scoped(blockPreviews);
