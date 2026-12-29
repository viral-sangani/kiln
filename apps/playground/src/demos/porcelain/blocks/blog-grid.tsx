import { Button } from "@kilnui/react/porcelain";
import { BlogGrid, type BlogGridPost } from "@kilnui/react/porcelain/blocks";
import { Compass, Layers, PenLine, Rss, Ruler, Sparkles, Timer, Users, type LucideIcon } from "lucide-react";

/** Cover art made from theme surfaces, standing in for a photo. */
function BlogCover({ icon: Icon, pattern }: { icon: LucideIcon; pattern: "rings" | "tiles" | "bars" }) {
  return (
    <div aria-hidden className="relative grid size-full place-items-center overflow-hidden bg-tint">
      {pattern === "rings" &&
        [88, 64, 40].map((size) => <span key={size} className="absolute rounded-full border border-rail-strong" style={{ width: `${size}%`, aspectRatio: "1" }} />)}
      {pattern === "tiles" && (
        <span className="absolute inset-[12%] grid grid-cols-6 gap-2 opacity-70">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className={`rounded-mini ${i % 5 === 1 ? "bg-rail-strong" : "bg-rail"}`} />
          ))}
        </span>
      )}
      {pattern === "bars" && (
        <span className="absolute inset-x-[14%] bottom-0 flex h-3/4 items-end gap-2">
          {[38, 62, 48, 80, 56, 92, 70].map((h, i) => (
            <span key={i} className="flex-1 rounded-t-mini bg-rail" style={{ height: `${h}%` }} />
          ))}
        </span>
      )}
      <span className="relative grid size-14 place-items-center rounded-full bg-panel text-ink-muted shadow-resting">
        <Icon size={22} strokeWidth={1.5} />
      </span>
    </div>
  );
}

const BG_POSTS: BlogGridPost[] = [
  {
    id: "tokens-after-rebrand",
    featured: true,
    title: "What our tokens looked like after the rebrand",
    excerpt: "We changed every colour in the product in one afternoon. Here is the naming that made it possible, and the three places it still broke.",
    category: "Design",
    date: "2026-11-04",
    readTime: 7,
    author: { name: "Noor Haddad" },
    cover: <BlogCover icon={Layers} pattern="rings" />,
    body: (
      <>
        <p>The rebrand brief arrived on a Monday: a warmer neutral, a new accent and softer corners everywhere. By Thursday it was live.</p>
        <p>That only worked because nothing in the product named a colour. Buttons asked for the accent, cards for a panel, and text for ink.</p>
      </>
    ),
  },
  {
    id: "offline-sync",
    title: "Merging edits from two phones that were offline",
    excerpt: "Entry-level merges beat last-write-wins for time sheets. How we decide which change survives.",
    category: "Engineering",
    date: "2026-10-28",
    readTime: 9,
    author: { name: "Tomás Rivera" },
    cover: <BlogCover icon={Timer} pattern="bars" />,
  },
  {
    id: "approvals-interviews",
    title: "Twelve interviews about approving time sheets",
    excerpt: "Leads don't want another dashboard. They want Friday afternoon back.",
    category: "Product",
    date: "2026-10-15",
    readTime: 6,
    author: { name: "Grace Okafor" },
    cover: <BlogCover icon={Users} pattern="tiles" />,
  },
  {
    id: "type-scale",
    title: "A type scale that still reads at 12 px",
    excerpt: "Why our smallest size has more letter spacing than the rest, and where we refuse to go smaller.",
    category: "Design",
    date: "2026-10-02",
    readTime: 5,
    author: { name: "Noor Haddad" },
    cover: <BlogCover icon={Ruler} pattern="tiles" />,
  },
  {
    id: "frankfurt-region",
    title: "Opening the Frankfurt region",
    excerpt: "Workspaces can now keep every hour, report and backup inside the EU.",
    category: "Company",
    date: "2026-09-21",
    readTime: 3,
    author: { name: "Lena Fischer" },
    cover: <BlogCover icon={Compass} pattern="rings" />,
  },
  {
    id: "idle-detection",
    title: "Idle detection without spying",
    excerpt: "We ask about the gap instead of guessing. Nothing about your screen leaves your device.",
    category: "Engineering",
    date: "2026-09-09",
    readTime: 8,
    author: { name: "Tomás Rivera" },
    cover: <BlogCover icon={Sparkles} pattern="bars" />,
  },
  {
    id: "writing-changelog",
    title: "How we write the changelog",
    excerpt: "One sentence for what changed, one for why you'd care, and never the word \"various\".",
    category: "Product",
    date: "2026-08-26",
    readTime: 4,
    author: { name: "Grace Okafor" },
    cover: <BlogCover icon={PenLine} pattern="tiles" />,
  },
  {
    id: "four-day-week",
    title: "A year of four-day weeks",
    excerpt: "What we stopped doing, what we automated, and the meeting we miss.",
    category: "Company",
    date: "2026-08-12",
    readTime: 6,
    author: { name: "Lena Fischer" },
    cover: <BlogCover icon={Timer} pattern="rings" />,
  },
];

export default function BlogGridExample() {
  return (
    <BlogGrid
      className="kiln-glass-panel rounded-panel"
      posts={BG_POSTS}
      description="Notes from the team behind Hourglass on design, engineering and running a small company."
      action={
        <Button size="sm" variant="secondary" leadingIcon={<Rss size={16} strokeWidth={1.75} />}>
          Subscribe
        </Button>
      }
    />
  );
}
