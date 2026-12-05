import { test, expect } from '@fixtures';
import { randomUUID } from 'node:crypto';
import { AdminCouponsClient, CartCouponClient } from '@api/coupons.client';
import type { CouponDto } from '@models/coupon';

// EUR (1 EUR = 1.08 USD) is seeded and never changed by tests.
test.describe('coupon minimum order amount', { tag: ['@coupons', '@currencies'] }, () => {
  let coupon: CouponDto | undefined;

  test.afterEach(async ({ api, shopper }) => {
    await expect(await new CartCouponClient(api.request, shopper.token).remove(), 'Remove the coupon from the cart').toHaveStatus([200, 204]);
    if (coupon) {
      const coupons = new AdminCouponsClient(api.request, await api.getAdminToken());
      await expect(await coupons.remove(coupon.id), `Delete test coupon ${coupon.id}`).toHaveStatus(204);
    }
  });

  test('states the minimum with its currency, in the display currency', async ({ api, shopper, cartPage, currencySelector }) => {
    // given a $20 OFF coupon for orders of at least $100.00 and a $44.99 cart
    const code = `MIN-${randomUUID().slice(0, 8)}`.toUpperCase();
    const created = await new AdminCouponsClient(api.request, await api.getAdminToken())
      .create({ code, type: 'FIXED_AMOUNT', value: 20, minOrderAmount: 100 });
    await expect(created, 'Create the coupon').toHaveStatus(201);
    coupon = await created.json();
    await shopper.fillCart({ price: 44.99 });
    await cartPage.goto();

    // when
    await cartPage.coupon.apply(code);

    // then
    await expect(cartPage.coupon.error).toHaveText('Order subtotal must be at least $100.00');

    // when
    await currencySelector.choose('EUR');

    // then: 100 / 1.08 = 92.59
    await expect(cartPage.coupon.error).toHaveText('Order subtotal must be at least €92.59');
  });
});
