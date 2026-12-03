import { expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { test } from '@support/planted/fulfilment';

test.describe('B29 stock restore on cancellation', { tag: ['@planted', '@inventory'] }, () => {
  test('B29 cancelling an order puts every ordered unit back in stock', async ({ admin, shopper }) => {
    // given
    const { product } = await shopper.fillCart({ stockQuantity: 20 }, 3);
    const order = await shopper.checkout();
    await admin.waitForStock(product.id, 17);

    // when
    const response = await shopper.orders.cancel(order.id);

    // then
    await expect(response, `Cancel order ${order.id}`).toHaveStatus(200);
    const [restored] = await admin.waitForRestoredMovements(product.id, order.id);
    expect(restored.delta).toBe(expected({ normal: 3, planted: 1 }));
    await admin.waitForStock(product.id, expected({ normal: 20, planted: 18 }));
  });
});
