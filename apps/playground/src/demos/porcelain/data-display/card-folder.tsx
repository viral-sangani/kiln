import { CardFolder, IconButton } from "@kilnui/react/porcelain";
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
