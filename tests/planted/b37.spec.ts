import { test, expect } from '@fixtures';
import { TEST_CARDS } from '@api/payments.client';
import { expected } from '@support/bug-mode';

test.describe('B37 insufficient-funds test card', { tag: ['@planted', '@payments'] }, () => {
  test('B37 the insufficient-funds test card fails and the order stays PENDING', async ({ shopper }) => {
    // given
    const { order } = await shopper.placeOrder(20);

    // when
    const payment = await shopper.pay(order.id, TEST_CARDS.insufficientFunds);

    // then
    expect(payment).toMatchObject(expected({
      normal: { status: 'FAILED', failureCode: 'INSUFFICIENT_FUNDS' },
      planted: { status: 'CAPTURED', failureCode: null },
    }));
    await shopper.waitForOrderStatus(order.id, expected({ normal: 'PENDING', planted: 'PAID' }));
  });
});
