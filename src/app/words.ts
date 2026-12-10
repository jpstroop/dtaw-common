/** What an app calls the documents it saves, as in "design" and "designs". */
export interface Words {
  readonly singular: string;
  readonly plural: string;
}

/** A word with its first letter capitalized, to start a title or a sentence. */
export function capitalized(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}
