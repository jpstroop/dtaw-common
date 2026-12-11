/** An answer to unsaved changes about to be lost: save them first, lose them, or stop. */
export type UnsavedAnswer = "save" | "discard" | "cancel";

/** An answer to a name already taken: replace the design that has it, number this one, or stop. */
export type TakenAnswer = "replace" | "keep" | "cancel";

/** What a name is being given for. */
export type NamePurpose = "new" | "saveAs" | "rename";

/** The open design has unsaved changes that the next step would lose. */
export interface UnsavedQuestion {
  readonly kind: "unsaved";
  /** The open design's name. */
  readonly name: string;
  /** Gives the user's answer; an answer to a question no longer asked is ignored. */
  readonly answer: (reply: UnsavedAnswer) => void;
}

/** Another design already has the name asked for. */
export interface TakenQuestion {
  readonly kind: "taken";
  /** What the name is being given for. */
  readonly purpose: NamePurpose;
  /** The name asked for. */
  readonly name: string;
  /** The name that keeping both would give. */
  readonly kept: string;
  /** Gives the user's answer; an answer to a question no longer asked is ignored. */
  readonly answer: (reply: TakenAnswer) => void;
}

/** An untitled design is to be saved and needs a name; undefined stops. */
export interface NameQuestion {
  readonly kind: "name";
  /** The name to offer. */
  readonly name: string;
  /** Gives the name the user chose, or undefined to stop; ignored once no longer asked. */
  readonly answer: (name: string | undefined) => void;
}

/** A question for the user, waiting for its answer. */
export type Question = UnsavedQuestion | TakenQuestion | NameQuestion;
