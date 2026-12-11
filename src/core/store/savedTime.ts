/**
 * A design's save time as an ISO 8601 time, from any time the browser can read, or undefined when
 * it can't be read as one.
 */
export function savedTime(text: string): string | undefined {
  const time = Date.parse(text);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}
