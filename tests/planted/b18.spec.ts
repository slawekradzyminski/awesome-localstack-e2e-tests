import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { CartRow, Toast } from '@pages/planted/frontend';

test.describe('B18 failed quantity update', { tag: ['@planted', '@cart'] }, () => {
  test('B18 a rejected quantity goes back to the saved one', async ({ shopper, otherShopper, shopperPage, cartPage }) => {
    // given: two in stock, one in the cart, the row raised to two
    const { product } = await shopper.fillCart({ stockQuantity: 2 }, 1);
    const row = new CartRow(shopperPage, product.id);
    const toast = new Toast(shopperPage);
    await cartPage.goto();
    await row.increase();
    await expect(row.quantity).toHaveText('2');
    // and another customer buys one of the two
    await otherShopper.addToCart(product, 1);
    await otherShopper.checkout();

    // when
    await row.saveQuantity();

    // then
    await expect(toast.description).toHaveText('Only 1 left in stock.');
    await expect(row.quantity).toHaveText(expected({ normal: '1', planted: '2' }));
  });
});
