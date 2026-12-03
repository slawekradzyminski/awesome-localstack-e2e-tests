import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import type { OrderDto } from '@models/order';
import type { PageDto } from '@models/page';

test.describe('B11 order status filter', { tag: ['@planted', '@orders'] }, () => {
  test('B11 the PENDING filter lists only pending orders', async ({ shopper }) => {
    // given
    const { order: cancelled } = await shopper.placeOrder(14);
    await expect(await shopper.orders.cancel(cancelled.id), 'Cancel the first order').toHaveStatus(200);
    const { order: pending } = await shopper.placeOrder(16);

    // when
    const response = await shopper.orders.getMine({ status: 'PENDING' });

    // then
    await expect(response, 'My PENDING orders').toHaveStatus(200);
    const page: PageDto<OrderDto> = await response.json();
    expect(page.content.map((order) => order.id).sort((a, b) => a - b))
      .toEqual(expected({ normal: [pending.id], planted: [cancelled.id, pending.id] }));
    expect(page.totalElements).toBe(expected({ normal: 1, planted: 2 }));
  });
});
