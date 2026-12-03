import { expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { test } from '@support/planted/backend';

test.describe('B06 coupon expiry', { tag: ['@planted', '@coupons'] }, () => {
  test('B06 a coupon valid for another 30 minutes is accepted', async ({ shopper, coupons }) => {
    // given
    await shopper.fillCart({ price: 20 });
    const validUntil = new Date(Date.now() + 30 * 60_000).toISOString();
    const coupon = await coupons.create({ type: 'PERCENTAGE', value: 10, validUntil });

    // when
    const response = await coupons.apply(shopper, coupon.code);

    // then
    await expect(response, 'Apply the coupon').toHaveStatus(expected({ normal: 200, planted: 400 }));
  });
});
