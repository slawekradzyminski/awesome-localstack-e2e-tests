import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { toolChat } from '@support/planted/services';

test.describe('B51 product tool page size', { tag: ['@planted', '@llm'] }, () => {
  test('B51 the product tool returns as many products as asked for', async ({ api, shopper }) => {
    // given
    await Promise.all(Array.from({ length: 5 }, () => api.createProduct({ category: 'Electronics', stockQuantity: 10 })));

    // when
    const { list } = await toolChat(shopper, 'Walk me through a two-step catalog lookup where you narrate between tool calls');

    // then
    expect(list.size).toBe(5);
    expect(list.products).toHaveLength(expected({ normal: 5, planted: 4 }));
  });
});
