import { expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { addresses } from '@support/addresses';
import { test } from '@support/planted/fulfilment';

test.describe('B28 checkout stock', { tag: ['@planted', '@inventory'] }, () => {
  test('B28 the last units in stock can be bought', async ({ api, admin, shopper }) => {
    // given
    const product = await api.createProduct({ stockQuantity: 3 });
    await shopper.addToCart(product, 3);

    // when
    const response = await shopper.orders.create(addresses.poland);

    // then
    await expect(response, 'Checkout of every unit in stock').toHaveStatus(expected({ normal: 201, planted: 409 }));
    await admin.waitForStock(product.id, expected({ normal: 0, planted: 3 }));
  });
});
