import { describe, expect, it } from 'vitest';
import { Err, Ok, tryCatch, type Result } from './result';

describe('Result type', () => {
    describe('Ok', () => {
        it('creates a success result with ok: true and the given value', () => {
            const result: Result<number> = Ok(42);
            expect(result.ok).toBe(true);
            if (result.ok === true) {
                expect(result.value).toBe(42);
            }
        });

        it('preserves complex object values', () => {
            const data = { name: 'Alice', scores: [1, 2, 3] };
            const result: Result<typeof data> = Ok(data);
            expect(result.ok).toBe(true);
            if (result.ok === true) {
                expect(result.value).toEqual(data);
            }
        });

        it('allows null as a valid success value', () => {
            const result: Result<null> = Ok(null);
            expect(result.ok).toBe(true);
            if (result.ok === true) {
                expect(result.value).toBeNull();
            }
        });
    });

    describe('Err', () => {
        it('creates a failure result with ok: false and the given error', () => {
            const error = new Error('something broke');
            const result: Result<string> = Err(error);
            expect(result.ok).toBe(false);
            if (result.ok === false) {
                expect(result.error).toBe(error);
            }
        });

        it('preserves the error message', () => {
            const result: Result<string> = Err(new Error('parse failed'));
            expect(result.ok).toBe(false);
            if (result.ok === false) {
                expect(result.error.message).toBe('parse failed');
            }
        });
    });

    describe('tryCatch', () => {
        it('returns Ok when the async function succeeds', async () => {
            const result = await tryCatch(async () => 'hello');
            expect(result.ok).toBe(true);
            if (result.ok === true) {
                expect(result.value).toBe('hello');
            }
        });

        it('returns Err when the async function throws an Error', async () => {
            const result = await tryCatch(async () => {
                throw new Error('network timeout');
            });
            expect(result.ok).toBe(false);
            if (result.ok === false) {
                expect(result.error).toBeInstanceOf(Error);
                expect(result.error.message).toBe('network timeout');
            }
        });

        it('wraps non-Error throws into an Error', async () => {
            const result = await tryCatch(async () => {
                throw 'string error'; // eslint-disable-line no-throw-literal
            });
            expect(result.ok).toBe(false);
            if (result.ok === false) {
                expect(result.error).toBeInstanceOf(Error);
                expect(result.error.message).toBe('string error');
            }
        });

        it('wraps numeric throws into an Error', async () => {
            const result = await tryCatch(async () => {
                throw 404; // eslint-disable-line no-throw-literal
            });
            expect(result.ok).toBe(false);
            if (result.ok === false) {
                expect(result.error.message).toBe('404');
            }
        });
    });

    describe('type narrowing', () => {
        it('narrows to success branch after ok === true check', () => {
            const result: Result<string> = Ok('test');
            if (result.ok === true) {
                // TypeScript should narrow to { ok: true; value: string }
                const value: string = result.value;
                expect(value).toBe('test');
            } else {
                expect.unreachable('should be ok');
            }
        });

        it('narrows to failure branch after ok === false check', () => {
            const result: Result<string> = Err(new Error('fail'));
            if (result.ok === false) {
                // TypeScript should narrow to { ok: false; error: Error }
                const msg: string = result.error.message;
                expect(msg).toBe('fail');
            } else {
                expect.unreachable('should be err');
            }
        });

        it('narrows correctly in early-return pattern', () => {
            function processResult(r: Result<number>): string {
                if (r.ok === false) {
                    return `Error: ${r.error.message}`;
                }
                // After early return, r is narrowed to success
                return `Value: ${r.value}`;
            }

            expect(processResult(Ok(42))).toBe('Value: 42');
            expect(processResult(Err(new Error('oops')))).toBe('Error: oops');
        });
    });

    describe('pipeline patterns', () => {
        it('chains multiple Result operations with early returns', async () => {
            // Simulate a multi-step pipeline like ProcessingPage
            const step1 = await tryCatch(async () => ({ lines: 10, text: 'hello' }));
            if (step1.ok === false) {
                expect.unreachable('step1 should succeed');
            }

            const step2 = await tryCatch(async () => ({
                jobs: step1.value.lines,
                skills: ['ts', 'react'],
            }));
            if (step2.ok === false) {
                expect.unreachable('step2 should succeed');
            }

            expect(step2.value.jobs).toBe(10);
            expect(step2.value.skills).toEqual(['ts', 'react']);
        });

        it('captures the failure point in a multi-step pipeline', async () => {
            const step1 = await tryCatch(async () => 'raw text');
            if (step1.ok === false) {
                expect.unreachable('step1 should succeed');
            }

            const step2 = await tryCatch<{ data: string }>(async () => {
                throw new Error('JSON parse failed');
            });

            expect(step2.ok).toBe(false);
            if (step2.ok === false) {
                expect(step2.error.message).toBe('JSON parse failed');
            }
        });
    });
});
