import { useEffect } from "react";
import { useMemo } from "react";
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
import { designView } from "../open/openState";
import type { DesignView } from "../open/openState";
import { unsaved } from "../open/openState";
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
