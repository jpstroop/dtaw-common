import type { JSX } from "react";
import { useCallback } from "react";
import { useEffect } from "react";
import { useReducer } from "react";
import { COPY_LOCALE } from "../../core/app/words";
import type { Words } from "../../core/app/words";
import type { DesignControls } from "../storage/useDesignStorage";
import type { DesignRecord } from "../../core/store/designStore";
import { savedTime } from "../../core/store/savedTime";
import { Button } from "../control/controls";
import { Problem } from "../control/controls";
import { DeleteDialog } from "./DeleteDialog";
import { FilePicker } from "../file/FilePicker";
import { unreadable } from "../file/FilePicker";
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

function SavedItem({
  record,
  words,
  onOpen,
  onDownload,
  onDelete,
}: {
  readonly record: DesignRecord;
  readonly words: Words;
  /** Opens the design, or undefined while it is the one open. */
  readonly onOpen: (() => void) | undefined;
  readonly onDownload: () => void;
  readonly onDelete: () => void;
}): JSX.Element {
  const saved = savedTime(record.saved);
  return (
    <li className="dtaw-saved-item" aria-current={onOpen === undefined ? "true" : undefined}>
      <span className="dtaw-saved-name">{record.name}</span>
      {saved !== undefined && (
        <time className="dtaw-saved-time" dateTime={saved}>
          Saved {SAVED_AT.format(new Date(saved))}
        </time>
      )}
      <Button
        label={onOpen === undefined ? "Opened" : "Open"}
        ariaLabel={`Open “${record.name}”`}
        onClick={onOpen}
      />
      <Button
        label="Download"
        ariaLabel={`Download “${record.name}”`}
        title={`Save this ${words.singular} as a file to keep or share`}
        onClick={onDownload}
      />
      <Button label="Delete" ariaLabel={`Delete “${record.name}”`} onClick={onDelete} />
    </li>
  );
}

function SavedList({
  records,
  storage,
  onClose,
  onDelete,
}: {
  readonly records: ReadonlyArray<DesignRecord>;
  readonly storage: DesignControls;
  readonly onClose: () => void;
  readonly onDelete: (record: DesignRecord) => void;
}): JSX.Element {
  const { words, id } = storage;
  if (records.length === 0) return <p className="dtaw-empty">No saved {words.plural} yet.</p>;
  return (
    <ul className="dtaw-saved-list" aria-label={`Saved ${words.plural}`}>
      {records.map((record) => (
        <SavedItem
          key={record.id}
          record={record}
          words={words}
          onOpen={
            record.id === id
              ? undefined
              : (): void => {
                  onClose();
                  void storage.open(record.id);
                }
          }
          onDownload={() => {
            void storage.download(record.id);
          }}
          onDelete={() => {
            onDelete(record);
          }}
        />
      ))}
    </ul>
  );
}

function useListing(
  list: DesignControls["list"],
): readonly [Listing, (action: ListingAction) => void, () => Promise<void>] {
  const [listing, dispatch] = useReducer(listingReducer, UNLISTED);
  const refresh = useCallback(async (): Promise<void> => {
    const listed = await list();
    if (listed !== undefined) dispatch({ type: "listed", records: listed });
  }, [list]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return [listing, dispatch, refresh];
}

/**
 * Lists the saved designs, the most recently saved first with when each was saved, if that can be
 * read, to open, download or delete one; opens a design file; and backs up every saved design or
 * restores a backup. Close or Escape calls `onClose`, as opening a design does.
 */
export function OpenDialog({
  storage,
  onClose,
}: {
  readonly storage: DesignControls;
  readonly onClose: () => void;
}): JSX.Element {
  const [{ records, deleting, note }, dispatch, refresh] = useListing(storage.list);
  const { words, problem } = storage;
  const cantRead = (fileName: string): void => {
    dispatch({ type: "note", note: unreadable(fileName) });
  };
  return (
    <Modal className="dtaw-open-dialog" title={`Open ${words.singular}`} onCancel={onClose}>
      <Problem problem={problem} />
      {records !== undefined && (
        <SavedList
          records={records}
          storage={storage}
          onClose={onClose}
          onDelete={(record) => {
            dispatch({ type: "deleting", record });
          }}
        />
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
        <Button
          label="Back up"
          title={`Save every saved ${words.singular} in one file`}
          onClick={
            records === undefined || records.length === 0
              ? undefined
              : (): void => {
                  void storage.backUp();
                }
          }
        />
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
        <Button label="Close" onClick={onClose} />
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
