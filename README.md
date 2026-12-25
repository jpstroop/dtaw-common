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
- On a phone's screen, 600 px wide or less, the toolbar folds into one row: the design's name, Save and a Menu button, which opens a sheet with whether the design is saved, the other file actions, Autosave and the theme switch. An app can add its own buttons to the row and its own items to the sheet.
- Exported files go through a file target. The one included downloads them.
- The components are styled by `components.css`, with class names starting `dtaw-` that a tool can use for its own parts too. Dialogs use the browser's `<dialog>`.

## Install

The package is installed from a release tag on GitHub. It needs React 19.

```bash
npm install github:jpstroop/dtaw-common#v0.9.0
```

Apps list `dtaw-common` as a peer dependency, so the page that hosts them supplies one version for all of them.

## Entry points

- `dtaw-common`: the React parts: saving, the toolbar and its dialogs, the field that renames the open design, the theme switch, the message bar, `Modal` for an app's own dialogs, `Segmented` for a row of choices, and the hooks `usePrintTitle`, `useMediaQuery` and `usePhoneScreen`.
- `dtaw-common/core`: helpers with no React, for an app's pure core: the `DocumentError` an app's readers throw, `attempt`, which returns an expected kind of error instead of throwing it, and the JSON types `JSONValue`, `JSONObject` and `JSONArray` with their checks `isJSONObject`, `isJSONArray` and `asJSONValue`. `designFileName(name, fallback)` returns the file name Download gives a design: `Blanket chest (2)` becomes `blanket-chest-2.json`. A name with no letters or digits it can use, such as one in Japanese, becomes `fallback` plus `.json`; Download passes the app's `namespace`.
- `dtaw-common/tokens.css`: the shared colors, fonts, spacing, type sizes and touch target size, with a dark and a light theme.
- `dtaw-common/components.css`: styles for the shared components, and for a tool's own parts that look the same.
- `dtaw-common/testing`: helpers for an app's own tests, described under [Testing](#testing). It needs `vitest` 4 or later and `@testing-library/react` 16 or later, both optional peer dependencies that npm doesn't install for you.

## Use

Describe the app's document: what the app calls it, how to write it as text and read it back, the backup format, and the document a new design starts from. `parse` throws a `DocumentError` whose message tells the user what's wrong; anything else it throws, such as a `SyntaxError` from `JSON.parse` that it doesn't turn into a `DocumentError`, is treated as a bug and not shown to the user. An app's pure core can import `DocumentError` from `dtaw-common/core`; it is the same class. A subclass can hold more, such as the field at fault, but the user sees only its `message`.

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

`readBox` and `readBackup` are the app's own readers. The hook follows the document as it changes and calls `setDocument` to show the design it opens. `Toolbar` holds the file actions and their dialogs; `DesignStatus` shows the open design's name, a mark for unsaved changes and whether it is saved, and can go anywhere on the page. Its `name` prop takes the place of the plain name, such as a `RenameField`. The mark and whether it is saved share a line that keeps room for the widest status, so the header keeps its height as the status changes. `showStatus={false}` leaves out whether it is saved. Besides these, `storage` holds the open design's `name`, `id`, `unsaved` and `status` (`"saved"`, `"saving"` or `"notSaved"`), any `problem`, and the actions, such as `storage.rename(name)`.

`RenameField` shows the open design's name as a button with a pencil. A click turns it into a text field: Enter or leaving the field calls `onRename` with the trimmed new name, Escape cancels, and an empty or unchanged name is ignored. The `key` closes the field when another design opens.

```tsx
const name = (
  <RenameField
    key={storage.id}
    name={storage.name}
    words={storage.words}
    onRename={(renamed) => void storage.rename(renamed)}
  />
);
return <DesignStatus storage={storage} name={name} />;
```

While the status is shown, the text field is as tall as the button and never narrower. When `DesignStatus` is directly inside a `dtaw-header-title`, the field widens to 18rem, or as far as there is room, and the mark and status slide right to make way; nothing else in the header moves.

New asks about unsaved changes, then for a name, and opens the app's defaults under it, or its `blank` document when it gives one, such as an empty drawing where the app opens with a sample. An app that starts new designs its own way, such as with a wizard, passes `onNew` to the toolbar: New asks about unsaved changes, then calls `onNew`, and the app finishes with `storage.create(name, document)`, which resolves to whether it created the design: false when the user cancels at a name that's taken, or when it can't be saved, so the app can keep its own work. `storage.guard()` asks about unsaved changes anywhere else the app needs to, resolving to whether to go on. The toolbar shows the dialogs for the questions these ask; an app that asks them without a toolbar on the page renders `<QuestionDialog storage={storage} />` instead.

