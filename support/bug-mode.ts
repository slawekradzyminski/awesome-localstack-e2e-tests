import { BUG_MODE } from '@config';

/**
 * The expected value of a planted spec (tests/planted): `normal` on the normal stack, `planted`
 * on the bug-mode stack (E2E_MODE=bugs). The assertion itself stays unconditional, so the same
 * test proves the defect is absent in one mode and present in the other.
 *
 *   expect(tier).toBe(expected({ normal: 'SILVER', planted: 'BRONZE' }));
 */
export function expected<T>(values: { normal: T; planted: T }): T {
  return BUG_MODE ? values.planted : values.normal;
}

/** The mode a stack runs in, read from the frontend's runtime configuration (`/config.js`). */
export function stackModeOf(runtimeConfig: string): 'normal' | 'bugs' {
  return /mode:\s*"training"/.test(runtimeConfig) ? 'bugs' : 'normal';
}
