import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { readCart } from '@support/tenders';

test.describe('B09 cart item count', { tag: ['@planted', '@cart'] }, () => {
  test('B09 the cart counts units: 3 of A and 1 of B are 4 items', async ({ shopper }) => {
    // given
    await shopper.fillCart({ price: 10 }, 3);
    await shopper.fillCart({ price: 15 }, 1);

    // when
    const cart = await readCart(shopper);

    // then
    expect(cart.totalItems).toBe(expected({ normal: 4, planted: 2 }));
  });
});
