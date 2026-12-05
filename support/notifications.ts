import { NotificationsClient } from '@api/notifications.client';
import { ASYNC_TIMEOUT, POLL_INTERVALS } from '@config';
import { expect } from '@support/expect';
import { step } from '@support/step';
import type { NotificationTemplate, OutboxEmailDto } from '@models/notification';
import type { ApiTestContext } from './api-test-context';
import type { Shopper } from './shopper';

type OutboxPayload = OutboxEmailDto['payload'];

async function outboxEmailsOf(api: ApiTestContext, shopper: Shopper, template: NotificationTemplate, orderId: number): Promise<OutboxPayload[]> {
  const response = await new NotificationsClient(api.request, await api.getAdminToken()).outbox();
  await expect(response, 'Local notification outbox').toHaveStatus(200);
  return ((await response.json()) as OutboxEmailDto[])
    .map(sent => sent.payload)
    .filter(payload => payload.to === shopper.user.email && payload.template === template && payload.properties.orderId === String(orderId));
}

export class Notifications {
  /** The one `template` email about order `orderId` the local-outbox transport sent to the customer (administrators read it). */
  @step('wait for the {2} email about order {3}')
  static async waitForOrderEmail(api: ApiTestContext, shopper: Shopper, template: NotificationTemplate, orderId: number): Promise<OutboxPayload> {
    await expect.poll(async () => (await outboxEmailsOf(api, shopper, template, orderId)).length,
      { message: `${template} email about order ${orderId} reaches the outbox`, timeout: ASYNC_TIMEOUT, intervals: POLL_INTERVALS }).toBe(1);
    return (await outboxEmailsOf(api, shopper, template, orderId))[0];
  }
}
