import type { DesignStore } from "../core/store/designStore";

/** The names of the designs in `store`, in the order it lists them. */
export async function savedNames(store: DesignStore): Promise<ReadonlyArray<string>> {
  return (await store.list()).map(({ name }) => name);
}
