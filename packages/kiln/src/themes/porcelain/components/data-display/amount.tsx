/*!
 * Kiln · Porcelain · Amount
 * Original Kiln work. One sum of money set large: the symbol and the cents step back so the whole figure reads first.
 */
"use client";

import { useMemo, type ComponentProps } from "react";

export type AmountSize = "md" | "lg" | "xl";

export interface AmountProps extends Omit<ComponentProps<"span">, "children"> {
  /** The sum, in the currency's main unit, e.g. 312.5 for $312.50. */
  value: number;
  /** ISO 4217 currency, e.g. "EUR" (default "USD"). */
  currency?: string;
  /** BCP 47 locale, which also decides where the symbol sits, e.g. "de-DE" for 312,50 € (default "en-US"). */
  locale?: string;
  /** 28, 48 and up to 72 px figures (default lg). The largest size adapts to a narrow query container. */
  size?: AmountSize;
  /** Leaves the cents out when they are zero, e.g. $48 rather than $48.00. Default false. */
  trimZeros?: boolean;
  /** Paints the symbol in the accent, for the one sum on screen that waits for a decision. Default false. */
  accent?: boolean;
}

const SIZES: Record<AmountSize, { figure: string; small: string }> = {
  md: { figure: "text-display-sm tracking-[-0.03em]", small: "text-body" },
  lg: { figure: "text-[3rem] tracking-tighter", small: "text-title" },
  xl: { figure: "text-[length:min(4.5rem,26cqi)] tracking-tighter", small: "text-display-sm" },
};

type Piece = { kind: "symbol" | "figure" | "cents"; text: string };

/** The formatted sum cut into runs: everything that is the symbol, the whole figure or the cents, in the locale's order. */
function piecesOf(parts: Intl.NumberFormatPart[]): Piece[] {
  const out: Piece[] = [];
  for (const part of parts) {
    const kind = part.type === "currency" || part.type === "literal" ? "symbol" : part.type === "decimal" || part.type === "fraction" ? "cents" : "figure";
    const last = out[out.length - 1];
    if (last?.kind === kind) last.text += part.value;
    else out.push({ kind, text: part.value });
  }
  return out.map((piece) => ({ ...piece, text: piece.text.trim() })).filter((piece) => piece.text);
}

/**
 * A sum of money as the headline of a card or a sheet, such as a payment to approve. The whole figure is large; the
 * symbol and the cents are small, raised and quieter. Screen readers hear the sum once, as the locale writes it.
 */
export function Amount({ value, currency = "USD", locale = "en-US", size = "lg", trimZeros = false, accent = false, className = "", ...rest }: AmountProps) {
  const money = useMemo(
    () => new Intl.NumberFormat(locale, { style: "currency", currency, ...(trimZeros && Number.isInteger(value) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}) }),
    [locale, currency, trimZeros, value],
  );
  const s = SIZES[size];
  return (
    <span {...rest} className={`inline-flex max-w-full font-semibold leading-none tabular-nums text-ink ${s.figure} ${className}`}>
      <span className="sr-only">{money.format(value)}</span>
      {/* Digits read left to right on every page. */}
      <span aria-hidden dir="ltr" className="inline-flex min-w-0 items-start">
        {piecesOf(money.formatToParts(value)).map((piece, i) =>
          piece.kind === "figure" ? (
            <span key={i} className="min-w-0 [overflow-wrap:anywhere]">{piece.text}</span>
          ) : (
            <span key={i} className={`mt-1 shrink-0 leading-none tracking-[-0.02em] ${s.small} ${i === 0 ? "me-1" : "ms-0.5"} ${piece.kind === "symbol" && accent ? "text-signal-ink" : "text-ink-muted"}`}>
              {piece.text}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
