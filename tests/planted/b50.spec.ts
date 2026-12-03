import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { toolChat } from '@support/planted/services';

test.describe('B50 in-stock product tool', { tag: ['@planted', '@llm'] }, () => {
  test('B50 the "in stock" tool lists only products in stock', async ({ api, shopper }) => {
    // given
    const inStock = await api.createProduct({ category: 'Smart-Home', stockQuantity: 5 });
    const soldOut = await api.createProduct({ category: 'Smart-Home', stockQuantity: 0 });

    // when
    const { list } = await toolChat(shopper, 'Do we have any smart home devices in stock?');

    // then
    const listed = list.products.map((product) => product.id).filter((id) => id === inStock.id || id === soldOut.id).sort((a, b) => a - b);
    expect(listed).toEqual(expected({ normal: [inStock.id], planted: [inStock.id, soldOut.id] }));
  });
});
