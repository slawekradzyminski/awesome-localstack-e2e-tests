import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { createSearchProduct, searchToken } from '@support/search';

test.describe('B23 search result counter', { tag: ['@planted', '@search'] }, () => {
  test('B23 a search with 5 results says "Showing 1–5 of 5"', async ({ api, productSearchPage }) => {
    // given
    const token = searchToken();
    await Promise.all([1, 2, 3, 4, 5].map((n) => createSearchProduct(api, { name: `Item ${n} ${token}`, category: 'Lighting' })));

    // when
    await productSearchPage.goto({ q: token });

    // then
    await expect(productSearchPage.productNames).toHaveCount(5);
    await expect(productSearchPage.summary).toHaveText(expected({ normal: 'Showing 1–5 of 5', planted: 'Showing 1–12 of 5' }));
  });
});
