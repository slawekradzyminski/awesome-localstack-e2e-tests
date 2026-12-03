import { expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { test } from '@support/planted/fulfilment';

const HOUR_MS = 3_600_000;

test.describe('B34 purchase order expected date', { tag: ['@planted', '@inventory', '@admin'] }, () => {
  test('B34 a supplier with a 7-day lead time is expected 7 days after submission', async ({ api, fulfilment }) => {
    // given
    const product = await api.createProduct();
    const supplier = await fulfilment.supplier(7);

    // when
    const purchaseOrder = await fulfilment.submitPurchaseOrder(supplier.id, product.id, 5);

    // then
    const leadTimeHours = (Date.parse(`${purchaseOrder.expectedAt}Z`) - Date.parse(`${purchaseOrder.submittedAt}Z`)) / HOUR_MS;
    expect(leadTimeHours).toBe(expected({ normal: 7 * 24, planted: 7 }));
  });
});
