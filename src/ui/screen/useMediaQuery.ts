import { useCallback } from "react";
import { useSyncExternalStore } from "react";

function unmatched(): boolean {
  return false;
}

/**
 * True while the media `query` matches, such as `(pointer: coarse)`, following it as it changes.
 * Rendered on a server, it is false.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void): (() => void) => {
      const list = globalThis.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => {
        list.removeEventListener("change", onChange);
      };
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => globalThis.matchMedia(query).matches, unmatched);
}
