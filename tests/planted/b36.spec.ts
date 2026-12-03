import { test, expect } from '@fixtures';
import { card } from '@api/payments.client';
import { expected } from '@support/bug-mode';

const AMEX = '378282246310005';

test.describe('B36 four-digit CVC', { tag: ['@planted', '@payments'] }, () => {
  test('B36 an Amex card with a four-digit CVC is accepted', async ({ shopper }) => {
    // given
    const { order } = await shopper.placeOrder(20);

    // when
    const response = await shopper.payments.create({ orderId: order.id, card: card(AMEX, { cvc: '1234' }) });

    // then
    await expect(response, 'Payment with a four-digit CVC').toHaveStatus(expected({ normal: 201, planted: 400 }));
    expect(await response.json()).toMatchObject(expected<Record<string, unknown>>({
      normal: { status: 'CAPTURED', cardLast4: '0005' },
      planted: { 'card.cvc': 'CVC must be 3 or 4 digits' },
    }));
  });
});
