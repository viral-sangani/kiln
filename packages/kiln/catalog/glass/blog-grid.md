# Blog grid

Liquid Glass theme · Blocks · block · ported from Arc (MIT)

A blog index with a featured post, category filters with counts and a paged grid of cards, where a card opens into a reader in place.

```tsx
import { BlogGrid } from "@kilnui/react/glass/blocks";
```

Search words: blog index, articles, posts grid, news page, journal, magazine layout, category filter.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { Button } from "@kilnui/react/glass";
import { BlogGrid, type BlogGridPost } from "@kilnui/react/glass/blocks";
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
```

## API

### BlogGrid

A blog index for a marketing site: a heading, category filters with counts, the newest (or featured) post as a
large card, then a grid of cards with cover, category, date, title, excerpt, author and reading time, paged below.
Without `getHref` a post opens in place: its cover grows into the reader's header image, and Back returns to the
card it came from.

`BlogGrid(props: BlogGridProps)`. Defaults: `defaultCategory = null`, `defaultPage = 1`, `pageSize = 6`, `showFeatured = true`, `locale = "en-US"`, `title = "From the blog"`, `headingLevel = 2`, `className = ""`.

```ts
export interface BlogGridProps extends Omit<ComponentProps<"section">, "title" | "children"> {
  /** The posts, in any order; the grid shows them newest first. */
  posts: BlogGridPost[];
  /** The categories in the filter, in order (default every category the posts use, in the order they first appear). */
  categories?: string[];
  /** The category shown, or null for all posts, when you control it, e.g. "Design". */
  category?: string | null;
  /** The category shown at first when uncontrolled (default null: all posts). */
  defaultCategory?: string | null;
  /** Called with the category a person picks, or null for All. */
  onCategoryChange?: (category: string | null) => void;
  /** The page, from 1, when you control it. */
  page?: number;
  /** The page shown at first when uncontrolled (default 1). */
  defaultPage?: number;
  /** Called with the page a person moves to. A new category goes back to page 1. */
  onPageChange?: (page: number) => void;
  /** Cards per page under the featured post (default 6). */
  pageSize?: number;
  /** Shows the featured post (or the newest) as a large card on page one (default true). */
  showFeatured?: boolean;
  /** A link for each post, e.g. `(post) => "/blog/" + post.id`. Cards become links and the in-place reader is off. */
  getHref?: (post: BlogGridPost) => string;
  /** Called when a post opens, from a link or the in-place reader. */
  onPostOpen?: (post: BlogGridPost) => void;
  /** BCP 47 locale for the dates and numbers (default "en-US"). */
  locale?: string;
  /** Replaces the words the grid writes itself, e.g. `{ allPosts: "Alle Beiträge" }`. */
  labels?: Partial<BlogGridLabels>;
  /** Replaces the pager's own words, e.g. `{ next: "Nächste Seite" }`. */
  paginationLabels?: Partial<PaginationLabels>;
  /** The heading (default "From the blog"). */
  title?: ReactNode;
  /** A line under the heading, e.g. "Product news, design notes and engineering deep dives." */
  description?: ReactNode;
  /** One action beside the heading, e.g. an RSS or Subscribe button. */
  action?: ReactNode;
  /** Level of the heading (default 2); each card's title is one level below. */
  headingLevel?: HeadingLevel;
  className?: string;
}
```

### Types

```ts
/** Who wrote a post. */
export interface BlogGridAuthor {
  /** e.g. "Noor Halvorsen". */
  name: string;
  /** A photo URL; without it the avatar shows the initial. */
  avatar?: string;
}

/** One post. */
export interface BlogGridPost {
  /** Stable id, e.g. "tokens-after-rebrand". */
  id: string;
  /** e.g. "What our tokens looked like after the rebrand". */
  title: string;
  /** One or two sentences under the title, e.g. "Why we removed half the colours from our interface." */
  excerpt: string;
  /** e.g. "Design". The filter lists every category the posts use. */
  category: string;
  /** ISO date, for sorting and the visible date, e.g. "2026-11-04". */
  date: string;
  /** Minutes to read, e.g. 7. */
  readTime: number;
  author: BlogGridAuthor;
  /** A photo above the card, e.g. `{ src: "/blog/quiet.jpg", alt: "A bright room with cream sofas" }`. */
  image?: { src: string; alt: string };
  /** Your own artwork in place of a photo, e.g. an illustration. It fills the same frame. */
  cover?: ReactNode;
  /** The post's text for the in-place reader, e.g. a few `<p>` elements. Not needed with `getHref`. */
  body?: ReactNode;
  /** Shows it as the large card on page one (default the newest post). */
  featured?: boolean;
}

/** Every word the grid writes itself, for translation. */
export interface BlogGridLabels {
  /** After the author: "{minutes} min read". */
  readTime: string;
  /** The reader's way back: "All posts". */
  allPosts: string;
  /** Names the category filter: "Filter by category". */
  filterByCategory: string;
  /** The filter's chip for every post: "All". */
  all: string;
  /** When a category has no posts: "No posts in Design yet."; `category` is null for all posts. */
  noPosts: (category: string | null) => string;
  /** What the pager counts: "posts". */
  posts: string;
  /** Names the pager: "Blog pages". */
  pages: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/blog-grid. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/blog-grid.tsx`.
