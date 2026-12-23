const ACCENTS = /[̀-ͯ]/g;

/** The media type of design files and backups. */
export const JSON_TYPE = "application/json";

/** The base of a file's name, without its extension. */
export function fileBase(fileName: string): string {
  return fileName.replace(/(.)\.[^.]*$/, "$1");
}

/** The name a backup is saved under, from the app's namespace. */
export function backupFileName(namespace: string): string {
  return `${namespace}-backup.json`;
}

/**
 * The name a design's file is saved under: the design's name in lowercase letters, digits and
 * hyphens, as in `blanket-chest.json`, or `fallback` when nothing of the name is left. The toolbar
 * downloads designs under this name, with the app's namespace as the fallback.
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
