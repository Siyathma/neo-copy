/**
 * Utility functions for waiting and retry logic with exponential backoff
 */

export const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));

/**
 * Jittered exponential backoff: 100ms → ~1.6s max
 * @param maxTries Maximum number of attempts
 * @param base Base delay in milliseconds
 * @returns Generator that yields delay times with jitter
 */
export function* backoff(maxTries = 6, base = 100) {
  for (let i = 0; i < maxTries; i++) {
    const ms = Math.min(base * Math.pow(2, i), 1600);
    const jitter = Math.floor(Math.random() * (ms * 0.25));
    yield ms + jitter;
  }
}
