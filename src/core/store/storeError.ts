/** A store that couldn't do what was asked, with a message for the user. */
export class StoreError extends Error {
  override readonly name: string = "StoreError";
}
