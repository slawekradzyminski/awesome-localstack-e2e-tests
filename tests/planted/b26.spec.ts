import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { createSearchProduct, searchToken } from '@support/search';
import { Toast } from '@pages/planted/frontend';

test.describe('B26 product card after "Add to Cart"', { tag: ['@planted', '@catalog'] }, () => {
  test('B26 the product card shows the cart quantity right after "Add to Cart"', async ({ api, shopperPage, productSearchPage }) => {
    // given
    const token = searchToken();
    const product = await createSearchProduct(api, { name: `Lamp ${token}`, category: 'Lighting' });
    await productSearchPage.goto({ q: token });
    const card = productSearchPage.product(product.name);
    await expect(card.addButton).toHaveText('Add to Cart');

    // when
    await card.addToCart();

    // then
    await expect(new Toast(shopperPage).title).toHaveText('Added to cart');
    await expect(card.addButton).toHaveText(expected({ normal: 'Update Cart', planted: 'Add to Cart' }));
    await expect(card.cartQuantity).toHaveText(expected({ normal: ['1 in cart'], planted: [] }));
  });
});
