/** A stylesheet, read once: `for(html)` gives the part of it that page can use. */
export function pageCss(css: string): { for(html: string): string };
