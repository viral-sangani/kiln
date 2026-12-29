"use client";

import { Button, type ButtonProps } from "@kilnui/react/porcelain";
import { ArrowRight, ArrowUpRight, ChevronRight, Play, Plus, Rocket, Zap } from "lucide-react";
import type { ThemeDemos } from "../../demos";
import { Explorer } from "./Explorer";
import type { Treatment } from "./sample";

const icons = { ArrowRight, ArrowUpRight, ChevronRight, Play, Plus, Rocket, Zap };
const choices = [
  { name: "Classic pill", props: { size: "lg" } },
  { name: "Next step", props: { shape: "rounded", trailingIcon: "ArrowRight" } },
  { name: "Outlined", props: { variant: "outline", leadingIcon: "Plus" } },
  { name: "Metallic", props: { variant: "metallic", size: "lg", leadingIcon: "Zap" } },
  { name: "Compact", props: { variant: "secondary", size: "sm", shape: "rounded", leadingIcon: "Play" } },
  { name: "Launch", props: { size: "xl", leadingIcon: "Rocket", ripple: true, className: "bg-none! bg-signal-ink" } },
  { name: "Full width", props: { variant: "secondary", size: "lg", shape: "rounded", trailingIcon: "ChevronRight", className: "w-full" } },
  { name: "Text link", props: { variant: "ghost", trailingIcon: "ArrowUpRight", className: "underline underline-offset-4" } },
] satisfies Treatment<ButtonProps, keyof typeof icons>[];

export default function ButtonVariations({ theme }: { theme: ThemeDemos }) {
  return <Explorer theme={theme} component={Button} name="Button" defaultLabel="Start free" choices={choices} icons={icons} />;
}
