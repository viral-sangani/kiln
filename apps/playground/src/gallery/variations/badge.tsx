"use client";

import { Badge, type BadgeProps } from "@kilnui/react/porcelain";
import { CircleCheck, Radio } from "lucide-react";
import type { ThemeDemos } from "../../demos";
import { Explorer } from "./Explorer";
import type { Treatment } from "./sample";

const icons = { CircleCheck, Radio };
const choices = [
  { name: "Live dot", props: { tone: "success", dot: true, pulse: true } },
  { name: "Outlined", props: { variant: "outline", dot: true } },
  { name: "Broadcast", props: { tone: "accent", size: "lg", icon: "Radio" } },
  { name: "Solid", props: { variant: "solid", size: "lg" } },
  { name: "Compact", props: { size: "sm" } },
  { name: "Confirmed", props: { tone: "success", variant: "outline", statusIcon: true } },
  { name: "Featured", props: { variant: "solid", tone: "accent", dot: true } },
  { name: "Verified", props: { variant: "solid", tone: "success", size: "lg", icon: "CircleCheck" } },
] satisfies Treatment<BadgeProps, keyof typeof icons>[];

export default function BadgeVariations({ theme }: { theme: ThemeDemos }) {
  return <Explorer theme={theme} component={Badge} name="Badge" defaultLabel="Active" choices={choices} icons={icons} />;
}
