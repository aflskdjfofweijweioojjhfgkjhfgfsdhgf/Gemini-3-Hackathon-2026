/**
 * Discriminated union for async operation outcomes.
 *
 * Replaces ad-hoc `try/catch` and `T | null` patterns with an explicit
 * success/failure type that the compiler can narrow via `result.ok`.
 *
 * @example
 * ```ts
 * const result = await extractRawText(data, mimeType);
 * if (!result.ok) {
 *   console.error(result.error.message);
 *   return;
 * }
 * // result.value is fully typed as RawTextSnapshot here
 * ```
 *
 * @typeParam T - The success value type
 * @typeParam E - The error type (defaults to Error)
 */
export type Result<T, E = Error> =
    | { ok: true; value: T }
    | { ok: false; error: E };

/**
 * Creates a successful Result wrapping the given value.
 *
 * @param value - The success payload
 * @returns A Result with `ok: true` and the provided value
 */
export const Ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

/**
 * Creates a failed Result wrapping the given error.
 *
 * @param error - The error payload
 * @returns A Result with `ok: false` and the provided error
 */
export const Err = <E = Error>(error: E): Result<never, E> => ({ ok: false, error });

/**
 * Wraps a throwing async function into a Result.
 *
 * Use this as a **migration bridge** — it lets you wrap existing functions
 * that throw on failure without rewriting their internals. Services can
 * later be refactored to return `Result` directly and drop the wrapper.
 *
 * @param fn - An async function that may throw
 * @returns A Promise resolving to `Ok(value)` on success or `Err(error)` on failure
 *
 * @example
 * ```ts
 * const result = await tryCatch(() => riskyApiCall());
 * if (!result.ok) {
 *   log(result.error.message);
 *   return;
 * }
 * useValue(result.value);
 * ```
 */
export async function tryCatch<T>(fn: () => Promise<T>): Promise<Result<T>> {
    try {
        return Ok(await fn());
    } catch (e) {
        return Err(e instanceof Error ? e : new Error(String(e)));
    }
}
