import { expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { test } from '@support/planted/fulfilment';

test.describe('B30 returnable quantity', { tag: ['@planted', '@fulfilment'] }, () => {
  test('B30 an item that is already being returned cannot be returned again', async ({ shopper, fulfilment }) => {
    // given
    const { product, order } = await shopper.placeOrder(30);
    await fulfilment.deliver(shopper, order.id);
    await fulfilment.requestReturn(shopper, order.id, product.id);

    // when
    const response = await fulfilment.returnsOf(shopper).create(order.id, [{ productId: product.id, quantity: 1 }]);

    // then
    await expect(response, 'Second return of the same item').toHaveStatus(expected({ normal: 409, planted: 201 }));
  });
});
