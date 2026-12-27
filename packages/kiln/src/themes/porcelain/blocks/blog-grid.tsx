/*!
 * Kiln · Porcelain · Blog grid
 * Ported from Arc (https://github.com/kuratlielia/uiarc), registry/blocks/blog-grid/blog-grid.tsx @ 8302b52.
 * Copyright (c) 2026 Elia Kuratli. MIT License; the full notice is in THIRD_PARTY_NOTICES.md.
 * Changed for Kiln: tokens and utilities instead of CSS modules; Kiln's Filter chips, Pagination and Avatar; each card
 * is an article whose title holds the one link or button and stretches over the card, instead of a link wrapping a
 * heading; a post can show your own cover art instead of a photo; the reader's Back button and the card you return to
 * take focus; category and page work controlled or uncontrolled; the heading level is the caller's; the shared
 * reduced-motion hook, exits included.
 */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { FilterChips } from "../components/choice/filter-chips.js";
import { Pagination, type PaginationLabels } from "../components/navigation/pagination.js";
import { Avatar } from "../components/data-display/avatar.js";
import { useControllableState } from "../../../core/state.js";
import { useReduceMotion } from "../../../core/use-reduce-motion.js";
import { durations, easings, springs } from "../../../core/motion.js";
import { contentPage } from "../../../core/content-blocks.js";
import { fillLabel } from "../../../core/controls.js";
import type { HeadingLevel } from "./parts.js";
import { useMergedRefs } from "../../../core/refs.js";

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

const DEFAULT_LABELS: BlogGridLabels = {
  readTime: "{minutes} min read",
  allPosts: "All posts",
  filterByCategory: "Filter by category",
  all: "All",
  noPosts: (category) => `No posts in ${category ?? "this list"} yet.`,
  posts: "posts",
  pages: "Blog pages",
};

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

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page";

/** Springs its height when the page or category changes, so the pager below glides instead of jumping. Other
 *  resizes (a late font, a narrower window) apply at once. */
function AutoHeight({ changeKey, reduce, children }: { changeKey: string; reduce: boolean; children: ReactNode }) {
  const clip = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const height = useMotionValue<number | "auto">("auto");
  const lastKey = useRef(changeKey);
  const armedUntil = useRef(0);
  useLayoutEffect(() => {
    if (lastKey.current === changeKey) return;
    lastKey.current = changeKey;
    armedUntil.current = performance.now() + 900;
  }, [changeKey]);
  useEffect(() => {
    const outer = clip.current;
    const inner = content.current;
    if (!outer || !inner || typeof ResizeObserver === "undefined") return;
    let controls: ReturnType<typeof animate> | undefined;
    const observer = new ResizeObserver(() => {
      const next = inner.offsetHeight;
      controls?.stop();
      if (!next || reduce || height.get() === "auto" || performance.now() > armedUntil.current) {
        height.jump(next || "auto");
        outer.style.overflow = "";
        return;
      }
      // It clips only while it moves, so focus rings and shadows show the rest of the time.
      outer.style.overflow = "hidden";
      controls = animate(height, next, { ...springs.glide, onComplete: () => void (outer.style.overflow = "") });
    });
    observer.observe(inner);
    return () => {
      observer.disconnect();
      controls?.stop();
    };
  }, [height, reduce]);
  return (
    <motion.div ref={clip} style={{ height }} className="-m-1 min-w-0 p-1">
      <div ref={content} className="grid gap-8">
        {children}
      </div>
    </motion.div>
  );
}

/**
 * A blog index for a marketing site: a heading, category filters with counts, the newest (or featured) post as a
 * large card, then a grid of cards with cover, category, date, title, excerpt, author and reading time, paged below.
 * Without `getHref` a post opens in place: its cover grows into the reader's header image, and Back returns to the
 * card it came from.
 */