On a phone's screen, which `PHONE_SCREEN` (`"(max-width: 600px)"`) matches, the toolbar shows one row instead of its buttons: the open design's name with its unsaved mark, Save, and Menu. The row fills the width of its header, and the name stays on one line, cut short with an ellipsis when it doesn't fit. On a screen under 360 px wide, which `NARROW_PHONE_SCREEN` (`"(max-width: 359px)"`) matches, the name takes a line of its own above the buttons. The row's buttons are at least 44 px tall and wide, and the sheet's buttons and Autosave at least 44 px tall. Menu opens a full-screen sheet with the design's whole name and whether it is saved under its title, then New, Open, Save as, Rename, Delete, Autosave and the theme switch; choosing a file action closes it. Three props, ignored on wider screens, let an app add its own parts:

- `phoneName` takes the place of the plain name in the row, as `DesignStatus`'s `name` does. A `RenameField` there cuts the name short with an ellipsis, keeping the pencil in view, and its text field takes the room the buttons leave. Its button and text field are at least 44 px tall and wide.
- `phoneRow` holds the app's own buttons, such as Undo and Redo, between Save and Menu.
- `phoneMenu` is a function given a way to close the sheet, returning the app's own items for it, such as Help, after Autosave.

`useMediaQuery(query)` is true while a media query matches, such as `"(pointer: coarse)"`, and false when rendered on a server. `usePhoneScreen()` is the same for `PHONE_SCREEN`, so an app can leave out what the toolbar shows there instead, such as its own `DesignStatus`, Help and theme switch:

```tsx
const phone = usePhoneScreen();
return (
  <header className="dtaw-header">
    <div className="dtaw-header-title">
      <h1>Box Designer</h1>
      {!phone && <DesignStatus storage={storage} />}
    </div>
    <div className="dtaw-header-actions">
      <Toolbar storage={storage} phoneRow={<UndoButtons />} phoneMenu={() => <Help />} />
      {!phone && <Help />}
      {!phone && <ThemeSwitch />}
    </div>
  </header>
);
```

`Modal` is a modal dialog for the app's own use:

```tsx
const [open, setOpen] = useState(false);
const show = () => flushSync(() => setOpen(true));
const close = () => flushSync(() => setOpen(false));
return (
  <>
    <button type="button" className="dtaw-button" onClick={show}>
      Help
    </button>
    <Modal
      className="dtaw-dialog-narrow"
      title="Help"
      head={
        <button type="button" className="dtaw-button" onClick={close}>
          Close
        </button>
      }
      open={open}
      pressOutsideCloses
      onClose={close}
    >
      <p className="dtaw-dialog-text">Sizes are in inches.</p>
    </Modal>
  </>
);
```

- `className` is required: `dtaw-dialog-narrow`, `dtaw-dialog-wide` or a class of the app's own.
- `title` is the dialog's heading, and `head` goes beside it. For a dialog with no heading, give `labelledBy` instead: the id of the element among its contents that names it.
- `hint`, a `ModalHint` such as `{ text: "Pick a size to start.", describes: true }`, is a line above the contents. `describes` sets whether it is also the dialog's accessible description.
- `open` is true unless set, so a dialog can also be shown by rendering it and closed by removing it. Closing it with `open={false}` keeps its contents and returns focus to what had it before; removing it does neither.
- `onClose` is called on Escape and, with `pressOutsideCloses`, on a press outside the dialog. The dialog closes only when the app closes it. When one dialog opens another, only the top one responds.

Where a key press opens or closes a dialog with `open`, set the state inside `flushSync` from `react-dom`, as above. Otherwise Firefox can leave out the focus ring after the mouse has been used.

`Segmented` is a row of buttons for choosing one of several values:

```tsx
const SIDES: ReadonlyArray<Segment<"one" | "two">> = [
  { value: "one", label: "One-sided", title: "Shape the left side only" },
  { value: "two", label: "Two-sided" },
];

<Segmented
  label="Sides"
  choices={SIDES}
  value={sides}
  onChange={(choice) => setSides(choice.value)}
/>;
```

- `label` names the group for screen readers and isn't shown.
- `choices` can hold fields of the app's own besides `value`, `label` and the optional `title`, which is shown on hover.
- `onChange` is given the whole choice. A click on the choice already chosen calls it too.

