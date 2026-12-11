/**
 * What a codec or backup format throws when it can't read a text, with a message for the user
 * saying what is wrong. Anything else a reader throws is a bug and is let through.
 */
export class DocumentError extends Error {
  override readonly name: string = "DocumentError";
}
