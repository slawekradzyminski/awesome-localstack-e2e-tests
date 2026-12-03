import { test, expect } from '@fixtures';
import { TEST_CARDS } from '@api/payments.client';
import { expected } from '@support/bug-mode';

test.describe('B38 3-D Secure code', { tag: ['@planted', '@payments'] }, () => {
  test('B38 a wrong 3-D Secure code fails the payment', async ({ shopper }) => {
    // given
    const { order } = await shopper.placeOrder(55);
    const challenge = await shopper.pay(order.id, TEST_CARDS.threeDs);

    // when
    const response = await shopper.payments.submit3ds(challenge.id, '000000');

    // then
    await expect(response, '3-D Secure answer 000000').toHaveStatus(200);
    expect(await response.json()).toMatchObject(expected({
      normal: { status: 'FAILED', failureCode: 'THREE_DS_FAILED' },
      planted: { status: 'CAPTURED', failureCode: null },
    }));
  });
});
