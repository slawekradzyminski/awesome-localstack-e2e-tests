import { randomUUID } from 'node:crypto';
import { expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { test } from '@support/planted/fulfilment';

test.describe('B33 purchase order receipt', { tag: ['@planted', '@inventory', '@admin'] }, () => {
  test('B33 receiving exactly the outstanding quantity completes the purchase order', async ({ api, admin, fulfilment }) => {
    // given
    const product = await api.createProduct({ stockQuantity: 2 });
    const supplier = await fulfilment.supplier(3);
    const purchaseOrder = await fulfilment.submitPurchaseOrder(supplier.id, product.id, 10);

    // when
    const response = await admin.purchasing.receive(purchaseOrder.id, { requestId: randomUUID(), lines: [{ productId: product.id, quantity: 10 }] });

    // then
    await expect(response, 'Receipt of the outstanding 10 units').toHaveStatus(expected({ normal: 200, planted: 409 }));
    await admin.waitForStock(product.id, expected({ normal: 12, planted: 2 }));
  });
});
