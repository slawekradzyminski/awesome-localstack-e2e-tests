import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { InventoryItemClient, type InventoryItemDto } from '@support/planted/backend';

test.describe('B02 low-stock status', { tag: ['@planted', '@inventory'] }, () => {
  test('B02 stock equal to the low-stock threshold is LOW_STOCK', async ({ api }) => {
    // given
    const product = await api.createProduct({ stockQuantity: 5 });
    const inventory = new InventoryItemClient(api.request, await api.getAdminToken());

    // when
    const response = await inventory.item(product.id, 5);

    // then
    await expect(response, 'Inventory item').toHaveStatus(200);
    const item: InventoryItemDto = await response.json();
    expect(item.availableQuantity).toBe(5);
    expect(item.stockStatus).toBe(expected({ normal: 'LOW_STOCK', planted: 'IN_STOCK' }));
  });
});
