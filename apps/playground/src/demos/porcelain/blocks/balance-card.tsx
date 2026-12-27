"use client";

import { BalanceCard, type BalanceCardCategory } from "@kilnui/react/porcelain/blocks";

/* Balance card: a household's money across three kinds of account, month by month through 2026. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ACCOUNTS: BalanceCardCategory[] = [
  { label: "Checking", values: [4200, 3800, 5100, 4600, 3900, 4400, 5200, 4800, 4100, 4700, 5300, 4900] },
  { label: "Savings", values: [12000, 12400, 12900, 13300, 13800, 14100, 14600, 15200, 15600, 16100, 16500, 17200] },
  { label: "Investments", values: [8400, 8900, 8600, 9300, 9800, 9500, 10400, 11000, 10700, 11500, 12100, 12800] },
];

export default function BalanceCardExample() {
  return <BalanceCard headingLevel={3} description="All accounts, 2026" months={MONTHS} categories={ACCOUNTS} monthLabel={(m) => `${m} 2026`} />;
}
