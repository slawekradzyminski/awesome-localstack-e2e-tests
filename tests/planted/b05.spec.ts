import { expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { test } from '@support/planted/backend';
import type { CartDto } from '@models/cart';

test.describe('B05 percentage coupon rounding', { tag: ['@planted', '@coupons'] }, () => {
  test('B05 15% of 33.33 rounds half-up to 5.00 off', async ({ shopper, coupons }) => {
    // given
    await shopper.fillCart({ price: 11.11 }, 3);
    const coupon = await coupons.create({ type: 'PERCENTAGE', value: 15 });

    // when
    const response = await coupons.apply(shopper, coupon.code);

    // then
    await expect(response, 'Apply the coupon').toHaveStatus(200);
    const cart: CartDto = await response.json();
    expect(cart.totalPrice).toBe(33.33);
    expect(cart.discountAmount).toBe(expected({ normal: 5, planted: 4.99 }));
  });
});
