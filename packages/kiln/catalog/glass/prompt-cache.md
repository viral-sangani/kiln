# Prompt cache

Liquid Glass theme · Blocks · block · original Kiln work

This month's net savings from prompt caching, the requests and input tokens it served, and the reads and writes behind it.

```tsx
import { PromptCache } from "@kiln/ui/glass/blocks";
```

Search words: LLM costs, token usage, prompt caching, AI spend, savings, cache hit rate.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kiln/ui/glass";
import { PromptCache } from "@kiln/ui/glass/blocks";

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
```

## API

### PromptCache

`PromptCache(props: PromptCacheProps)`. Defaults: `comparison = "vs last month"`, `currency = "USD"`, `locale = "en-US"`, `title = "Prompt cache"`, `headingLevel = 2`, `className = ""`.

```ts
export interface PromptCacheProps extends Omit<ComponentProps<"section">, "action" | "title">, PanelStateProps {
  /** Saved by reading prompts from the cache instead of sending them in full, in `currency`. */
  savedOnReads: number;
  /** The extra spent writing prompts into the cache, in `currency`. */
  writeCost: number;
  /** Requests in the period, and how many read from the cache. */
  requests: { total: number; cached: number };
  /** Input tokens in the period, how many came from the cache, and how many were written to it. */
  inputTokens: { total: number; cached: number; written: number };
  /** Last period's net savings, for the change. */
  previousNet?: number;
  /** Muted text after the change, e.g. "vs November". */
  comparison?: string;
  /** Net savings per day, for the trend line. */
  daily?: number[];
  /** e.g. "December". */
  period?: ReactNode;
  currency?: string;
  locale?: string;
  title?: ReactNode;
  action?: ReactNode;
  headingLevel?: HeadingLevel;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/blocks/prompt-cache. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/blocks/prompt-cache.tsx`.
