import { PromptCache } from "@kilnui/react/porcelain/blocks";

export default function PromptCacheExample() {
  return (
    <PromptCache
      headingLevel={3}
      period="December, month to date"
      savedOnReads={1_512.2}
      writeCost={227.7}
      previousNet={1_088.4}
      comparison="vs November"
      requests={{ total: 67_900, cached: 48_210 }}
      inputTokens={{ total: 2_210_000_000, cached: 1_904_000_000, written: 214_000_000 }}
      daily={[31, 38, 36, 44, 47, 42, 51, 55, 49, 58]}
    />
  );
}
