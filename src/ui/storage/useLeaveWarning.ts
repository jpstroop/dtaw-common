import { useEffect } from "react";

/** While `unsaved` is true, closing or reloading the page brings up the browser's warning. */
export function useLeaveWarning(unsaved: boolean): void {
  useEffect(() => {
    if (!unsaved) return undefined;
    const warn = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return (): void => {
      window.removeEventListener("beforeunload", warn);
    };
  }, [unsaved]);
}
