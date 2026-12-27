"use client";

import { Button } from "@kiln/ui/porcelain";
import { useState } from "react";
import { Select, type SelectGroup, type SelectOption } from "@kiln/ui/porcelain";
import { Cloud, Server, Zap } from "lucide-react";

/* Select: where a new project deploys, and how long its logs are kept. */
const DEPLOY_REGIONS: (SelectOption | SelectGroup)[] = [
  { value: "auto", label: "Nearest to visitors", description: "Serves from the closest of all regions", icon: <Zap /> },
  {
    label: "Americas",
    options: [
      { value: "us-east", label: "US East", description: "Virginia", icon: <Server /> },
      { value: "us-west", label: "US West", description: "Oregon", icon: <Server /> },
      { value: "sa-east", label: "South America", description: "São Paulo · waitlist only", icon: <Server />, disabled: true },
    ],
  },
  {
    label: "Europe",
    options: [
      { value: "eu-west", label: "Europe West", description: "Ireland", icon: <Cloud /> },
      { value: "eu-central", label: "Europe Central", description: "Frankfurt", icon: <Cloud /> },
    ],
  },
];

const LOG_RETENTION: SelectOption[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
];

export default function SelectDemo() {
  const [region, setRegion] = useState("eu-west");
  const [retention, setRetention] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <form
      className="flex w-full max-w-sm flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
      }}
    >
      <Select label="Region" name="region" options={DEPLOY_REGIONS} value={region} onValueChange={setRegion} hint="You can move the project later." />
      <Select
        label="Keep logs for"
        name="retention"
        size="sm"
        options={LOG_RETENTION}
        value={retention}
        onValueChange={setRetention}
        placeholder="Choose a period"
        required
        error={tried && !retention ? "Choose how long to keep logs." : undefined}
      />
      <Button type="submit" size="sm" className="self-start">
        Create project
      </Button>
    </form>
  );
}
