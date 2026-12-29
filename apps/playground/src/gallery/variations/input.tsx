"use client";

import { Input, type InputProps } from "@kilnui/react/porcelain";
import { AtSign, Mail } from "lucide-react";
import type { ThemeDemos } from "../../demos";
import { Explorer } from "./Explorer";
import type { Treatment } from "./sample";

const icons = { AtSign, Mail };
const choices = [
  { name: "Outlined", props: { type: "email", placeholder: "you@example.com" } },
  { name: "Filled", props: { type: "email", variant: "filled", leadingIcon: "Mail", placeholder: "you@example.com" } },
  { name: "Compact", props: { type: "email", size: "sm", leadingIcon: "AtSign", placeholder: "you@example.com" } },
  { name: "With a hint", props: { type: "email", size: "lg", placeholder: "you@example.com", hint: "We’ll send a sign-in link here." } },
  { name: "Clearable", props: { type: "email", defaultValue: "sam@example.com", clearable: true, leadingIcon: "Mail" } },
  { name: "Company address", props: { type: "text", placeholder: "Your name", suffix: "@example.com", variant: "filled" } },
  { name: "Verified", props: { type: "email", validation: "success", readOnly: true, defaultValue: "sam@example.com" } },
  { name: "Large field", props: { type: "email", variant: "filled", size: "xl", placeholder: "you@example.com", leadingIcon: "AtSign" } },
] satisfies Treatment<InputProps, keyof typeof icons>[];

export default function InputVariations({ theme }: { theme: ThemeDemos }) {
  return <Explorer theme={theme} component={Input} name="Input" defaultLabel="Work email" choices={choices} icons={icons} labelProp="label" />;
}
