/** Runs `handler` once after `timeout` milliseconds, in browsers and Node alike. */
declare function setTimeout(handler: () => void, timeout: number): number;

/** Cancels a timer `setTimeout` started. */
declare function clearTimeout(id: number | undefined): void;
