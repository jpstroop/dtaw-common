import type { JSX } from "react";
import { useState } from "react";
import type { Segment } from "../../../src/ui/control/Segmented";
import { Segmented } from "../../../src/ui/control/Segmented";

type Sides = "one" | "mirror" | "two";

const SIDES: ReadonlyArray<Segment<Sides>> = [
  { value: "one", label: "One-sided", title: "Only the left side" },
  { value: "mirror", label: "Mirrored", title: "The left side twice" },
  { value: "two", label: "Two-sided" },
];

/**
 * A segmented control between two buttons, on a page tall enough for the arrow keys to scroll. The
 * control comes from the working tree in both builds, since releases up to 0.8.1 don't export it.
 */
export function SegmentedPage(): JSX.Element {
  const [sides, setSides] = useState<Sides>("mirror");
  return (
    <main style={{ minHeight: "300vh" }}>
      <button type="button" className="dtaw-button">
        Before
      </button>
      <Segmented
        label="Sides"
        choices={SIDES}
        value={sides}
        onChange={({ value }) => {
          setSides(value);
        }}
      />
      <button type="button" className="dtaw-button">
        After
      </button>
    </main>
  );
}
