import { Avatar } from "@kiln/ui/porcelain";
import { ExpandableTabs, type ExpandableTabsItem } from "@kiln/ui/porcelain";
import { Bell, Home, Search, User } from "lucide-react";

/* Expandable tabs: a bottom bar whose tab opens a panel above it, morphing out of the bar. */
const PHONE_TABS: ExpandableTabsItem[] = [
  {
    id: "home",
    label: "Home",
    icon: <Home />,
    content: (
      <div className="w-64">
        <p className="text-body font-medium text-ink">Good morning</p>
        <p className="mt-1 text-label text-ink-muted">3 meetings today, the first at 10:30.</p>
      </div>
    ),
  },
  {
    id: "search",
    label: "Search",
    icon: <Search />,
    content: (
      <div className="w-64">
        <p className="text-caption font-medium text-ink-muted">Recent</p>
        <ul className="mt-2 flex flex-col gap-1.5 text-body text-ink">
          <li>Quarterly report</li>
          <li>Team offsite</li>
          <li>Logo files</li>
        </ul>
      </div>
    ),
  },
  {
    id: "alerts",
    label: "Alerts",
    icon: <Bell />,
    content: (
      <div className="w-72">
        <p className="text-body text-ink">
          <span className="font-medium">Omar</span> <span className="text-ink-muted">assigned you Fix the sign-up form.</span>
        </p>
        <p className="mt-2 text-body text-ink">
          <span className="font-medium">Build 512</span> <span className="text-ink-muted">passed on main.</span>
        </p>
      </div>
    ),
  },
  {
    id: "profile",
    label: "Profile",
    icon: <User />,
    content: (
      <div className="flex w-60 items-center gap-3">
        <Avatar name="Jamie Rivera" size="md" />
        <div>
          <p className="text-body font-medium text-ink">Jamie Rivera</p>
          <p className="text-label text-ink-muted">Product design</p>
        </div>
      </div>
    ),
  },
];

export default function ExpandableTabsDemo() {
  return (
    <div className="flex min-h-72 w-full items-end justify-center">
      <ExpandableTabs aria-label="App sections" items={PHONE_TABS} />
    </div>
  );
}
