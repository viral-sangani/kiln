/* The same scene as Kiln's rating demo, built from the UI Stacks original. */
import { Rating } from "../components/choice/rating";
import { useId, useState } from "react";

/* Rating: a read-only average, a compact chip, and a guest leaving their own score. */
const STAY_WORDS = ["Poor", "Fair", "Good", "Great", "Excellent"];

export default function RatingDemo() {
  const questionId = useId();
  const [stars, setStars] = useState(0);
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="truncate text-[14px] font-medium text-fg">Harbor Loft, Lisbon</p>
          <Rating readOnly value={4.6} count={2184} size="sm" aria-label="Guest rating" />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="text-[13px] text-fg-muted">Host</span>
          <Rating variant="compact" value={4.9} count={318} aria-label="Host rating" />
        </div>
      </div>
      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <p id={questionId} className="text-[14px] font-medium text-fg">
          How was your stay?
        </p>
        <Rating aria-labelledby={questionId} size="lg" step={1} labels={STAY_WORDS} value={stars} onValueChange={setStars} />
        <p aria-live="polite" className="text-[13px] text-fg-muted">
          {stars > 0 ? `Thanks! You gave Harbor Loft ${stars} out of 5.` : "Pick a star. Pick it again to clear it."}
        </p>
      </div>
    </div>
  );
}
