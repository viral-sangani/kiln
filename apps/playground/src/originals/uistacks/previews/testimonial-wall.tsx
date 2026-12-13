/* The same scene as Kiln's testimonial-wall demo, built from the UI Stacks original. */
import { TestimonialWall, type WallQuote } from "../components/marketing/testimonial-wall";

// ─── Testimonial wall ───────────────────────────────────────────────────────────────────────────
// Invented people at invented companies.
const QUOTES: WallQuote[] = [
  { quote: "We replaced three in-house button sets with Kiln in a week. Nobody has asked for the old ones back.", name: "Marisol Quennell", role: "Head of design", company: "Paper Heron" },
  { quote: "Dark mode used to be a quarter-long project for us. With Kiln's tokens it took one afternoon.", name: "Tobiah Lindqvist-Okoro", role: "Frontend engineer", company: "Otterbyte" },
  { quote: "The charts read our data colours out of the box, so the dashboard finally matches the rest of the app.", name: "Ingrid Valcourt", role: "Product designer", company: "Saltglass" },
  { quote: "Reduced motion is handled in every component. That alone took weeks off our accessibility audit.", name: "Hana Rietveld-Sato", role: "Accessibility lead", company: "Kitewing" },
  { quote: "Designers name a token and engineers use the same word. Reviews got shorter overnight.", name: "Ottilie Brannagh", role: "Design systems lead", company: "Mossgrove Labs" },
  { quote: "I shipped our whole launch site on Kiln's blocks two days early, which never happens.", name: "Ruben Achterhof", role: "Founder", company: "Tinlantern" },
  { quote: "Keyboard support is not an afterthought here. Arrow keys, Home and End just work.", name: "Lior Castellane", role: "Staff engineer", company: "Bramblecode" },
  { quote: "Upgrading from 1.x took a single pull request and one coffee.", name: "Devan Ashworth-Pike", role: "CTO", company: "Quillnote" },
  { quote: "The playground is our living spec. Product managers link to it from every ticket.", name: "Amara Thistlewood", role: "Engineering manager", company: "Copperleaf Freight" },
];

export default function TestimonialWallExample() {
  return <TestimonialWall aria-label="What teams say about Kiln" quotes={QUOTES} height={380} />;
}