export function BlogGrid({
  posts,
  categories: categoriesProp,
  category: categoryProp,
  defaultCategory = null,
  onCategoryChange,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  pageSize = 6,
  showFeatured = true,
  getHref,
  onPostOpen,
  locale = "en-US",
  labels,
  paginationLabels,
  title = "From the blog",
  description,
  action,
  headingLevel = 2,
  className = "",
  ref,
  ...rest
}: BlogGridProps) {
  const id = useId();
  const t = { ...DEFAULT_LABELS, ...labels };
  const reduce = useReduceMotion();
  const Heading = `h${headingLevel}` as "h2";
  const CardHeading = `h${Math.min(6, headingLevel + 1)}` as "h3";
  const root = useRef<HTMLElement>(null);
  const rootRefs = useMergedRefs(root, ref);
  const [category, setCategoryState] = useControllableState<string | null>(categoryProp, defaultCategory, onCategoryChange);
  const [pageState, setPageState] = useControllableState(pageProp, defaultPage, onPageChange);
  const [direction, setDirection] = useState(0);
  const [reading, setReading] = useState<BlogGridPost | null>(null);
  // The post the reader just closed: its cover morphs back into its card while the rest of the index fades in.
  const [returning, setReturning] = useState<string | null>(null);
  const lastOpened = useRef<string | null>(null);

  const categories = useMemo(() => categoriesProp ?? Array.from(new Set(posts.map((p) => p.category))), [categoriesProp, posts]);
  const counts = useMemo(() => new Map(categories.map((c) => [c, posts.filter((p) => p.category === c).length])), [categories, posts]);
  const view = contentPage(posts, { category, page: pageState, pageSize, showFeatured });
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }), [locale]);
  const formatDate = (iso: string) => dateFormat.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

  const scrollToTop = () => {
    const node = root.current;
    if (node && node.getBoundingClientRect().top < 0) node.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  const setCategory = (next: string | null) => {
    if (next === category) return;
    setDirection(0);
    setReturning(null);
    setCategoryState(next);
    setPageState(1);
  };
  const setPage = (next: number) => {
    if (next === view.page) return;
    setDirection(next > view.page ? 1 : -1);
    setReturning(null);
    setPageState(next);
    scrollToTop();
  };
  const open = (post: BlogGridPost) => {
    onPostOpen?.(post);
    if (getHref) return;
    lastOpened.current = post.id;
    setReading(post);
    scrollToTop();
  };
  const close = () => {
    setReturning(lastOpened.current);
    setReading(null);
    requestAnimationFrame(() => {
      const control = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-post]") ?? []).find((el) => el.dataset.post === lastOpened.current);
      control?.focus({ preventScroll: true });
      control?.closest("article")?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    });
  };

  /** Fades a piece in on its own, so the shared cover is never dimmed by a fading parent mid-morph. */
  const fadeIn = (on: boolean) => ({
    initial: on ? { opacity: 0 } : (false as const),
    animate: { opacity: 1 },
    transition: { duration: reduce ? 0 : durations.base, ease: easings.out },
  });
  const back = returning !== null;

  const meta = (post: BlogGridPost) => (
    <p className="flex flex-wrap items-center gap-1.5 text-caption leading-4 text-ink-muted">
      <span className="font-medium text-ink">{post.category}</span>
      <span aria-hidden>·</span>
      <time dateTime={post.date}>{formatDate(post.date)}</time>
    </p>
  );
  const byline = (post: BlogGridPost) => (
    <p className="mt-1 flex min-w-0 items-center gap-2 text-label leading-5">
      <Avatar aria-hidden size="xs" name={post.author.name} src={post.author.avatar} />
      <span className="min-w-0 truncate text-ink">{post.author.name}</span>
      <span aria-hidden className="text-ink-muted">
        ·
      </span>
      <span className="shrink-0 text-ink-muted">{fillLabel(t.readTime, { minutes: post.readTime.toLocaleString(locale) })}</span>
    </p>
  );
  const cover = (post: BlogGridPost, featured = false, inReader = false) =>
    post.image || post.cover ? (
      <motion.div
        layoutId={reduce ? undefined : `${id}-cover-${post.id}`}
        transition={springs.glide}
        {...(inReader && reduce ? fadeIn(true) : {})}
        className={`relative overflow-hidden bg-inset ${
          inReader ? "aspect-[16/9] rounded-panel-lg" : featured ? "aspect-[3/2] rounded-panel @[42rem]:aspect-[16/10] @[42rem]:rounded-panel-lg" : "aspect-[3/2] rounded-panel"
        }`}
      >
        <div className={`size-full ${inReader ? "" : "transition-transform duration-300 ease-glide group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"}`}>
          {post.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.image.src} alt={post.image.alt} loading={featured || inReader ? "eager" : "lazy"} className="block size-full object-cover" />
          ) : (
            post.cover
          )}
        </div>
      </motion.div>
    ) : null;

  const card = (post: BlogGridPost, featured = false) => {
    const href = getHref?.(post);
    const fades = returning !== null && (reduce || post.id !== returning);
    // The title's link or button stretches over the whole card, and draws its focus ring around it.
    const stretch = "text-start outline-none after:absolute after:-inset-1.5 after:rounded-nested after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-signal";
    const label = href ? (
      <a href={href} data-post={post.id} onClick={() => open(post)} className={stretch}>
        {post.title}
      </a>
    ) : (
      <button type="button" data-post={post.id} onClick={() => open(post)} className={stretch}>
        {post.title}
      </button>
    );
    return (
      <motion.article
        key={post.id}
        {...fadeIn(fades)}
        className={`group relative grid content-start gap-4 rounded-panel ${featured ? "@[42rem]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] @[42rem]:items-center @[42rem]:gap-10" : ""}`}
      >
        {cover(post, featured)}
        <div className={`grid content-start ${featured ? "gap-3" : "gap-2"}`}>
          {meta(post)}
          <CardHeading
            className={
              featured
                ? "text-balance text-heading font-medium leading-8 tracking-[-0.02em] text-ink @[42rem]:text-display-sm @[42rem]:leading-9"
                : "text-balance text-title-sm font-medium leading-6 text-ink transition-colors group-hover:text-ink-muted"
            }
          >
            {label}
          </CardHeading>
          <p className={`text-pretty text-ink-muted ${featured ? "line-clamp-3 text-body-lg leading-6" : "line-clamp-2 text-body leading-[22px]"}`}>{post.excerpt}</p>
          {byline(post)}
        </div>
      </motion.article>
    );
  };

  const pageKey = `${category ?? "all"}-${view.page}`;

  return (
    <section ref={rootRefs} aria-labelledby={`${id}-title`} className={`@container w-full min-w-0 text-ink ${className}`} {...rest}>
      <LayoutGroup id={id}>
        <div className="relative mx-auto max-w-[74rem] px-4 py-12 @[42rem]:px-6 @[42rem]:py-16">
          <AnimatePresence mode="popLayout" initial={false}>
            {reading ? (
              <motion.article
                key="reader"
                aria-labelledby={`${id}-title`}
                exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.fast, ease: easings.out } }}
                className="mx-auto grid max-w-[47.5rem] gap-8"
              >
                <motion.div {...fadeIn(true)}>
                  <button
                    type="button"
                    onClick={close}
                    autoFocus
                    className={`-ms-2 inline-flex h-9 items-center gap-1.5 rounded-full ps-2 pe-3 text-body font-medium text-ink-muted transition-colors hover:bg-tint hover:text-ink ${focusRing}`}
                  >
                    <ArrowLeft aria-hidden size={16} strokeWidth={1.75} />
                    {t.allPosts}
                  </button>
                </motion.div>
                <motion.header {...fadeIn(true)} className="grid gap-3">
                  {meta(reading)}
                  <Heading id={`${id}-title`} className="text-balance text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink @[42rem]:text-display-lg @[42rem]:leading-[44px]">
                    {reading.title}
                  </Heading>
                  {byline(reading)}
                </motion.header>
                {cover(reading, false, true)}
                <motion.div
                  initial={{ opacity: 0, y: reduce ? 0 : 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduce ? { duration: 0 } : { ...springs.glide, delay: 0.12 }}
                  className="grid gap-5 text-pretty text-body-lg leading-7 text-ink-muted @[42rem]:text-lead @[42rem]:leading-7 [&_a]:font-medium [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2 [&_p]:m-0"
                >
                  <p className="text-title-sm leading-7 text-ink @[42rem]:text-title @[42rem]:leading-8">{reading.excerpt}</p>
                  {reading.body}
                </motion.div>
              </motion.article>
            ) : (
              <motion.div key="index" exit={{ opacity: 0, transition: { duration: reduce ? 0 : durations.fast, ease: easings.out } }} className="grid gap-8">
                <motion.header {...fadeIn(back)} className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                  <div className="grid max-w-[37.5rem] gap-3">
                    <Heading id={`${id}-title`} className="text-balance text-display-sm font-medium leading-9 tracking-[-0.02em] text-ink @[42rem]:text-display @[42rem]:leading-10">
                      {title}
                    </Heading>
                    {description && <p className="text-pretty text-body-lg leading-6 text-ink-muted">{description}</p>}
                  </div>
                  {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
                </motion.header>

                {categories.length > 1 && (
                  <motion.div {...fadeIn(back)}>
                    <FilterChips
                      aria-label={t.filterByCategory}
                      all={t.all}
                      locale={locale}
                      options={categories.map((c) => ({ value: c, label: c, count: counts.get(c) }))}
                      value={category === null ? [] : [category]}
                      onValueChange={(next) => setCategory(next[0] ?? null)}
                      multiple={false}
                      allCount={posts.length}
                      clearLabel={false}
                    />
                  </motion.div>
                )}

                <AutoHeight changeKey={`${pageKey}-${view.pageCount}`} reduce={reduce}>
                  <AnimatePresence mode="wait" initial={false} custom={direction}>
                    <motion.div
                      key={pageKey}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, x: direction * 24, y: direction ? 0 : 10 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: direction * -24, transition: { duration: durations.fast, ease: easings.out } }}
                      transition={reduce ? { duration: 0 } : { ...springs.glide, opacity: { duration: durations.base } }}
                      className="grid gap-10 @[42rem]:gap-12"
                    >
                      {view.featured && view.page === 1 && card(view.featured, true)}
                      {view.posts.length > 0 && (
                        <div className="grid gap-x-6 gap-y-10 @[34rem]:grid-cols-2 @[56rem]:grid-cols-3 @[56rem]:gap-y-12">{view.posts.map((post) => card(post))}</div>
                      )}
                      {view.filtered.length === 0 && <p className="py-16 text-center text-body text-ink-muted">{t.noPosts(category)}</p>}
                    </motion.div>
                  </AnimatePresence>
                  {view.pageCount > 1 && (
                    <motion.div {...fadeIn(back)} className="border-t border-line pt-6">
                      <Pagination total={view.total} pageSize={pageSize} pageSizes={[]} page={view.page} onPageChange={setPage} itemLabel={t.posts} aria-label={t.pages} labels={paginationLabels} locale={locale} />
                    </motion.div>
                  )}
                </AutoHeight>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </LayoutGroup>
    </section>
  );
}
