import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { createSearchProduct, names, searchProducts, searchToken } from '@support/search';

test.describe('B04 search pagination', { tag: ['@planted', '@search'] }, () => {
  test('B04 page 2 continues where page 1 ends', async ({ api, shopper }) => {
    // given: four products, two per page by name
    const token = searchToken();
    for (const letter of ['a', 'b', 'c', 'd']) {
      await createSearchProduct(api, { name: `${token} ${letter}`, category: token });
    }

    // when
    const first = await searchProducts(shopper.search, { q: token, sort: 'name_asc', size: 2, page: 0 });
    const second = await searchProducts(shopper.search, { q: token, sort: 'name_asc', size: 2, page: 1 });

    // then
    expect(names(first)).toEqual([`${token} a`, `${token} b`]);
    expect(names(second)).toEqual(expected({ normal: [`${token} c`, `${token} d`], planted: [`${token} d`] }));
  });
});
