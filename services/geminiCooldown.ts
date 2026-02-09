/**
 * Centralized cooldown guard for Gemini API calls.
 *
 * Prevents rapid-fire or duplicate calls by enforcing a minimum interval
 * between requests. Timestamps are persisted in `localStorage` so that
 * page reloads do not bypass the cooldown.
 *
 * Each call site passes a unique `key` (e.g. `'extractJobPosting'`) so
 * independent operations are tracked separately.
 *
 * @example
 * ```ts
 * assertCooldown('extractJobPosting'); // throws if called within 60 s
 * const result = await model.generateContent(...);
 * markCooldownUsed('extractJobPosting');
 * ```
 */

/** Default cooldown period in milliseconds (60 seconds). */
const COOLDOWN_MS = 60_000;

/** localStorage key prefix for cooldown timestamps. */
const PREFIX = 'gemini_cooldown_';

/**
 * Returns the remaining cooldown time in milliseconds for the given key.
 * Returns `0` if the cooldown has expired or was never set.
 *
 * @param key - Unique identifier for the API call site.
 * @returns Remaining cooldown in ms, or `0` if ready.
 */
export function getCooldownRemaining(key: string): number {
    try {
        const raw = localStorage.getItem(`${PREFIX}${key}`);
        if (!raw) return 0;

        const lastCall = Number(raw);
        if (Number.isNaN(lastCall)) return 0;

        const elapsed = Date.now() - lastCall;
        return Math.max(0, COOLDOWN_MS - elapsed);
    } catch {
        // localStorage unavailable (SSR, incognito quota, etc.)
        return 0;
    }
}

/**
 * Returns `true` if the cooldown period has elapsed (or was never started)
 * for the given key.
 *
 * @param key - Unique identifier for the API call site.
 */
export function isCooldownReady(key: string): boolean {
    return getCooldownRemaining(key) === 0;
}

/**
 * Throws an `Error` if a call to the given key is still within its
 * cooldown window. The error message includes the remaining seconds
 * so it can be surfaced to the user.
 *
 * @param key - Unique identifier for the API call site.
 * @throws {Error} If the cooldown has not expired.
 */
export function assertCooldown(key: string): void {
    const remaining = getCooldownRemaining(key);
    if (remaining > 0) {
        const seconds = Math.ceil(remaining / 1000);
        throw new Error(
            `Please wait ${seconds} second${seconds === 1 ? '' : 's'} before trying again.`
        );
    }
}

/**
 * Records the current timestamp as the last call time for the given key.
 * Call this **after** the Gemini request succeeds (or is attempted) to
 * start the cooldown window.
 *
 * @param key - Unique identifier for the API call site.
 */
export function markCooldownUsed(key: string): void {
    try {
        localStorage.setItem(`${PREFIX}${key}`, String(Date.now()));
    } catch {
        // localStorage unavailable — cooldown won't persist across reloads
    }
}
