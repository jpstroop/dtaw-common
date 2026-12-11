import type { JSX } from "react";
import { useCallback } from "react";
import { useEffect } from "react";
import { useReducer } from "react";
import { COPY_LOCALE } from "../app/words";
import type { DesignStorage } from "../hook/useDesignStorage";
import type { DesignRecord } from "../store/designStore";
import { savedTime } from "../store/savedTime";
import { DeleteDialog } from "./DeleteDialog";
import { FilePicker } from "./FilePicker";
import { unreadable } from "./FilePicker";
import { Modal } from "./Modal";

interface Listing {
  /** The saved designs, or undefined until they are listed. */
  readonly records: ReadonlyArray<DesignRecord> | undefined;
  /** The design a Delete asks about. */
  readonly deleting: DesignRecord | undefined;
  readonly note: string | undefined;
}

type ListingAction =
  | { readonly type: "listed"; readonly records: ReadonlyArray<DesignRecord> }
  | { readonly type: "deleting"; readonly record: DesignRecord | undefined }
  | { readonly type: "note"; readonly note: string };

const UNLISTED: Listing = { records: undefined, deleting: undefined, note: undefined };

function listingReducer(state: Listing, action: ListingAction): Listing {
  switch (action.type) {
    case "listed":
      return { ...state, records: action.records };
    case "deleting":
      return { ...state, deleting: action.record };
    case "note":
      return { ...state, note: action.note };
  }
}

const SAVED_AT = new Intl.DateTimeFormat(COPY_LOCALE, { dateStyle: "medium", timeStyle: "short" });

/**
 * Lists the saved designs, the most recently saved first with when each was saved, if that can be
 * read, to open, download or delete one; opens a design file; and backs up every saved design or
 * restores a backup. Close or Escape calls `onClose`, as opening a design does.
 */
export function OpenDialog<D>({
  storage,
  onClose,
}: {
  readonly storage: DesignStorage<D>;
  readonly onClose: () => void;
}): JSX.Element {
  const [{ records, deleting, note }, dispatch] = useReducer(listingReducer, UNLISTED);
  const { words, id, problem, list } = storage;
  const refresh = useCallback(async (): Promise<void> => {
    const listed = await list();
    if (listed !== undefined) dispatch({ type: "listed", records: listed });
  }, [list]);
  const cantRead = (fileName: string): void => {
    dispatch({ type: "note", note: unreadable(fileName) });
  };
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return (
    <Modal className="dtaw-open-dialog" title={`Open ${words.singular}`} onCancel={onClose}>
      {problem !== undefined && (
        <p className="dtaw-problem" role="alert">
          {problem}
        </p>
      )}
      {records?.length === 0 && <p className="dtaw-empty">No saved {words.plural} yet.</p>}
      {records !== undefined && records.length > 0 && (
        <ul className="dtaw-saved-list" aria-label={`Saved ${words.plural}`}>
          {records.map((record) => {
            const open = record.id === id;
            const saved = savedTime(record.saved);
            return (
              <li
                key={record.id}
                className="dtaw-saved-item"
                aria-current={open ? "true" : undefined}
              >
                <span className="dtaw-saved-name">{record.name}</span>
                {saved !== undefined && (
                  <time className="dtaw-saved-time" dateTime={saved}>
                    Saved {SAVED_AT.format(new Date(saved))}
                  </time>
                )}
                <button
                  type="button"
                  className="dtaw-button"
                  aria-label={`Open “${record.name}”`}
                  disabled={open}
                  onClick={() => {
                    onClose();
                    void storage.open(record.id);
                  }}
                >
                  {open ? "Opened" : "Open"}
                </button>
                <button
                  type="button"
                  className="dtaw-button"
                  aria-label={`Download “${record.name}”`}
                  title={`Save this ${words.singular} as a file to keep or share`}
                  onClick={() => {
                    void storage.download(record.id);
                  }}
                >
                  Download
                </button>
                <button
                  type="button"
                  className="dtaw-button"
                  aria-label={`Delete “${record.name}”`}
                  onClick={() => {
                    dispatch({ type: "deleting", record });
                  }}
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="dtaw-dialog-buttons">
        <FilePicker
          label="Open file…"
          onText={(text, fileName) => {
            onClose();
            void storage.openFile(text, fileName);
          }}
          onUnreadable={cantRead}
        />
        <button
          type="button"
          className="dtaw-button"
          title={`Save every saved ${words.singular} in one file`}
          disabled={records === undefined || records.length === 0}
          onClick={() => {
            void storage.backUp();
          }}
        >
          Back up
        </button>
        <FilePicker
          label="Restore…"
          onText={(text, fileName) => {
            void storage.restore(text, fileName).then(async (message) => {
              if (message !== undefined) dispatch({ type: "note", note: message });
              await refresh();
            });
          }}
          onUnreadable={cantRead}
        />
        <button type="button" className="dtaw-button" onClick={onClose}>
          Close
        </button>
      </div>
      {note !== undefined && (
        <p className="dtaw-note" role="status">
          {note}
        </p>
      )}
      {deleting !== undefined && (
        <DeleteDialog
          words={words}
          name={deleting.name}
          onDelete={() => {
            dispatch({ type: "deleting", record: undefined });
            void storage.remove(deleting.id).then(refresh);
          }}
          onCancel={() => {
            dispatch({ type: "deleting", record: undefined });
          }}
        />
      )}
    </Modal>
  );
}
