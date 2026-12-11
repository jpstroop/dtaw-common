import type { Question } from "./question";

/** The name of a design not yet saved. */
export const UNTITLED = "Untitled";

/** Whether the open design is kept as it stands: saved, being saved, or not saved. */
export type SaveStatus = "saved" | "saving" | "notSaved";

/** Everything known about the open design. */
export interface OpenState {
  /** Whether the design to start from has been opened. */
  readonly ready: boolean;
  /** The open design's id, or undefined while it is untitled. */
  readonly id: string | undefined;
  /** The open design's name, {@link UNTITLED} while it is untitled. */
  readonly name: string;
  /** The open design's document text as last saved, or as opened. */
  readonly saved: string;
  /** The open design's document text now. */
  readonly current: string;
  /** Whether autosave is on. */
  readonly autosave: boolean;
  /** How many saves are under way. */
  readonly writing: number;
  /** Whether autosave is waiting for changes to pause. */
  readonly waiting: boolean;
  /** What went wrong last, while it stands. */
  readonly problem: string | undefined;
  /** The question waiting for the user's answer. */
  readonly question: Question | undefined;
}

/** A change to what is known about the open design. */
export type OpenAction =
  | {
      readonly type: "opened";
      readonly id: string | undefined;
      readonly name: string;
      readonly text: string;
    }
  | { readonly type: "ready" }
  | { readonly type: "changed"; readonly text: string }
  | { readonly type: "saved"; readonly id: string; readonly name: string; readonly text: string }
  | { readonly type: "renamed"; readonly name: string }
  | { readonly type: "writing"; readonly by: 1 | -1 }
  | { readonly type: "waiting"; readonly waiting: boolean }
  | { readonly type: "autosave"; readonly on: boolean }
  | { readonly type: "problem"; readonly problem: string | undefined }
  | { readonly type: "asked"; readonly question: Question | undefined };

/** An untitled design with this text, before anything has been opened. */
export function initialState(text: string, autosave: boolean): OpenState {
  return {
    ready: false,
    id: undefined,
    name: UNTITLED,
    saved: text,
    current: text,
    autosave,
    writing: 0,
    waiting: false,
    problem: undefined,
    question: undefined,
  };
}

/** Applies a change to what is known about the open design. */
export function openReducer(state: OpenState, action: OpenAction): OpenState {
  switch (action.type) {
    case "opened":
      return {
        ...state,
        id: action.id,
        name: action.name,
        saved: action.text,
        current: action.text,
        waiting: false,
      };
    case "ready":
      return { ...state, ready: true };
    case "changed":
      return { ...state, current: action.text };
    case "saved":
      return { ...state, id: action.id, name: action.name, saved: action.text, problem: undefined };
    case "renamed":
      return { ...state, name: action.name };
    case "writing":
      return { ...state, writing: state.writing + action.by };
    case "waiting":
      return { ...state, waiting: action.waiting };
    case "autosave":
      return { ...state, autosave: action.on };
    case "problem":
      return { ...state, problem: action.problem };
    case "asked":
      return { ...state, question: action.question };
  }
}

/** Whether the open design has changed since it was saved or opened. */
export function unsaved(state: OpenState): boolean {
  return state.current !== state.saved;
}

/** Whether the open design is kept as it stands; an untitled design is never saved. */
export function saveStatus(state: OpenState): SaveStatus {
  if (state.writing > 0 || state.waiting) return "saving";
  return state.id === undefined || unsaved(state) ? "notSaved" : "saved";
}

/** The open design as an app shows it. */
export interface DesignView {
  /** Whether the design to start from has been opened. */
  readonly ready: boolean;
  /** The open design's id, or undefined while it is untitled. */
  readonly id: string | undefined;
  /** The open design's name, "Untitled" while it is untitled. */
  readonly name: string;
  /** Whether the open design has changed since it was saved or opened. */
  readonly unsaved: boolean;
  /** Whether the open design is kept as it stands: saved, being saved, or not saved. */
  readonly status: SaveStatus;
  /** What went wrong last, while it stands. */
  readonly problem: string | undefined;
  /** Whether autosave is on. */
  readonly autosave: boolean;
  /** The question waiting for the user's answer. */
  readonly question: Question | undefined;
}

/** What an app shows of the open design, from what is known about it. */
export function designView(state: OpenState): DesignView {
  return {
    ready: state.ready,
    id: state.id,
    name: state.name,
    unsaved: unsaved(state),
    status: saveStatus(state),
    problem: state.problem,
    autosave: state.autosave,
    question: state.question,
  };
}
