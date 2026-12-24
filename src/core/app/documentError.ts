/**
 * What a codec or backup format throws when it can't read a text, with a message for the user
 * saying what is wrong. Anything else a reader throws is a bug and is let through. An app can
 * extend it to hold more, such as the field at fault; the user is shown `message`.
 */
export class DocumentError extends Error {
  override readonly name: string = "DocumentError";
}
