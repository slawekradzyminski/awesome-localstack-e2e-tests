import { test, expect } from '@fixtures';
import { ASYNC_TIMEOUT, POLL_INTERVALS } from '@config';
import { expected } from '@support/bug-mode';

test.describe('B39 full refund state', { tag: ['@planted', '@payments'] }, () => {
  test('B39 cancelling a paid order leaves its payment REFUNDED', { tag: '@slow' }, async ({ shopper }) => {
    // given
    const { order } = await shopper.placeOrder(40);
    const payment = await shopper.payAndWaitForPaid(order.id);

    // when
    const response = await shopper.orders.cancel(order.id);

    // then
    await expect(response, `Cancel order ${order.id}`).toHaveStatus(200);
    await expect.poll(async () => (await shopper.getPayment(payment.id)).refundedAmount,
      { message: 'the whole payment is refunded', timeout: ASYNC_TIMEOUT, intervals: POLL_INTERVALS }).toBe(40);
    expect((await shopper.getPayment(payment.id)).status).toBe(expected({ normal: 'REFUNDED', planted: 'PARTIALLY_REFUNDED' }));
  });
});
