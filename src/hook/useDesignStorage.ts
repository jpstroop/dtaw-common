import { useEffect } from "react";
import { useMemo } from "react";
import { useRef } from "react";
import { useState } from "react";
import { useSyncExternalStore } from "react";
import type { DesignApp } from "../app/designApp";
import type { Words } from "../app/words";
import type { BackupActions } from "../backup/backupActions";
import { backupActions } from "../backup/backupActions";
import type { FileTarget } from "../files/fileTarget";
import { downloadTarget } from "../files/fileTarget";
import type { DesignActions } from "../open/designActions";
import { designActions } from "../open/designActions";
import { openDesign } from "../open/openDesign";
import type { SaveStatus } from "../open/openState";
import { saveStatus } from "../open/openState";
import { unsaved } from "../open/openState";
import type { Question } from "../open/question";
import type { Preferences } from "../preferences/preferences";
import { browserPreferences } from "../preferences/preferences";
import { localStorageArea } from "../store/browserStorage";
import { browserStore } from "../store/browserStore";
import type { DesignStore } from "../store/designStore";
import { useLeaveWarning } from "./useLeaveWarning";

/** What {@link useDesignStorage} needs: the app, its document, and where designs are kept. */
export interface DesignStorageOptions<D> {
  readonly app: DesignApp<D>;
  /** The app's document as it is now. */
  readonly document: D;
  /** Shows a document in the app. */
  readonly setDocument: (document: D) => void;
  /** Where designs are saved; the browser's local storage when left out. */
  readonly store?: DesignStore | undefined;
  /** Where preferences are kept; the browser's local storage when left out. */
  readonly preferences?: Preferences | undefined;
  /** Where backups are saved; downloaded when left out. */
  readonly target?: FileTarget | undefined;
}

/**
 * The open design as the app shows it, and what can be done with designs whose documents are of
 * type `D`.
 */
export interface DesignStorage<D> extends Omit<DesignActions<D>, "start">, BackupActions {
  /** What the app calls its designs. */
  readonly words: Words;
  /** Whether the design to start from has been opened. */
  readonly ready: boolean;
  /** The open design's id, or undefined while it is untitled. */
  readonly id: string | undefined;
  /** The open design's name, "Untitled" while it is untitled. */
  readonly name: string;
  /** Whether the open design has changed since it was saved or opened. */
  readonly unsaved: boolean;
  readonly status: SaveStatus;
  /** What went wrong last, while it stands. */
  readonly problem: string | undefined;
  readonly autosave: boolean;
  /** The question waiting for the user's answer. */
  readonly question: Question | undefined;
}

/**
 * Keeps the app's document as the open design: reopens the design open on the last visit, or the
 * app's defaults untitled; follows each change, saving it when autosave is on; and saves any
 * change waiting when the page is hidden. While there are unsaved changes, leaving the page brings
 * up the browser's warning.
 */
export function useDesignStorage<D>({
  app,
  document,
  setDocument,
  store,
  preferences,
  target,
}: DesignStorageOptions<D>): DesignStorage<D> {
  const shown = useRef(setDocument);
  useEffect(() => {
    shown.current = setDocument;
  }, [setDocument]);
  const [{ design, actions, backups }] = useState(() => {
    const opened = openDesign({
      app,
      store: store ?? browserStore(localStorageArea, app),
      preferences: preferences ?? browserPreferences(localStorageArea, app),
      show: (next) => {
        shown.current(next);
      },
    });
    const acting = designActions(opened);
    return {
      design: opened,
      actions: acting,
      backups: backupActions(opened, acting, target ?? downloadTarget),
    };
  });
  const state = useSyncExternalStore(design.subscribe, design.state);
  const started = useRef(false);
  useLeaveWarning(unsaved(state));

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void actions.start();
  }, [actions]);

  useEffect(() => {
    design.change(document);
  }, [design, document]);

  useEffect(() => {
    const flush = (): void => {
      void design.flush();
    };
    window.addEventListener("pagehide", flush);
    return (): void => {
      window.removeEventListener("pagehide", flush);
    };
  }, [design]);

  return useMemo(
    () => ({
      words: app.words,
      ready: state.ready,
      id: state.id,
      name: state.name,
      unsaved: unsaved(state),
      status: saveStatus(state),
      problem: state.problem,
      autosave: state.autosave,
      question: state.question,
      guard: actions.guard,
      create: actions.create,
      open: actions.open,
      save: actions.save,
      saveAs: actions.saveAs,
      rename: actions.rename,
      remove: actions.remove,
      setAutosave: actions.setAutosave,
      list: actions.list,
      openFile: actions.openFile,
      download: backups.download,
      backUp: backups.backUp,
      restore: backups.restore,
    }),
    [app.words, state, actions, backups],
  );
}
