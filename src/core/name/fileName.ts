const ACCENTS = /[̀-ͯ]/g;

/**
 * The name a design's file is saved under: the design's name in lowercase letters, digits and
 * hyphens, as in `blanket-chest.json`, or `fallback` when nothing of the name is left.
 */
export function designFileName(name: string, fallback: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(ACCENTS, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug === "" ? fallback : slug}.json`;
}
