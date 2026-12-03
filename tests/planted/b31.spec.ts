import { expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { test } from '@support/planted/fulfilment';

test.describe('B31 damaged returns', { tag: ['@planted', '@fulfilment'] }, () => {
  test('B31 a returned item received as DAMAGED does not go back into stock', async ({ admin, shopper, fulfilment }) => {
    // given
    const { product, order } = await shopper.placeOrder(30);
    await fulfilment.deliver(shopper, order.id);
    const rma = await fulfilment.requestReturn(shopper, order.id, product.id);
    await fulfilment.approve(rma.id);
    const returnsAdmin = await fulfilment.returnsAdmin();

    // when
    const response = await returnsAdmin.receive(rma.id, [{ productId: product.id, condition: 'DAMAGED' }]);

    // then
    await expect(response, `Receive return ${rma.id}`).toHaveStatus(200);
    const [latest] = await admin.movementsOf(product.id);
    expect(latest.type).toBe(expected({ normal: 'ORDER_DEDUCTED', planted: 'RETURN_RESTOCKED' }));
    await admin.waitForStock(product.id, expected({ normal: 49, planted: 50 }));
  });
});
