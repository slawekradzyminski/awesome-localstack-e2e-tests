import { expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { test } from '@support/planted/fulfilment';

test.describe('B32 return refund with a coupon', { tag: ['@planted', '@fulfilment', '@coupons'] }, () => {
  test('B32 returning one of two items bought with a 10% coupon refunds 90% of its price', async ({ shopper, fulfilment }) => {
    // given: 2 x 20.00 with 10% off, 36.00 paid
    const { product } = await shopper.fillCart({ price: 20 }, 2);
    await fulfilment.applyPercentCoupon(shopper, 10);
    const order = await shopper.checkout();
    expect(order.totalAmount).toBe(36);
    await fulfilment.deliver(shopper, order.id);

    // when
    const rma = await fulfilment.requestReturn(shopper, order.id, product.id, 1);

    // then
    expect(rma.estimatedRefund).toBe(expected({ normal: 18, planted: 20 }));
  });
});
