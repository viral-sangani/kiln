import { Badge, Collapsible, CollapsibleContent, CollapsibleIndicator, CollapsibleTrigger } from "@kilnui/react/porcelain";

/* Collapsible: a photograph's record, with the technical details folded away until a cataloguer needs them. */
const DETAILS = [
  { term: "Process", value: "Gelatin dry plate negative" },
  { term: "Size", value: "16.5 × 21.5 cm (whole plate)" },
  { term: "Condition", value: "Silver mirroring at the edges; one corner chipped" },
  { term: "Scanned", value: "4,800 ppi, 16-bit greyscale" },
  { term: "Credit", value: "Gift of the Marsh family, 1974" },
];

export default function CollapsibleDemo() {
  return (
    <article className="w-full max-w-sm rounded-panel bg-panel p-4 shadow-resting">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-label tabular-nums text-ink-muted">Plate 1912-041</p>
          <h3 className="text-body font-medium text-ink">Harbour at dawn, the herring fleet in</h3>
          <p className="mt-0.5 text-label text-ink-muted">Edith Marsh, 1912</p>
        </div>
        <Badge size="sm" tone="success">
          On view
        </Badge>
      </div>
      <Collapsible className="-mx-2 mt-3 border-t border-line-soft pt-2">
        <CollapsibleTrigger className="w-full justify-between">
          Technical details
          <CollapsibleIndicator />
        </CollapsibleTrigger>
        <CollapsibleContent contentClassName="px-2 pb-1 pt-1">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-label">
            {DETAILS.map((row) => (
              <div key={row.term} className="contents">
                <dt className="text-ink-muted">{row.term}</dt>
                <dd className="text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </CollapsibleContent>
      </Collapsible>
    </article>
  );
}
