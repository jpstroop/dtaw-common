/** Ids `id-1`, `id-2`, … and times a minute apart, for a store whose results can be checked. */
export function fixedClock(): { readonly newId: () => string; readonly now: () => string } {
  let ids = 0;
  let minutes = 0;
  return {
    newId: (): string => {
      ids += 1;
      return `id-${ids}`;
    },
    now: (): string => {
      minutes += 1;
      return new Date(Date.UTC(2026, 11, 1, 10, minutes)).toISOString();
    },
  };
}
