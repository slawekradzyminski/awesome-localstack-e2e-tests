import { expect } from '@fixtures';
import { ASYNC_TIMEOUT, POLL_INTERVALS } from '@config';
import { expected } from '@support/bug-mode';
import { orderPayments } from '@support/payments';
import { test } from '@support/planted/fulfilment';

test.describe('B40 partial refund', { tag: ['@planted', '@payments', '@fulfilment'] }, () => {
  test('B40 returning one of two items refunds its price to the cent', { tag: '@slow' }, async ({ shopper, fulfilment }) => {
    // given: 2 x 12.99 paid by card and delivered
    const { product } = await shopper.fillCart({ price: 12.99 }, 2);
    const order = await shopper.checkout();
    await fulfilment.deliver(shopper, order.id);
    const [payment] = await orderPayments(shopper, order.id);
    const rma = await fulfilment.requestReturn(shopper, order.id, product.id, 1);
    await fulfilment.approve(rma.id);

    // when
    const refunded = await fulfilment.receiveAndRefund(rma);

    // then
    expect(refunded.refundAmount).toBe(12.99);
    await expect.poll(async () => (await shopper.getPayment(payment.id)).refundedAmount,
      { message: 'the card refund of the returned item', timeout: ASYNC_TIMEOUT, intervals: POLL_INTERVALS })
      .toBe(expected({ normal: 12.99, planted: 12 }));
  });
});