The group is one tab stop. The arrow keys move to the next or previous choice and choose it, wrapping around at the ends.

`usePrintTitle(title)` changes the page's title to `title` while it prints, so a saved PDF is named for the design, then puts back the title it had.

## Theme and tokens

`tokens.css` defines CSS custom properties on the page's root:

- Colors: `--ink`, `--muted` and `--faint` for text; `--line`, `--line-soft` and `--line-strong` for rules and borders; `--page`, `--panel` and `--panel-soft` for backgrounds; `--blue`, `--blue-dark` and `--blue-tint` for links, actions and highlights; `--ok`, `--warn` and `--err` for messages; `--wood` for wood in drawings; and `--shadow`.
- Logo colors: `--brand-wood` and `--brand-blue`, the wood and blueprint colors of the site and tool logos. Unlike the colors above they stay the same in both themes, so anything drawn in them matches the logos exactly.
- Fonts: `--sans` and `--mono`.
- Spacing, smallest to largest: `--space-1` (2px) to `--space-9` (20px), in steps of 2px to 16px, then 20px.
- Type sizes, smallest to largest: `--text-xs` (11px), `--text-sm` (12px), `--text-md` (13px), `--text-lg` (14px), `--text-xl` (18px) and `--text-2xl` (22px).
- Touch size: `--touch-target` (44px), the smallest width and height of a touch target.

Each interface color is written as `light-dark(light value, dark value)`, so it follows the `color-scheme` where it is used. `data-theme="dark"` or `data-theme="light"` on the `<html>` element sets the page's color scheme; without it the page follows the system's color scheme, and is dark when the system has no preference.

The theme chosen is kept for the whole site, in the browser's local storage. Put `THEME_SCRIPT` in an inline script in the page's head, so the theme is set before the page draws: the saved theme, or else light when the system prefers it, or else dark. A browser that blocks storage gets the system's theme. The script and the switch both set `data-theme`, so the theme is fixed when the page loads: a change to the system's color scheme shows on the next load.

```tsx
<head>
  <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
</head>
```

`<ThemeSwitch />` is an icon button that switches between the two themes and saves the choice. It starts from the theme the page shows, as the script or an earlier choice set it, so a choice the browser wouldn't save still holds when the switch is shown again. It reads the page, the saved theme and the system's while it renders, so render it in the browser only, for example with Astro's `client:only="react"`; rendered on a server, it throws. `<MessageBar message={message} onDismiss={clear} />` shows a `{ text, error }` message at the top of the page: one that isn't an error goes after six seconds, and an error stays until Dismiss. Either way it calls `onDismiss`, where the app clears the message. Only a new message starts the six seconds again, so `onDismiss` need not keep the same identity between renders.

## Component styles

`components.css` styles this package's components and gives a tool the same look for its own header, panels, buttons, fields and dialogs. It uses only the tokens, so load `tokens.css` first. Every class starts with `dtaw-`.

```tsx
import "dtaw-common/tokens.css";
import "dtaw-common/components.css";
```

- Header: `dtaw-header` holds a `dtaw-header-title`, with the page's `<h1>` and the open design, and `dtaw-header-actions`.
- Panels: `dtaw-panel`, with a `dtaw-heading`.
- Buttons: `dtaw-button`, grayed out when disabled; add `dtaw-button-primary` for the main action, or `dtaw-icon-button` for a square button holding only an icon (an `<svg class="dtaw-icon">`).
- Segmented choices: `Segmented` renders a `dtaw-segmented` row, with `role="radiogroup"`, of `dtaw-segment` buttons, with `role="radio"` and `aria-checked` marking the one chosen. In a tool's own markup, `aria-pressed` can mark it instead.
- Form fields: `dtaw-field` stacks a `dtaw-label`, the control, a `dtaw-hint` and a `dtaw-problem`; `dtaw-field-row` puts a label, a slider and its value in three columns, with a hint or problem under them. `dtaw-input` is a text field or select, outlined in red with `aria-invalid="true"`. `dtaw-check` is a label around a checkbox.
- Dialogs: `Modal` renders a `<dialog class="dtaw-dialog">` holding a `dtaw-dialog-body`, which starts with a `dtaw-dialog-head` holding a `dtaw-dialog-title` and any close button, then any hint as a `dtaw-hint`. Among its contents, `dtaw-dialog-text` is a paragraph and `dtaw-dialog-buttons` a row of buttons. `dtaw-dialog-narrow` and `dtaw-dialog-wide` change the width. On a small screen any dialog that isn't narrow fills it.
- The message bar: `dtaw-message-bar`, holding a `dtaw-message` with `dtaw-level-ok` or `dtaw-level-err`.
- Saving: `dtaw-toolbar`, `dtaw-toolbar-buttons` and `dtaw-autosave`; on a phone's screen `dtaw-toolbar-phone`, with a `dtaw-toolbar-row`, and the menu, a `dtaw-sheet` dialog holding `dtaw-sheet-items`; `dtaw-open-design`, with `dtaw-open-name` (also `RenameField`'s button), a `dtaw-name-place` around `DesignStatus`'s `name` while the status is shown, with a hidden `dtaw-name-sizer` that keeps the button's room for a field, `dtaw-unsaved-mark` and `dtaw-status`, which share a `dtaw-save-line` in a `dtaw-save-status` with a hidden `dtaw-save-sizer` for each status; and in the Open dialog `dtaw-saved-list`, `dtaw-saved-item`, `dtaw-saved-name`, `dtaw-saved-time`, `dtaw-empty` and `dtaw-note`.

