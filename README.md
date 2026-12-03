# awesome-localstack e2e tests

[![Commerce e2e](https://github.com/slawekradzyminski/awesome-localstack-e2e-tests/actions/workflows/commerce-e2e.yml/badge.svg?branch=main)](https://github.com/slawekradzyminski/awesome-localstack-e2e-tests/actions/workflows/commerce-e2e.yml)
**[Latest test report](https://slawekradzyminski.github.io/awesome-localstack-e2e-tests/)**: the
HTML report of the last run of `main`, with traces and screenshots of failed tests.

The reference Playwright suite for [awesome-localstack](https://github.com/slawekradzyminski/awesome-localstack).
It tests the application end to end through the public gateway: the API, the browser, and
journeys that follow one order across every service. The commerce features are covered in
depth, and the regression tests for every defect fixed in the older features are included too.

| Feature | Services involved |
| --- | --- |
| Card payments, 3-D Secure, idempotency | payment-service → signed result → backend |
| Gift cards and loyalty points | backend (tenders, refund split) |
| VAT and currencies | backend |
| Product search and facets | backend |
| Shipment tracking (simulated carrier) | warehouse-service → backend mirror |
| Split shipments from the Krakow and Gdansk locations | warehouse-service (allocation, reallocate, short pick) → backend mirror |
| Stock ledger: checkout, cancel restores, goods receipts | backend → warehouse-service (owns the ledger) → backend stock projection |
| Stock reservations that expire | backend → event feed → payment-service (void) and notification-service |
| User webhooks with HMAC signatures | backend event feed → notification-service → built-in inbox |
| Commerce emails (My notifications) | backend `notification.requested` → notification-service |
| Courier deliveries and the tracking micro-frontend | backend commerce events → delivery-service → frontend `/orders/{id}/delivery` |
| Refunds and cancellations | backend event feed → payment-service and warehouse-service |
| Accounts, identity and validation | backend |
| Catalog, cart, coupons, orders, admin screens | backend + frontend |
| QR codes | backend + frontend |
| LLM chat and tool calling | llm-service (`/api/v1/ollama/*`, reads users and products through the backend's internal API) + frontend + ollama-mock |

**855 tests**: 620 API, 223 UI, 6 journeys and 6 stack-health checks (one per service
behind the gateway: frontend, backend, payment-, warehouse-, notification- and delivery-service).
`npx playwright test --list` prints the current count. They run in about 4 minutes with 4 workers against a laptop stack (about 600 MB of RAM for the whole
lightweight profile).

## Run it

1. Start the lightweight profile of awesome-localstack:

   ```bash
   git clone https://github.com/slawekradzyminski/awesome-localstack
   cd awesome-localstack
   docker compose -f lightweight-docker-compose.yml up -d --wait
   ```

2. Install and run (Node.js 24):

   ```bash
   npm ci
   npx playwright install chromium
   npx playwright test
   ```

### Against an isolated stack

To keep your own stack on port 8081 running, start a second copy of the lightweight profile
under another project name and other ports. Save this override next to the compose file, for
example as `e2e-isolated.yml` (`!override` needs Docker Compose 2.24 or later):

```yaml
name: awesome-e2e
services:
  gateway:
    ports: !override
      - "18081:80"
  ollama-mock:
    ports: !override
      - "21434:11434"
  backend:
    environment:
      APP_CORS_ALLOWED_ORIGIN_PATTERNS: http://localhost:18081,http://127.0.0.1:18081
  llm-service:
    environment:
      APP_CORS_ALLOWED_ORIGIN_PATTERNS: http://localhost:18081,http://127.0.0.1:18081
```

```bash
docker compose -f lightweight-docker-compose.yml -f e2e-isolated.yml up -d --wait
APP_BASE_URL=http://localhost:18081 npx playwright test --workers=4
docker compose -f lightweight-docker-compose.yml -f e2e-isolated.yml down -v
```

The browser's origin must be in the CORS list of both the backend and llm-service, because
llm-service answers `/api/v1/ollama/*`. Without it on llm-service, the LLM chat UI tests get
`403 Invalid CORS request` and empty answers, which looks like a product bug but is not.

Useful variants:

```bash
npm run test:api              # one project: api, ui or journeys
npm run test:payments         # one feature (see package.json for the others)
npm run test:fast             # everything except @slow
npx playwright test --ui      # pick and watch tests interactively
npm run report                # last HTML report
```

`APP_BASE_URL` (default `http://localhost:8081`) and the demo credentials can be changed
in a `.env` file; see `.env.example`. The suite creates and deletes its own users, products,
orders, gift cards and webhooks, and uses the demo `admin` and `warehouse` accounts. Point
it at your laptop or a CI stack, never at the public hosts.

### In bug mode

awesome-localstack has a training mode with planted defects for manual testers
([Training stack with planted bugs](https://awesome.byst.re/docs/testers/bug-mode/)): the same
images started with its `docker-compose.bugs.yml` overlay. The `planted` project holds one spec
per planted defect, `tests/planted/bNN.spec.ts`. Each expects the correct behaviour on the
normal stack, where it runs with everything else, and the defect on the bug-mode stack:

```bash
docker compose -f lightweight-docker-compose.yml -f docker-compose.bugs.yml up -d --wait
E2E_MODE=bugs npx playwright test
```

With `E2E_MODE=bugs` only `stack-health` and `planted` run. `stack-health` reads the stack's
mode from the frontend's `/config.js` and fails when it is not the mode `E2E_MODE` names
(`normal` by default), so planted specs never pass against the wrong stack. The specs are
the defects' answers, so a tester practising on the training stack should not read them first.
CI runs both modes; only the normal report is published.

## How it is built

```
api/          typed HTTP clients, one per endpoint group (no assertions)
models/       request and response types
fixtures/     test, expect and every fixture: `import { test, expect } from '@fixtures'`
pages/        page objects by app area: shop/, account/, admin/, warehouse/, components/
support/      actors (Shopper, Admin, Warehouse, Parcels), domain helpers, custom matchers
tests/setup/  stack-health: fails fast with one clear message when the stack is down
tests/api/    one folder per feature, one spec per endpoint group
tests/ui/     one folder per feature
tests/journeys/  stories across all services
tests/planted/   one spec per planted training defect, both modes
bugs/         reports of product bugs the suite found
```

Patterns worth copying:

- **Every test owns its data.** The `shopper` fixture registers a fresh customer, and
  `api.createProduct` creates products. Both are removed after the test, so everything
  runs fully parallel.
- **Actors instead of raw calls.** `shopper.placeOrder()`, `shopper.payAndWaitForPaid()`,
  `warehouse.shipSimulated()` and `admin.issueGiftCard()` keep tests at the level of
  the business story. Each actor method is a boxed `test.step`, so reports read like that story too.
- **Wait for the system, never for the clock.** Card settlement, the event feed and webhook
  deliveries are awaited with `expect.poll` and one `ASYNC_TIMEOUT`. `waitForTimeout` is a
  lint error. The simulated carrier is fast-forwarded through its `advance` endpoint.
- **Test cards choose the outcome.** `TEST_CARDS.declined`, `.threeDs`, `.asyncTimeout`
  and the others reach every branch of the payment state machine on purpose.
- **Verify webhooks like a receiver.** `InboxReceiver` subscribes the backend's built-in
  inbox, and `isSignedWith` recomputes `HMAC-SHA256(secret, t + "." + body)`.
- **Follow a request across services.** A journey sends its own `X-Request-Id` and finds
  it again on the webhook delivery that the cancellation caused two services later.
- **Readable failures.** `await expect(response).toHaveStatus(201)` prints the URL and
  response body, not just two numbers.
- **Guardrails in tooling.** Strict TypeScript, typed ESLint with `eslint-plugin-playwright`
  (`no-floating-promises` catches a missing `await`), feature tags on every describe, and
  a `stack-health` setup project.

[AGENTS.md](AGENTS.md) holds the full conventions for contributors and coding agents.

## Bugs found

The suite found 12 defects in four services: 11 on its first full run and one on its first CI run. Each one has a report in
[`bugs/`](bugs/), and all of them are fixed: backend 3.17.1, payment-service 1.2.1,
warehouse-service 1.4.1 and frontend 3.12.2. The tests that caught them now guard against
regressions. A bug found later gets a report, and its test stays marked
`test.fixme(true, 'bugs/<file>.md')` until the fix is pinned. Highlights:

- **Connection-pool starvation in payment-service and warehouse-service.** Three concurrent
  first payments deadlocked a pool of three connections, and every caller got a 500 after 30 s.
- **Event-feed retention job never deleted anything.** A transactional self-call failed on every scheduled run.
- **Deleting a user raced with email events** and failed with a foreign-key violation.
- **A gift card expiry shifted by the admin's time zone.**
- **Admin lists that never showed a row saved during their first load.**
- **A placed order could land on the empty cart instead of its payment page** on a slow device.
  A CPU-throttled test (`Emulation.setCPUThrottlingRate`) now reproduces it deterministically.

Course groups found more defects in the older features (sign-up and sign-in validation,
accessibility, layout, QR, LLM chat): 186 reports, which collapse to 82 unique defects. The 48
that still reproduced are fixed in backend 3.18.0, frontend 3.13.0 and ollama-mock 1.0.12. Their
regression tests live in the `@accounts`, `@catalog`, `@orders`, `@cart`, `@coupons`,
`@admin`, `@qr`, `@llm` and `@graphql` folders. The bugs documented in the AI Testers API
course are deliberately left in the application, and so is any behaviour the course's l20
suite asserts.

## CI

`.github/workflows/commerce-e2e.yml` checks out awesome-localstack, starts the lightweight
profile with the pinned images and runs typecheck, lint and all projects. The suite is split
into six jobs, each with its own stack, because four workers and the stack compete for the
runner's four cores: `api-1` to `api-3` split the API project in three, `ui-1` to `ui-3` the
browser projects (`ui` and `journeys`). Only the browser jobs install Chromium, from a cache
keyed on the Playwright version. The stack starts with `ci/fast-timers.compose.yml` on top of the
lightweight profile: card settlement after 3 s instead of 10 s and event-feed polls every second
instead of every 5 s, which shortens the tests that wait for background work. The tests poll for
state, so they pass with the default timers too. Each job uploads a blob report (results, traces and
screenshots), and the `report` job merges the six into one HTML report: the artifact
`playwright-report` and a summary on the run page (counts, failed and flaky tests).
A run of `main` (a push, the nightly run at 03:30 UTC, or a manual run with the default
`localstack_ref`) publishes that report to
[GitHub Pages](https://slawekradzyminski.github.io/awesome-localstack-e2e-tests/), replacing the
previous one; no history is kept. Pull requests do not publish. To test a new image pin before
it reaches `main`, run the workflow by hand with `localstack_ref`.
A change that touches only Markdown files (README, AGENTS.md, `bugs/*.md`) skips the stack
and the suite; the run still concludes successfully. A newer push to the same branch or pull
request cancels the running workflow, and each job is limited to 15 minutes.
