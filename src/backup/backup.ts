import type { BackupEntry } from "../app/designApp";
import type { DocumentCodec } from "../app/designApp";
import { DocumentError } from "../app/documentError";
import { COPY_LOCALE } from "../app/words";
import type { Words } from "../app/words";
import { attempt } from "../attempt";
import { uniqueName } from "../names/uniqueName";
import type { DesignStore } from "../store/designStore";
import { savedTime } from "../store/savedTime";
import type { StoredDesign } from "../store/designStore";
import { StoreError } from "../store/storeError";

/** A saved design that can't be read, so the designs can't be backed up. */
export class BackupError extends StoreError {
  override readonly name: string = "BackupError";
}

/** The names of the designs a restore added and of those it skipped as already saved. */
export interface RestoreReport {
  readonly added: ReadonlyArray<string>;
  readonly skipped: ReadonlyArray<string>;
}

const NAMED_UP_TO = 3;

const NAME_LIST = new Intl.ListFormat(COPY_LOCALE, { style: "long", type: "conjunction" });

async function everySaved(store: DesignStore): Promise<ReadonlyArray<StoredDesign>> {
  const records = await store.list();
  return Promise.all(records.map((record) => store.load(record.id)));
}

/** The name a backup is saved under, from the app's namespace. */
export function backupFileName(namespace: string): string {
  return `${namespace}-backup.json`;
}

/**
 * Every saved design as a backup entry, the most recently saved first. Throws a
 * {@link BackupError} naming a saved design that can't be read.
 */
export async function backupEntries<D>(
  store: DesignStore,
  codec: DocumentCodec<D>,
): Promise<ReadonlyArray<BackupEntry<D>>> {
  return (await everySaved(store)).map(({ name, saved, text }) => {
    const document = attempt(() => codec.parse(text), DocumentError);
    if (document instanceof DocumentError) {
      throw new BackupError(`Could not back up: “${name}” can’t be read: ${document.message}`);
    }
    return { name, saved, document };
  });
}

/**
 * Saves each design of a backup, keeping when it was saved, or saving it now when that time can't
 * be read, and skips one with the same name and
 * document as a design already saved. A design whose name is taken by a different one gets a
 * number after its name.
 */
export async function restoreEntries<D>(
  store: DesignStore,
  codec: DocumentCodec<D>,
  entries: ReadonlyArray<BackupEntry<D>>,
): Promise<RestoreReport> {
  const everything = await everySaved(store);
  const saved = new Map<string, Set<string>>();
  const note = (name: string, text: string): void => {
    const texts = saved.get(name);
    if (texts === undefined) saved.set(name, new Set([text]));
    else texts.add(text);
  };
  for (const { name, text } of everything) note(name, text);
  const taken: Array<{ readonly name: string }> = [...everything];
  const added: Array<string> = [];
  const skipped: Array<string> = [];
  for (const { name, saved: when, document } of entries) {
    const text = codec.serialize(document);
    if (saved.get(name)?.has(text) === true) {
      skipped.push(name);
      continue;
    }
    const unique = uniqueName(name, taken);
    await store.save({ name: unique, text, saved: savedTime(when) });
    note(unique, text);
    taken.push({ name: unique });
    added.push(unique);
  }
  return { added, skipped };
}

/**
 * What a restore did, in a sentence or two in the app's words, naming the designs added and
 * skipped, or only counting them when there are more than three.
 */
export function restoreMessage({ added, skipped }: RestoreReport, words: Words): string {
  const count = (list: ReadonlyArray<string>): string =>
    `${list.length} ${list.length === 1 ? words.singular : words.plural}`;
  const names = (list: ReadonlyArray<string>): string =>
    NAME_LIST.format(list.map((name) => `“${name}”`));
  if (added.length === 0 && skipped.length === 0) return `The file holds no ${words.plural}.`;
  const addedText =
    added.length > NAMED_UP_TO
      ? `Added ${count(added)}.`
      : `Added ${count(added)}: ${names(added)}.`;
  const skippedText =
    skipped.length > NAMED_UP_TO
      ? `Skipped ${skipped.length} already saved.`
      : `Skipped ${count(skipped)} already saved: ${names(skipped)}.`;
  return [
    added.length === 0 ? `No ${words.plural} added.` : addedText,
    ...(skipped.length === 0 ? [] : [skippedText]),
  ].join(" ");
}
