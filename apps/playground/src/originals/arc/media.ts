/*
 * Kiln's stand-in for Arc's lib/media.ts, with the same exports. Not copied from Arc: Arc's sample people and photos
 * are not licensed for reuse (docs/arc-license-review.md), so these are invented names and generated SVG artwork.
 * vendor.mjs points vendor/lib/media.ts here.
 */

export interface MediaPerson {
  id: string;
  name: string;
  role?: string;
  src: string;
}

export interface MediaPhoto {
  id: string;
  alt: string;
  src: string;
  width: number;
  height: number;
}

const svg = (body: string, w: number, h: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`;

/** A soft two-stop gradient, seeded by the id so each face or photo keeps its own colours. */
function hues(id: string): [number, number] {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return [hash % 360, (hash >> 9) % 360];
}

function face(id: string): string {
  const [a, b] = hues(id);
  return svg(
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${a} 55% 72%)"/><stop offset="1" stop-color="hsl(${b} 50% 52%)"/></linearGradient></defs>` +
      `<rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="160" r="72" fill="hsl(${a} 40% 92% / .85)"/><path d="M64 400c18-92 74-140 136-140s118 48 136 140z" fill="hsl(${a} 40% 92% / .85)"/>`,
    400,
    400,
  );
}

function scene(id: string, width: number, height: number): string {
  const [a, b] = hues(id);
  return svg(
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${a} 45% 78%)"/><stop offset="1" stop-color="hsl(${b} 40% 46%)"/></linearGradient></defs>` +
      `<rect width="${width}" height="${height}" fill="url(#s)"/>` +
      `<path d="M0 ${height * 0.72}C${width * 0.25} ${height * 0.6} ${width * 0.5} ${height * 0.82} ${width} ${height * 0.66}V${height}H0z" fill="hsl(${b} 35% 30% / .55)"/>` +
      `<circle cx="${width * 0.72}" cy="${height * 0.28}" r="${Math.min(width, height) * 0.09}" fill="hsl(${a} 70% 94% / .9)"/>`,
    width,
    height,
  );
}

const PEOPLE = [
  ["ines-marlow", "Ines Marlow", "Product designer"],
  ["tobias-renn", "Tobias Renn", "Frontend engineer"],
  ["priya-okafor", "Priya Okafor", "Design lead"],
  ["lena-vasquez", "Lena Vasquez", "Platform engineer"],
  ["mira-castell", "Mira Castell", "Operations lead"],
  ["owen-pike", "Owen Pike", "Account executive"],
  ["noor-ellis", "Noor Ellis", "Customer success"],
  ["june-takeda", "June Takeda", "Data analyst"],
  ["rosa-ferrand", "Rosa Ferrand", "Marketing manager"],
  ["theo-banks", "Theo Banks", "Backend engineer"],
  ["sam-okoro", "Sam Okoro", "Support specialist"],
  ["dario-silva", "Dario Silva", "Mobile engineer"],
  ["felix-grant", "Felix Grant", "Sales lead"],
  ["kofi-mensah", "Kofi Mensah", "Finance partner"],
  ["ethan-vale", "Ethan Vale", "Engineering manager"],
  ["clara-wyn", "Clara Wyn", "Chief operating officer"],
] as const;

export const people = PEOPLE.map(([id, name, role]) => ({ id, name, role, src: face(id) }));

/** Photo ids Arc's blocks ask for, each drawn as a generated landscape of the right shape. */
const PHOTOS = [
  ["lounge-chair", 1280, 1600], ["table-lamp", 1600, 900], ["linen-throw", 1067, 1600], ["glass-carafe", 1280, 1600],
  ["stoneware-cups", 1067, 1600], ["stacked-bowls", 1600, 1067], ["ceramic-lamp", 1067, 1600], ["living-room", 1200, 1600],
  ["sunroom", 1600, 1067], ["home-office", 1600, 1200], ["reading-chair", 1600, 900], ["bedroom", 1067, 1600],
  ["restaurant", 1067, 1600], ["wine-bar", 1600, 1067], ["concert-hall", 1600, 1143], ["curved-facade", 1600, 1067],
  ["pool-house", 1600, 900], ["terracotta-waves", 1067, 1600], ["mountain-ridges", 1600, 1068], ["alpine-lake", 1067, 1600],
  ["coastline", 1200, 1600], ["sea-at-dusk", 1067, 1600], ["lisbon-tram", 1600, 1064], ["lisbon-bridge", 1600, 1166],
  ["lisbon-rooftops", 1280, 1600], ["salmon-dinner", 1067, 1600], ["chef-plating", 1600, 1600],
] as const;

export const photos = PHOTOS.map(([id, width, height]) => ({
  id,
  alt: `Illustration: ${id.replace(/-/g, " ")}`,
  // Drawn at a tenth of the size; the SVG scales.
  src: scene(id, Math.round(width / 10), Math.round(height / 10)),
  width,
  height,
}));

export type PersonId = (typeof PEOPLE)[number][0];
export type PhotoId = (typeof PHOTOS)[number][0];

export function person(id: PersonId): MediaPerson {
  return people.find((p) => p.id === id)!;
}

export function photo(id: PhotoId): MediaPhoto {
  return photos.find((p) => p.id === id)!;
}

export const avatar = (id: PersonId) => person(id).src;

export const portrait = (id: PersonId) => person(id).src;

export const peopleSample = (count: number) => people.slice(0, count);

function logo(name: string): string {
  const [a] = hues(name);
  const letter = (name.replace(/-color$/, "")[0] ?? "?").toUpperCase();
  return svg(
    `<rect width="48" height="48" rx="12" fill="hsl(${a} 45% 46%)"/><text x="24" y="31" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" font-weight="600" fill="#fff">${letter}</text>`,
    48,
    48,
  );
}

/**
 * Arc's blocks also point at files in Arc's public folder (/media/..., /block-logos/...), which are not vendored.
 * vendor.mjs routes those URLs through here, so they draw the generated artwork instead of a broken image.
 */
export function mediaUrl(path: string): string {
  const name = path.split("/").pop()!.replace(/\.(svg|jpg|png)$/, "");
  if (path.startsWith("/media/people/")) return face(name);
  if (path.startsWith("/media/photos/")) {
    const known = photos.find((p) => p.id === name);
    return known ? known.src : scene(name, 160, 107);
  }
  return logo(name);
}
