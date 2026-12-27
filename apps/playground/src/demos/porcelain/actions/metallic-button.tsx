import { MetallicButton } from "@kiln/ui/porcelain";
import { Sparkles } from "lucide-react";

export default function MetallicButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <MetallicButton size="lg" leadingIcon={<Sparkles />}>
        Upgrade to Pro
      </MetallicButton>
      <MetallicButton shape="rounded">Request access</MetallicButton>
    </div>
  );
}
