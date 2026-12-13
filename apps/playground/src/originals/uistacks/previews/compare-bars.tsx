/* The same scene as Kiln's compare-bars demo, built from the UI Stacks original. */
import { CompareBars } from "../components/charts/compare-bars";

// Today is Thu, Dec 10 2026: this week has four days in, last week is complete.
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CompareBarsExample() {
  return (
    <CompareBars
      title="Card spending"
      labels={WEEKDAYS}
      compare
      describe={({ count, length, complete }) => (complete ? `spent · ${length} days` : `spent so far · ${count} of ${length} days`)}
      periods={[
        {
          id: "this-week",
          label: "This week",
          range: "Dec 7 – 13",
          values: [84.2, 126.75, 48.1, 212.4, null, null, null],
          days: ["Mon, Dec 7", "Tue, Dec 8", "Wed, Dec 9", "Thu, Dec 10", "Fri, Dec 11", "Sat, Dec 12", "Sun, Dec 13"],
        },
        {
          id: "last-week",
          label: "Last week",
          range: "Nov 30 – Dec 6",
          values: [92.35, 64.8, 151.2, 73.95, 188.6, 240.15, 57.3],
          days: ["Mon, Nov 30", "Tue, Dec 1", "Wed, Dec 2", "Thu, Dec 3", "Fri, Dec 4", "Sat, Dec 5", "Sun, Dec 6"],
        },
      ]}
    />
  );
}
