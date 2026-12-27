import { Spinner, type SpinnerVariant } from "@kiln/ui/porcelain";

/* Spinner: every style, each with its own label. */
const SPINNERS: SpinnerVariant[] = ["ring", "dots", "bars", "dot-matrix", "dither", "glyphs", "morph", "comet", "scramble", "metaballs", "newton", "helix"];

export default function SpinnerDemo() {
  return (
    <div className="flex w-full flex-col gap-5">
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {SPINNERS.map((variant) => (
          <li key={variant} className="flex flex-col items-center gap-2 rounded-nested bg-inset px-2 py-3">
            <span className="grid h-10 place-items-center">
              <Spinner variant={variant} size="lg" tone="neutral" label={`Loading, ${variant} style`} />
            </span>
            <span className="text-caption text-ink-muted">{variant}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 text-body text-ink-muted">
        <Spinner size="sm" tone="accent" label="" />
        Sending your order…
      </div>
    </div>
  );
}
