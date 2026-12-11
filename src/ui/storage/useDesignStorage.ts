import { useEffect } from "react";
import { useMemo } from "react";
import { useState } from "react";
import { useSyncExternalStore } from "react";
import type { DesignApp } from "../../core/app/designApp";
import type { Words } from "../../core/app/words";
import type { BackupActions } from "../../core/backup/backupActions";
import { backupActions } from "../../core/backup/backupActions";
import type { FileTarget } from "../../core/backup/fileTarget";
import { downloadTarget } from "../file/downloadTarget";
import type { DesignActions } from "../../core/design/designActions";
import { designActions } from "../../core/design/designActions";
import { openDesign } from "../../core/design/openDesign";
import { designView } from "../../core/design/openState";
import type { DesignView } from "../../core/design/openState";
import { unsaved } from "../../core/design/openState";
import type { Preferences } from "../../core/preference/preferences";
import { browserPreferences } from "../../core/preference/preferences";
import { localStorageArea } from "./localStorageArea";
import { browserStore } from "../../core/store/browserStore";
import type { DesignStore } from "../../core/store/designStore";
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
export interface DesignStorage<D> extends DesignView, DesignActions<D>, BackupActions {
  /** What the app calls its designs. */
  readonly words: Words;
}

/**
 * What the toolbar and the Open dialog use of a design storage, whatever its document type: New
 * creates a design from the app's blank document.
 */
export interface DesignControls extends Omit<DesignStorage<unknown>, "create"> {
  readonly create: (name: string) => Promise<unknown>;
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
  const [{ design, actions, start, backups }] = useState(() => {
    const opened = openDesign({
      app,
      store: store ?? browserStore(localStorageArea, app),
      preferences: preferences ?? browserPreferences(localStorageArea, app),
    });
    const acting = designActions(opened);
    return {
      design: opened,
      ...acting,
      backups: backupActions(opened, acting.actions, target ?? downloadTarget),
    };
  });
  const state = useSyncExternalStore(design.subscribe, design.state);
  useLeaveWarning(unsaved(state));

  useEffect(() => design.onShow(setDocument), [design, setDocument]);

  useEffect(() => {
    void start();
  }, [start]);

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
    () => ({ words: app.words, ...designView(state), ...actions, ...backups }),
    [app.words, state, actions, backups],
  );
}
