import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { readCart } from '@support/tenders';

test.describe('B08 add to cart', { tag: ['@planted', '@cart'] }, () => {
  test('B08 adding a product already in the cart adds to its quantity', async ({ shopper }) => {
    // given
    const { product } = await shopper.fillCart({ price: 10 }, 2);

    // when
    await shopper.addToCart(product, 1);

    // then
    const cart = await readCart(shopper);
    expect(cart.items).toEqual([expect.objectContaining({ productId: product.id, quantity: expected({ normal: 3, planted: 1 }) })]);
  });
});
