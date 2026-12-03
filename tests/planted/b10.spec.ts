import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';

test.describe('B10 order ownership', { tag: ['@planted', '@orders', '@security'] }, () => {
  test('B10 a customer cannot open another customer\'s order', async ({ shopper, otherShopper }) => {
    // given
    const { order } = await shopper.placeOrder(25);

    // when
    const response = await otherShopper.orders.getById(order.id);

    // then
    await expect(response, 'Another customer reads the order').toHaveStatus(expected({ normal: 404, planted: 200 }));
  });
});
