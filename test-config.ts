import { loadEnvFile } from 'node:process';

try {
  loadEnvFile('.env');
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
    throw error;
  }
}

export const APP_BASE_URL = (process.env.APP_BASE_URL ?? 'http://localhost:8081').replace(/\/+$/, '');
export const ADMIN_USERNAME = process.env.ADMIN_USERNAME ?? 'admin';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'LocalDemoAdmin123!';
export const WAREHOUSE_USERNAME = process.env.WAREHOUSE_USERNAME ?? 'warehouse';
export const WAREHOUSE_PASSWORD = process.env.WAREHOUSE_PASSWORD ?? 'warehouse';

// Background work in the stack, and how long the tests wait for it (defaults; this repository's
// CI shortens them with ci/fast-timers.compose.yml: settlement 3 s, feed polls 1 s):
// - payment-service settles the delayed test cards after PAYMENT_SETTLEMENT_DELAY (10 s)
// - its result reaches the backend through a retrying outbox (a few seconds)
// - warehouse and payment poll the backend event feed every 5 s, events are offered 3 s after commit
// - webhook deliveries are sent by a scheduled job
// The mode of the stack under test: `normal` (default) or `bugs`, awesome-localstack started with
// its docker-compose.bugs.yml overlay (planted training defects on). stack-health checks that the
// stack really is in this mode, so a planted spec can never pass against the wrong stack.
export const E2E_MODE = parseMode(process.env.E2E_MODE);
export const BUG_MODE = E2E_MODE === 'bugs';

function parseMode(value: string | undefined): 'normal' | 'bugs' {
  const mode = (value ?? '').trim() || 'normal';
  if (mode !== 'normal' && mode !== 'bugs') {
    throw new Error(`E2E_MODE must be "normal" or "bugs", got "${value}"`);
  }
  return mode;
}

export const ASYNC_TIMEOUT = Number(process.env.ASYNC_TIMEOUT_MS ?? 45_000);
export const POLL_INTERVALS = [250, 500, 1_000, 2_000];
