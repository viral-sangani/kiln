"use client";

import { Badge, Button, Input, type BadgeProps, type ButtonProps, type InputProps } from "@kilnui/react/porcelain";
import {
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  Compass,
  Download,
  FileDown,
  Mail,
  MapPin,
  MoveRight,
  Search,
  Sparkle,
} from "lucide-react";

export const pieces = ["Button", "Badge", "Input"] as const;
export type Piece = (typeof pieces)[number];
export type Treatment = { label: string; choice: number };
export type Elements = Record<Piece, Treatment>;
export type Design = {
  project: string;
  combined?: boolean;
  mix?: { id: string; from: number }[];
  primary: number;
  secondary: number;
  theme: string;
  elements: Elements;
};

type Style<P> = [string, P];
const button: Style<ButtonProps>[] = [
  ["Ink", { size: "sm" }],
  ["Arrow", { size: "sm", trailingIcon: <ArrowRight /> }],
  ["Raised", { variant: "secondary", shape: "rounded", size: "sm", leadingIcon: <Download /> }],
  ["Signal", { size: "sm", className: "bg-none! bg-signal-ink", trailingIcon: <ArrowUpRight /> }],
  ["Metal", { variant: "metallic", leadingIcon: <Sparkle /> }],
  ["Outline", { variant: "outline", size: "sm", className: "ring-1 ring-ink" }],
  ["Compact", { size: "xs", shape: "rounded", leadingIcon: <FileDown /> }],
  ["Text", { size: "sm", variant: "ghost", trailingIcon: <MoveRight />, className: "underline underline-offset-4" }],
];
const badge: Style<BadgeProps>[] = [
  ["Dot", { tone: "success", dot: true }],
  ["Quiet", { variant: "outline" }],
  ["Marked", { tone: "accent", icon: <Sparkle /> }],
  ["Solid", { variant: "solid" }],
  ["Compact", { size: "sm" }],
  ["Verified", { tone: "success", icon: <CircleCheck />, variant: "outline" }],
  ["Featured", { tone: "accent", variant: "solid", dot: true }],
  ["Minimal", { tone: "accent", size: "sm" }],
];
const input: Style<InputProps>[] = [
  ["Search", { leadingIcon: <Search />, size: "sm" }],
  ["Plain", { size: "sm" }],
  ["Filled", { variant: "filled", leadingIcon: <Search /> }],
  ["Clearable", { clearable: true, defaultValue: "North" }],
  ["Contact", { leadingIcon: <Mail /> }],
  ["Location", { variant: "filled", leadingIcon: <MapPin />, size: "sm" }],
  ["Large", { leadingIcon: <Compass />, size: "lg" }],
  ["Shortcut", { variant: "filled", size: "sm", suffix: "/" }],
];

export function labels(piece: Piece) {
  return { Button: button, Badge: badge, Input: input }[piece].map(([label]) => label);
}

export function Element({
  kind,
  elements,
  onPress,
  filter,
  setFilter,
}: {
  kind: Piece;
  elements: Elements;
  onPress?: () => void;
  filter?: string;
  setFilter?: (s: string) => void;
}) {
  const { label, choice } = elements[kind];
  if (kind === "Button")
    return (
      <Button {...button[choice][1]} onClick={onPress}>
        <span className="truncate">{label}</span>
      </Button>
    );
  if (kind === "Badge")
    return (
      <Badge {...badge[choice][1]}>
        <span className="truncate">{label}</span>
      </Badge>
    );
  const { defaultValue, ...props } = input[choice][1];
  return (
    <Input
      {...props}
      className="w-full min-w-0"
      placeholder={label}
      aria-label={label}
      {...(filter === undefined ? { defaultValue } : { value: filter, onValueChange: setFilter })}
    />
  );
}
