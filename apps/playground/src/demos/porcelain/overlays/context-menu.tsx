"use client";

import { IconButton } from "@kiln/ui/porcelain";
import { useState } from "react";
import { DropdownMenu, type DropdownMenuEntry } from "@kiln/ui/porcelain";
import { ContextMenu } from "@kiln/ui/porcelain";
import { Link2, MoreHorizontal, Star, Trash2 } from "lucide-react";
import { Apple, Mountain, Sailboat } from "lucide-react";

/* Context menu: right-click, long-press, or Shift+F10 on a photo. The same actions sit behind its "⋯" button. */
// Stand-ins for photos: a wash of colour and a glyph for each scene.
const PHOTOS = [
  { id: "harbour", title: "Harbour at dusk", scene: <Sailboat />, look: "from-ai-wash to-signal-wash text-signal-ink" },
  { id: "market", title: "Morning market", scene: <Apple />, look: "from-caution-wash to-positive-wash text-caution-ink" },
  { id: "ridge", title: "Ridge trail", scene: <Mountain />, look: "from-positive-wash to-signal-wash text-positive-ink" },
];

const PHOTO_ACTIONS: DropdownMenuEntry[] = [
  { id: "open", label: "Open" },
  { id: "favourite", label: "Add to favourites", icon: <Star /> },
  { id: "copy-link", label: "Copy link", icon: <Link2 />, shortcut: ["⌘", "L"] },
  { type: "separator" },
  { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger" },
];

export default function ContextMenuDemo() {
  const [last, setLast] = useState("");
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="text-label text-ink-muted">Right-click a photo, long-press it, or focus it and press Shift+F10.</p>
      <div className="grid grid-cols-3 gap-2">
        {PHOTOS.map((photo) => (
          <ContextMenu
            key={photo.id}
            items={PHOTO_ACTIONS}
            menuLabel={`Actions for ${photo.title}`}
            onAction={(id) => setLast(`${id} · ${photo.title}`)}
            className="relative"
          >
            <button
              type="button"
              className="flex w-full flex-col gap-1.5 rounded-control text-left outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              onClick={() => setLast(`open · ${photo.title}`)}
            >
              <span aria-hidden className={`grid aspect-[4/3] w-full place-items-center rounded-control bg-linear-to-br shadow-hairline [&_svg]:size-7 ${photo.look}`}>
                {photo.scene}
              </span>
              <span className="truncate px-0.5 text-label text-ink">{photo.title}</span>
            </button>
            {/* The same actions, in plain sight: a context menu alone is hard to discover. */}
            <DropdownMenu
              align="end"
              trigger={
                <IconButton aria-label={`More actions for ${photo.title}`} size="xs" variant="soft" className="absolute right-1.5 top-1.5">
                  <MoreHorizontal />
                </IconButton>
              }
              items={PHOTO_ACTIONS}
              onAction={(id) => setLast(`${id} · ${photo.title}`)}
            />
          </ContextMenu>
        ))}
      </div>
      <p className="text-label text-ink-muted" aria-live="polite">
        {last ? `Picked: ${last}` : "Nothing picked yet"}
      </p>
    </div>
  );
}
