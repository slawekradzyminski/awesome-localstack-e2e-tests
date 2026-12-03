import { test as setup } from '@playwright/test';
import { expect } from '@support/expect';
import { APP_BASE_URL, E2E_MODE } from '@config';
import { stackModeOf } from '@support/bug-mode';

// Runs once before every project. A stopped or half-started stack fails here with one clear message
// instead of failing every test with connection errors.
const services = [
  { name: 'gateway and frontend', path: '/login' },
  { name: 'backend', path: '/v3/api-docs' },
  { name: 'payment-service', path: '/payment/v3/api-docs' },
  { name: 'warehouse-service', path: '/warehouse/v3/api-docs' },
  { name: 'notification-service', path: '/notification/v3/api-docs' },
  { name: 'delivery-service', path: '/delivery/v3/api-docs' },
];

setup.describe('stack health', () => {
  for (const service of services) {
    setup(`${service.name} answers through the gateway`, async ({ request }) => {
      const response = await request.get(service.path, { failOnStatusCode: false }).catch((error: Error) => {
        throw new Error(`${APP_BASE_URL}${service.path} is unreachable. Start awesome-localstack first (see README). ${error.message}`);
      });
      await expect(response, `${service.name} at ${APP_BASE_URL}${service.path}`).toHaveStatus(200);
    });
  }

  // The frontend's runtime configuration says whether planted training defects are on
  // (awesome-localstack docs/BUG_MODE_PLAN.md). Normal specs only run on the normal stack, and
  // planted specs assert the mode they were started for.
  setup(`the stack runs in ${E2E_MODE} mode`, async ({ request }) => {
    const response = await request.get('/config.js');
    await expect(response, 'runtime configuration of the frontend').toHaveStatus(200);
    const mode = stackModeOf(await response.text());
    expect(mode, `E2E_MODE=${E2E_MODE}, but ${APP_BASE_URL} runs in ${mode} mode`).toBe(E2E_MODE);
  });
});
