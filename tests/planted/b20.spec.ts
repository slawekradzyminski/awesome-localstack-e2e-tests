import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { createSearchProduct, searchToken } from '@support/search';

// EUR (1 EUR = 1.08 USD) is seeded and never changed by tests.
test.describe('B20 display currency rounding', { tag: ['@planted', '@currencies'] }, () => {
  test('B20 $19.99 is shown as €18.51 like the conversion API', async ({ api, productSearchPage, currencySelector }) => {
    // given: 19.99 / 1.08 = 18.509...
    const token = searchToken();
    await createSearchProduct(api, { name: `Cable ${token}`, category: 'Audio', price: 19.99 });
    await productSearchPage.goto({ q: token });
    await expect(productSearchPage.productPrices).toHaveText(['$19.99']);

    // when
    await currencySelector.choose('EUR');

    // then
    await expect(productSearchPage.productPrices).toHaveText([expected({ normal: '€18.51', planted: '€18.50' })]);
  });
});
