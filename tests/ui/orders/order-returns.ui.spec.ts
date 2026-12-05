import { expect } from '@fixtures';
import { test } from '@support/planted/fulfilment';

// The order page lists the order's own returns and only offers units that are still returnable.
test.describe('order details - returns', { tag: ['@fulfilment', '@slow'] }, () => {
  test('a fully returned order lists its refunded return and offers no new return', async ({ shopper, fulfilment, orderDetailsPage }) => {
    // given
    const { order, product } = await shopper.placeOrder(20);
    await fulfilment.deliver(shopper, order.id);
    const rma = await fulfilment.requestReturn(shopper, order.id, product.id);
    await fulfilment.approve(rma.id);
    const refunded = await fulfilment.receiveAndRefund(rma);

    // when
    await orderDetailsPage.goto(order.id);

    // then
    const { returns } = orderDetailsPage;
    await expect(returns.status(rma.id)).toHaveText('REFUNDED');
    await expect(returns.refund(rma.id)).toHaveText(`Refunded $${refunded.refundAmount!.toFixed(2)}`);
    await expect(returns.noneLeft).toHaveText('Every unit of this order is already in a return, so there is nothing left to return.');
    await expect(returns.openButton).toBeHidden();
  });

  test('the return form offers only the units that are not returned yet', async ({ shopper, fulfilment, orderDetailsPage }) => {
    // given
    const { product } = await shopper.fillCart({ price: 15 }, 2);
    const order = await shopper.checkout();
    await fulfilment.deliver(shopper, order.id);
    const rma = await fulfilment.requestReturn(shopper, order.id, product.id);
    await orderDetailsPage.goto(order.id);

    // when
    await orderDetailsPage.returns.open();

    // then
    const { returns } = orderDetailsPage;
    await expect(returns.refund(rma.id)).toHaveText(`Estimated refund $${rma.estimatedRefund.toFixed(2)}`);
    await expect(returns.line(product.id)).toContainText('(bought 2, 1 returnable)');
  });
});
