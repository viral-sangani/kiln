/* The same scene as Kiln's search-input demo, built from the UI Stacks original. */
import { SearchInput } from "../components/text-entry/search-input";
import { useEffect, useRef, useState } from "react";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const ARTICLES = [
  "Refund a card payment",
  "Refunds on annual plans",
  "Export invoices to CSV",
  "Change your billing email",
  "Add a teammate to your workspace",
  "Turn on two-step verification",
  "Download a past receipt",
  "Cancel or pause a subscription",
];

export default function SearchInputDemo() {
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Every word has to appear in the title; a trailing "s" is dropped so "invoices" finds "invoice".
  const words = searched === null ? [] : searched.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = ARTICLES.filter((a) => words.every((w) => a.toLowerCase().includes(w.replace(/s$/, ""))));

  return (
    <div className="flex w-full max-w-[360px] flex-col gap-3">
      <SearchInput
        aria-label="Search help articles"
        placeholder="Search help articles"
        defaultRecent={["refund", "export invoices", "billing email"]}
        loading={loading}
        onSearch={(q) => {
          setLoading(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            setLoading(false);
            setSearched(q);
          }, 600);
        }}
      />
      <p role="status" className="text-[13px] text-fg-muted">
        {searched === null ? "Press Enter to search, or pick a recent search." : `${count(hits.length, "article", "articles")} for “${searched}”`}
      </p>
      {hits.length > 0 && searched !== null && (
        <ul className="flex flex-col gap-1">
          {hits.slice(0, 3).map((a) => (
            <li key={a} className="text-[14px] text-fg">
              {a}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
