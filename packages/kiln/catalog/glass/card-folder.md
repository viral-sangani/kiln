# Card folder

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A payment card in a sleeve that lifts out when pressed, with an eye button to show the full number and code.

```tsx
import { CardFolder } from "@kilnui/react/glass";
```

Search words: credit card, wallet, payment card, card details, reveal, debit card.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { CardFolder, IconButton } from "@kilnui/react/glass";
import { EllipsisVertical } from "lucide-react";

/* Card folder: a payment card in its sleeve. Press it to lift the card out; the eye shows the number. */
function cardFace(hue: number) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1586 1000">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.34 0.07 ${hue})"/><stop offset="1" stop-color="oklch(0.2 0.04 ${hue + 50})"/></linearGradient></defs>` +
    `<rect width="1586" height="1000" fill="url(#g)"/><circle cx="1380" cy="-60" r="520" fill="oklch(1 0 0 / 0.07)"/>` +
    `<rect x="120" y="330" width="190" height="150" rx="28" fill="oklch(0.84 0.08 85)"/>` +
    `<path d="M120 385H310M120 425H310M215 330V480" stroke="oklch(0.62 0.08 75)" stroke-width="8"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export default function CardFolderDemo() {
  return (
    <CardFolder
      title="Travel card"
      cardNumber="4242 4242 4242 4242"
      expiry="08/29"
      cvv="123"
      card={<img src={cardFace(260)} alt="" className="size-full object-cover" />}
      // The card face is always dark, so the action uses the Dark tokens.
      action={
        <IconButton aria-label="Travel card actions" variant="ghost" shape="circle" className="dark">
          <EllipsisVertical />
        </IconButton>
      }
    />
  );
}
```

## API

### CardFolder

A payment card tucked into a sleeve. Press it and the card lifts out as the sleeve folds into its seam; the eye
button on the sleeve shows or hides the full number and security code.

`CardFolder(props: CardFolderProps)`. Defaults: `defaultOpen = false`, `defaultDetailsVisible = false`, `disabled = false`, `cardClassName = ""`, `className = ""`.

```ts
export interface CardFolderProps extends NativeDiv {
  /** The card's name, on the sleeve and in its label, e.g. "Travel card". */
  title: string;
  /** The full card number. Anything but digits is dropped, and only the last four show until revealed. */
  cardNumber: string;
  /** The expiry printed on the sleeve, e.g. "08/29". */
  expiry: string;
  /** The security code, hidden until revealed. */
  cvv: string;
  /** The card face that lifts out of the sleeve, e.g. a styled <div> or an <img>. */
  card: ReactNode;
  /** Whether the card is lifted out. Controlled. */
  open?: boolean;
  /** Whether the card starts lifted out, uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the card lifts out or drops back in. */
  onOpenChange?: (open: boolean) => void;
  /** Whether the number and code are showing. Controlled. */
  detailsVisible?: boolean;
  /** Whether the number and code start showing, uncontrolled. */
  defaultDetailsVisible?: boolean;
  /** Called when the number and code are shown or hidden. */
  onDetailsVisibleChange?: (visible: boolean) => void;
  /** A control over the card's top-right corner that rises with it, e.g. a menu button. Style it for your card face. */
  action?: ReactNode;
  /** Every word the folder writes itself, e.g. `{ expiry: "Expire", show: "Afficher les détails" }`. */
  labels?: Partial<CardFolderLabels>;
  /** Names the card button, e.g. "Travel card, ending in 4242". Defaults to the title, last four and expiry. */
  label?: string;
  /** Blocks lifting the card and revealing its details, and dims it. */
  disabled?: boolean;
  /** Classes for the box around the card face, e.g. a different radius. */
  cardClassName?: string;
  /** The root <div>. */
  ref?: Ref<HTMLDivElement>;
}
```

### Also exported

```ts
/** The folder's own words, in English. */
const cardFolderLabels: CardFolderLabels = {
  show: "Show card details",
  hide: "Hide card details",
  number: "Card number {number}",
  numberEnding: "Card number ending in {last}",
  card: "{title}, ending in {last}, expires {expiry}",
  expiry: "Expiry",
  cvv: "CVV",
  cvvValue: "CVV {cvv}",
  cvvHidden: "CVV hidden",
}
```

### Types

```ts
/** Every word CardFolder writes itself. `{name}` slots are filled in. */
export interface CardFolderLabels {
  /** "Show card details": the eye button. */
  show: string;
  /** "Hide card details": the eye button while the details show. */
  hide: string;
  /** "Card number {number}": the spoken number once revealed. */
  number: string;
  /** "Card number ending in {last}": the spoken number while masked. */
  numberEnding: string;
  /** "{title}, ending in {last}, expires {expiry}": the card button's name when it has no `label`. */
  card: string;
  /** "Expiry": over the expiry date. */
  expiry: string;
  /** "CVV": over the security code. */
  cvv: string;
  /** "CVV {cvv}": the spoken security code once revealed. */
  cvvValue: string;
  /** "CVV hidden": the spoken security code while masked. */
  cvvHidden: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/card-folder. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/card-folder.tsx`.
