import { ProjectFolder, type ProjectFolderPreview } from "@kilnui/react/porcelain";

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
