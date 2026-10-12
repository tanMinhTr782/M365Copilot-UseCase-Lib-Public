import { describe, expect, it } from 'vitest';

// Proves the Vitest setup runs; remove once real unit tests exist (Task 2)
describe('vitest setup', () => {
    it('runs TypeScript tests', () => {
        const sum: number = 1 + 1;
        expect(sum).toBe(2);
    });
});
