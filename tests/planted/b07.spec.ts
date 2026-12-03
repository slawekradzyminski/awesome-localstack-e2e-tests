import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';

test.describe('B07 delivered order status', { tag: ['@planted', '@orders'] }, () => {
  test('B07 a DELIVERED order cannot go back to SHIPPED', async ({ shopper, admin }) => {
    // given
    const { order } = await shopper.placeOrder(12);
    await expect(await admin.orders.updateStatus(order.id, 'DELIVERED'), 'Set DELIVERED').toHaveStatus(200);

    // when
    const response = await admin.orders.updateStatus(order.id, 'SHIPPED');

    // then
    await expect(response).toHaveStatus(expected({ normal: 400, planted: 200 }));
    expect((await shopper.getOrder(order.id)).status).toBe(expected({ normal: 'DELIVERED', planted: 'SHIPPED' }));
  });
});
