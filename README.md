# dtaw-common

[![CI](https://github.com/jpstroop/dtaw-common/actions/workflows/ci.yml/badge.svg)](https://github.com/jpstroop/dtaw-common/actions/workflows/ci.yml) [![Coverage](https://codecov.io/gh/jpstroop/dtaw-common/graph/badge.svg)](https://codecov.io/gh/jpstroop/dtaw-common) [![License](https://img.shields.io/github/license/jpstroop/dtaw-common)](LICENSE)

The parts that design tools in the browser share, for React apps: saving, opening and managing designs, helpers for an app's pure core, and the shared styles. For saving, it gives an app the familiar file actions (New, Open, Save, Save as, Rename and Delete), an Autosave checkbox, backup and restore of every saved design, and the dialogs that go with them.

It is shared by the [dovetail designer](https://github.com/jpstroop/dovetail_designer) and the [molding designer](https://github.com/jpstroop/molding_designer), and works with any app whose design files and backups are JSON.

## Features

- Designs are saved in the browser's local storage, kept by an id, and shown by name. Names stay unique: a name that's taken asks whether to replace the other design or keep both, which numbers the new name, so "Box (2)" becomes "Box (3)".
- A mark shows when the open design has unsaved changes. Before New, Open or Delete would lose them, a prompt offers Save, Don't save or Cancel, and closing or reloading the tab brings up the browser's leave-site warning.
- Autosave, off until it's turned on, saves changes once they pause. An untitled design is then saved as "Untitled", numbered, or under a name the app suggests.
- The browser remembers which design was open and reopens it on the next visit.
- The Open dialog lists the saved designs to open, download or delete one. Download saves a design as a file of its own, named after it, to keep or share.
- Back up saves every design in one file; Restore adds a backup's designs, skipping those already saved.
- Every storage call is asynchronous and can fail with a message for the user, so other storage can be added behind the same interface.
- Exported files go through a file target. The one included downloads them.
- The components are unstyled, with class names starting `dtaw-` for the app to style. Dialogs use the browser's `<dialog>`.

## Install

The package is installed from a release tag on GitHub. It needs React 19.

```bash
npm install github:jpstroop/dtaw-common#v0.4.0
```

Apps list `dtaw-common` as a peer dependency, so the page that hosts them supplies one version for all of them.

## Entry points

- `dtaw-common`: the React parts: saving, the toolbar and its dialogs.
- `dtaw-common/core`: helpers with no React, for an app's pure core: `attempt`, which returns an expected kind of error instead of throwing it, and the JSON types `JSONValue`, `JSONObject` and `JSONArray` with their checks `isJSONValue`, `isJSONObject`, `isJSONArray` and `asJSONValue`.
- `dtaw-common/tokens.css` and `dtaw-common/components.css`: stylesheets for the shared design tokens and components.

## Use

Describe the app's document: what the app calls it, how to write it as text and read it back, the backup format, and the document a new design starts from. `parse` throws a `DocumentError` whose message tells the user what's wrong; anything else it throws, such as a `SyntaxError` from `JSON.parse` that it doesn't turn into a `DocumentError`, is treated as a bug and not shown to the user.

```tsx
import { useState } from "react";
import { DesignStatus } from "dtaw-common";
import { Toolbar } from "dtaw-common";
import { useDesignStorage } from "dtaw-common";
import type { DesignApp } from "dtaw-common";

interface Box {
  readonly width: number;
}

const BOXES: DesignApp<Box> = {
  namespace: "box-designer",
  words: { singular: "box", plural: "boxes" },
  codec: { serialize: (box) => JSON.stringify(box), parse: readBox },
  backup: { serialize: (entries) => JSON.stringify(entries), parse: readBackup },
  defaults: { width: 12 },
  suggestName: (box) => `${box.width} inch box`,
};

export function App() {
  const [box, setBox] = useState(BOXES.defaults);
  const storage = useDesignStorage({ app: BOXES, document: box, setDocument: setBox });
  return (
    <>
      <Toolbar storage={storage} />
      <DesignStatus storage={storage} />
      <BoxEditor box={box} onChange={setBox} />
    </>
  );
}
```

`readBox` and `readBackup` are the app's own readers. The hook follows the document as it changes and calls `setDocument` to show the design it opens. `Toolbar` holds the file actions and their dialogs; `DesignStatus` shows the open design's name, a mark for unsaved changes and whether it is saved, and can go anywhere on the page. Its `name` prop takes the place of the plain name, such as a button that renames the design when clicked. Besides these, `storage` holds the open design's `name`, `id`, `unsaved` and `status` (`"saved"`, `"saving"` or `"notSaved"`), any `problem`, and the actions, such as `storage.rename(name)` for renaming by clicking the name.

New asks about unsaved changes, then for a name, and opens the app's defaults under it, or its `blank` document when it gives one, such as an empty drawing where the app opens with a sample. An app that starts new designs its own way, such as with a wizard, passes `onNew` to the toolbar: New asks about unsaved changes, then calls `onNew`, and the app finishes with `storage.create(name, document)`, which resolves to whether it created the design: false when the user cancels at a name that's taken, or when it can't be saved, so the app can keep its own work. `storage.guard()` asks about unsaved changes anywhere else the app needs to, resolving to whether to go on. The toolbar shows the dialogs for the questions these ask; an app that asks them without a toolbar on the page renders `<QuestionDialog storage={storage} />` instead.

## Development

It needs Node.js 24 or later.

```bash
npm install
npm run gates
```

- `npm test`: the tests.
- `npm run gates`: formatting, lint, type check, and the tests with 100% coverage.
- `npm run build:lib`: the package in `lib/`.

## License

[GNU Affero General Public License v3.0 or later](LICENSE).