## Testing

`dtaw-common/testing` holds helpers for the tests of an app that uses this package. For tests that run in jsdom, call `setUpDom` once in a Vitest setup file:

```ts
import { setUpDom } from "dtaw-common/testing";

setUpDom();
```

It replaces the page's local and session storage with in-memory ones, and stands in for modal dialogs, media queries and pointer capture. No media query matches until a test makes it.

Opening a modal dialog moves focus to its first control with the `autofocus` attribute, or else the first that Tab can reach, or else the dialog itself. React's `autoFocus` prop doesn't set that attribute. Unlike in a browser, closing the dialog doesn't move focus back.

After each test, `setUpDom` unmounts what was rendered, empties both storages and removes `data-theme` from the `<html>` element. Add stand-ins of the app's own after the call.

These work in tests set up that way:

- `choose(dialog, choice)` waits for the dialog with that title and presses its button named `choice`.
- `named(dialog, name, submit)` waits for a dialog that asks for a name, types `name` and presses its button named `submit`.
- `messageLine()` returns the message element in the page's `MessageBar`, and throws when there is none.
- `savedNames(store)` resolves to the names of the designs in a `DesignStore`, in the order it lists them.
- `mediaQuery(query, matches)` sets whether one media query matches for the rest of the test, leaving others as they were. It returns `change(matches)`, which tells the query's listeners, and `listeners()`, which counts them.
- `pageStorage` is the page's local storage, with what is stored in the Map `pageStorage.items`. `pageStorage.refuse("QuotaExceededError", "writes")` makes every write throw that `DOMException`; without `"writes"`, reads throw too. `pageStorage.refuse(undefined)` makes it work again, as does the end of the test.
- `memoryStorage()` returns a new storage of the same kind.

Two more are for Playwright tests, and don't need `setUpDom`:

- `titleRowFit(page, below)` measures the toolbar's row on a phone's screen, in CSS pixels. `below` is a selector for the element under the header. The row must be on the page before you measure, so set the phone's width, open the page and wait for `.dtaw-toolbar-row`. In the `TitleRowFit` it resolves to, `overflow`, `pageOverflow` and `overlap` are 0 when the row fits. It throws when the row, the header or the element is missing.
- `setFont(page, selector, family)` sets `--sans` on the element that `selector` finds, to check the layout in a wider font. With `family` undefined it removes the setting.

```ts
await page.setViewportSize({ width: 360, height: 800 });
await page.goto("/");
await expect(page.locator(".dtaw-toolbar-row")).toBeVisible();
await setFont(page, "body", "monospace");
expect(await titleRowFit(page, ".workspace")).toMatchObject({
  overflow: 0,
  pageOverflow: 0,
  overlap: 0,
});
```

## Development

It needs Node.js 24 or later.

```bash
npm install
npm run gates
```

- `npm test`: the tests.
- `npm run gates`: formatting, lint, type check, and the tests with 100% coverage.
- `npm run e2e`: checks of the header's layout, the dialogs and the segmented control in Chrome, WebKit and Firefox (install Chrome, and run `npx playwright install webkit firefox` once first). Above 600 px the header must match the latest release tag's, so the clone needs its tags, and a deliberate change there fails until it's released.
- `npm run build:lib`: the package in `lib/`.

## License

[GNU Affero General Public License v3.0 or later](LICENSE).
