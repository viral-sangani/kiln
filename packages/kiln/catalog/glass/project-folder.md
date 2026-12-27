# Project folder

Liquid Glass theme · Data display · component · ported from beUI (MIT)

A folder whose files fan out on hover and fly into an overlay showing them all when pressed.

```tsx
import { ProjectFolder } from "@kilnui/react/glass";
```

Search words: folder, files, file preview, directory, project card, stack.

## Example

```tsx
// Liquid Glass: render <GlassSurfaces> once, around your whole app. import { GlassSurfaces } from "@kilnui/react/glass";
import { ProjectFolder, type ProjectFolderPreview } from "@kilnui/react/glass";

/* Pictures for the media demos, drawn in SVG as data URIs instead of photos: a sky, a sun and three ridges. */
function landscape(sky: number, land: number, width = 1200, height = 800, grey = false) {
  const tone = (l: number, c: number, h: number) => `oklch(${l} ${grey ? 0 : c} ${h})`;
  const ridge = (y: number, rise: number, shift: number) =>
    `M0 ${y} C ${width * (0.2 + shift)} ${y - rise} ${width * (0.4 + shift)} ${y + rise * 0.6} ${width * 0.6} ${y - rise * 0.3} S ${width * 0.9} ${y - rise} ${width} ${y} V ${height} H 0 Z`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone(0.78, 0.09, sky)}"/><stop offset="1" stop-color="${tone(0.94, 0.05, sky + 40)}"/></linearGradient></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#sky)"/>` +
    `<circle cx="${width * 0.7}" cy="${height * 0.32}" r="${Math.min(width, height) * 0.08}" fill="${tone(0.97, 0.06, 85)}"/>` +
    `<path d="${ridge(height * 0.58, height * 0.12, 0)}" fill="${tone(0.66, 0.08, land)}"/>` +
    `<path d="${ridge(height * 0.7, height * 0.1, 0.08)}" fill="${tone(0.5, 0.08, land + 15)}"/>` +
    `<path d="${ridge(height * 0.82, height * 0.08, -0.06)}" fill="${tone(0.36, 0.06, land + 30)}"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* Project folder: a design folder whose files fan out on hover and open into an overlay. */
const BRAND_FILES: ProjectFolderPreview[] = [
  { id: "f1", content: <img src={landscape(250, 160, 600, 800)} alt="Poster, blue" className="size-full object-cover" /> },
  { id: "f2", content: <img src={landscape(30, 70, 600, 800)} alt="Poster, amber" className="size-full object-cover" /> },
  { id: "f3", content: <img src={landscape(200, 120, 600, 800)} alt="Poster, green" className="size-full object-cover" /> },
  { id: "f4", content: <img src={landscape(300, 210, 600, 800)} alt="Poster, violet" className="size-full object-cover" /> },
  { id: "f5", content: <img src={landscape(80, 140, 600, 800)} alt="Poster, olive" className="size-full object-cover" /> },
];

export default function ProjectFolderDemo() {
  return <ProjectFolder title="Brand refresh" description="Edited 2 days ago" previews={BRAND_FILES} count={24} />;
}
```

## API

### ProjectFolder

A folder of files. Hover or focus it and the lid tips forward as the cards inside fan out; press it and the cards
fly into an overlay that shows them all, and fly back in when it closes.

`ProjectFolder(props: ProjectFolderProps)`. Defaults: `previews = []`, `count = previews.length`, `itemLabel = "file"`, `defaultOpen = false`, `defaultExpanded = false`, `disabled = false`, `className = ""`.

```ts
export interface ProjectFolderProps extends NativeButton {
  /** The folder's name, on its front and as the overlay's heading, e.g. "Brand refresh". */
  title: string;
  /** Text beside the count, e.g. "Edited 2 days ago". */
  description?: ReactNode;
  /** Cards that fan out of the folder and fill the overlay. The first five show. */
  previews?: ProjectFolderPreview[];
  /** The number in the count, e.g. 24 when the folder holds more files than it previews. Defaults to the previews. */
  count?: number;
  /** The singular noun counted, e.g. "image". */
  itemLabel?: string;
  /** Its plural, e.g. "images". Defaults to `itemLabel` with an s. */
  itemLabelPlural?: string;
  /** Whether the lid is tipped and the cards fanned out. Controlled. */
  open?: boolean;
  /** Whether the lid starts tipped, uncontrolled. */
  defaultOpen?: boolean;
  /** Called as hover, focus or the overlay tip the lid open or shut. */
  onOpenChange?: (open: boolean) => void;
  /** Whether the overlay with every card is showing. Controlled. */
  expanded?: boolean;
  /** Whether the overlay shows at first, uncontrolled. */
  defaultExpanded?: boolean;
  /** Called when the overlay opens or closes, e.g. to load full-size files. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Names the overlay's close button, e.g. "Close Brand refresh". Defaults to `labels.close`. */
  closeLabel?: string;
  /** Every word the folder writes itself, e.g. `{ close: "Fermer {title}", count: "{count} {noun}" }`. */
  labels?: Partial<ProjectFolderLabels>;
  /** The folder's <button>. */
  ref?: Ref<HTMLButtonElement>;
}
```

### Types

```ts
export interface ProjectFolderPreview {
  /** Unique key; it carries the card from the folder to the overlay. */
  id: string;
  /** What the card shows, e.g. an <img> with alt text, or a file thumbnail. */
  content: ReactNode;
}

/** Every word ProjectFolder writes itself. `{name}` slots are filled in. */
export interface ProjectFolderLabels {
  /** "Close {title}": the overlay's close button. */
  close: string;
  /** "{count} {noun}": the count under the folder, with `itemLabel` or its plural. */
  count: string;
}
```

Live demo: https://kiln.sidemaxx.ing/glass/data-display/project-folder. Source in the Kiln repo: `packages/kiln/src/themes/porcelain/components/data-display/project-folder.tsx`.
