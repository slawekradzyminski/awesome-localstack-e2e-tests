import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { WishlistClient, type WishlistItemDto } from '@support/planted/backend';

test.describe('B14 wishlist order', { tag: ['@planted', '@catalog'] }, () => {
  test('B14 the wishlist shows the most recently added product first', async ({ api, shopper }) => {
    // given
    const wishlist = new WishlistClient(api.request, shopper.token);
    const [first, second, third] = [await api.createProduct(), await api.createProduct(), await api.createProduct()];
    for (const product of [first, second, third]) {
      await expect(await wishlist.add(product.id), `Add product ${product.id} to the wishlist`).toHaveStatus(201);
    }

    // when
    const response = await wishlist.list();

    // then
    await expect(response, 'Read the wishlist').toHaveStatus(200);
    const items: WishlistItemDto[] = await response.json();
    expect(items.map((item) => item.productId)).toEqual(expected({
      normal: [third.id, second.id, first.id],
      planted: [first.id, second.id, third.id],
    }));
  });
});
