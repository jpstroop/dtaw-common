import { useEffect } from "react";

/**
 * Titles the page `title` while it prints, so a saved PDF is named for it, and puts the page's own
 * title back afterwards.
 */
export function usePrintTitle(title: string): void {
  useEffect(() => {
    let original: string | undefined;
    const before = (): void => {
      original ??= document.title;
      document.title = title;
    };
    const after = (): void => {
      if (original === undefined) return;
      document.title = original;
      original = undefined;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return (): void => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
      after();
    };
  }, [title]);
}
