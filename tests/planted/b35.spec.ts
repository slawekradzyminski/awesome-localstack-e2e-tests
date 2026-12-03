import { test, expect } from '@fixtures';
import { TEST_CARDS, card } from '@api/payments.client';
import { expected } from '@support/bug-mode';

test.describe('B35 card expiry', { tag: ['@planted', '@payments'] }, () => {
  test('B35 a card that expires at the end of the current month is accepted', async ({ shopper }) => {
    // given
    const { order } = await shopper.placeOrder(20);
    const now = new Date();

    // when
    const response = await shopper.payments.create({
      orderId: order.id,
      card: card(TEST_CARDS.visa, { expiryMonth: now.getMonth() + 1, expiryYear: now.getFullYear() }),
    });

    // then
    await expect(response, 'Payment with a card expiring this month').toHaveStatus(expected({ normal: 201, planted: 400 }));
    expect(await response.json()).toMatchObject(expected<Record<string, unknown>>({ normal: { status: 'CAPTURED' }, planted: { message: 'Card has expired' } }));
  });
});
