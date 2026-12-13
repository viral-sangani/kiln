/* The same scene as Kiln's newsletter-signup demo, built from the UI Stacks original.
 * Left out, as the original has no equivalent: the tray of past issues. */
import { NewsletterSignup } from "../components/marketing/newsletter-signup";

/** Stands in for a network call: resolves after `ms`. Nothing is sent anywhere. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function NewsletterSignupExample() {
  return (
    <NewsletterSignup
      title="Get the Kiln changelog by email"
      description="New components, fixes and upgrade notes, once a month."
      onSubscribe={() => wait(900)}
    />
  );
}
