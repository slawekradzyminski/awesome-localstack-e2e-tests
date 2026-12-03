import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { CartRow } from '@pages/planted/frontend';

test.describe('B17 cart quantity limit', { tag: ['@planted', '@cart'] }, () => {
  test('B17 "+" is disabled once the cart holds the whole stock', async ({ shopper, shopperPage, cartPage }) => {
    // given
    const { product } = await shopper.fillCart({ stockQuantity: 2 }, 2);
    const row = new CartRow(shopperPage, product.id);

    // when
    await cartPage.goto();

    // then
    await expect(row.quantity).toHaveText('2');
    await expect(row.increaseButton).toBeEnabled({ enabled: expected({ normal: false, planted: true }) });
  });
});
