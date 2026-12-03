import { test, expect } from '@fixtures';
import { ASYNC_TIMEOUT, POLL_INTERVALS } from '@config';
import { expected } from '@support/bug-mode';
import { InboxReceiver } from '@support/webhooks';

test.describe('B42 webhook event type matching', { tag: ['@planted', '@webhooks'] }, () => {
  test('B42 a webhook subscribed to order.paid gets no other order events', { tag: '@slow' }, async ({ shopper }) => {
    // given
    const paidOnly = await InboxReceiver.subscribe(shopper, ['order.paid']);
    const cancelled = await InboxReceiver.subscribe(shopper, ['order.cancelled']);
    const { order } = await shopper.placeOrder(30);

    // when
    await expect(await shopper.orders.cancel(order.id), `Cancel order ${order.id}`).toHaveStatus(200);

    // then
    await expect.poll(async () => (await cancelled.publishedEvents('order.cancelled', order.id)).length,
      { message: 'order.cancelled is published', timeout: ASYNC_TIMEOUT, intervals: POLL_INTERVALS }).toBe(1);
    const published = (await paidOnly.deliveries())
      .filter((delivery) => (JSON.parse(delivery.payload) as { data: { orderId?: number } }).data.orderId === order.id)
      .map((delivery) => delivery.eventType)
      .sort();
    expect(published).toEqual(expected({ normal: [], planted: ['order.cancelled', 'order.created'] }));
  });
});
