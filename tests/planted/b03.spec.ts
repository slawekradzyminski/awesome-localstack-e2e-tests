import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { createSearchProduct, names, searchProducts, searchToken } from '@support/search';

test.describe('B03 maximum price filter', { tag: ['@planted', '@search'] }, () => {
  test('B03 a product priced exactly at the maximum price is listed', async ({ api, shopper }) => {
    // given
    const token = searchToken();
    await createSearchProduct(api, { name: `${token} lamp`, category: token, price: 42.5 });

    // when
    const result = await searchProducts(shopper.search, { q: token, maxPrice: 42.5 });

    // then
    expect(names(result)).toEqual(expected({ normal: [`${token} lamp`], planted: [] }));
  });
});
