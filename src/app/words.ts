/** What an app calls the documents it saves, as in "design" and "designs". */
export interface Words {
  readonly singular: string;
  readonly plural: string;
}

/** The locale of the package's copy, which is American English, for the lists and times in it. */
export const COPY_LOCALE = "en-US";
