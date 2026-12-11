/** A JSON value whose shape isn't known in advance. */
export type JSONValue = string | number | boolean | null | JSONObject | JSONArray;

/** A JSON object with string keys. */
export interface JSONObject {
  readonly [key: string]: JSONValue;
}

/** A JSON array. */
export type JSONArray = ReadonlyArray<JSONValue>;

/** Narrows a JSON value to an object (not an array or null). */
export function isJSONObject(value: JSONValue | undefined): value is JSONObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Narrows a JSON value to an array. */
export function isJSONArray(value: JSONValue | undefined): value is JSONArray {
  return Array.isArray(value);
}

const CLOSE: unique symbol = Symbol("close");

/**
 * True when a value is JSON: text, a number, true or false, null, or a list or plain object of JSON
 * values. Any number passes, since `JSON.parse` reads one too large for a double as `Infinity`; the
 * readers of each field check it is finite. A list or object that contains itself, at any depth,
 * isn't JSON; one shared by several others is. Nesting of any depth is checked without recursion.
 */
export function isJSONValue(value: unknown): value is JSONValue {
  const open = new Set<unknown>();
  const checked = new Set<unknown>();
  const closing: Array<object> = [];
  const pending: Array<unknown> = [value];
  while (pending.length > 0) {
    const item = pending.pop();
    if (
      item === null ||
      typeof item === "string" ||
      typeof item === "number" ||
      typeof item === "boolean"
    ) {
      continue;
    }
    if (item === CLOSE) {
      const done = closing.pop();
      open.delete(done);
      checked.add(done);
      continue;
    }
    if (typeof item !== "object" || open.has(item)) return false;
    if (checked.has(item)) continue;
    const entries: ReadonlyArray<unknown> | undefined = Array.isArray(item)
      ? item
      : Object.getPrototypeOf(item) === Object.prototype
        ? Object.values(item)
        : undefined;
    if (entries === undefined) return false;
    open.add(item);
    closing.push(item);
    pending.push(CLOSE);
    for (const entry of entries) pending.push(entry);
  }
  return true;
}

/** A value known to be JSON, such as `JSON.parse` returns; throws a `TypeError` when it isn't. */
export function asJSONValue(value: unknown): JSONValue {
  if (!isJSONValue(value)) throw new TypeError("Not a JSON value.");
  return value;
}
