import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';

test.describe('B22 pay button format', { tag: ['@planted', '@payments'] }, () => {
  test('B22 the pay button shows "Pay $1,029.90"', async ({ shopper, paymentPage }) => {
    // given
    const { order } = await shopper.placeOrder(1029.9);

    // when
    await paymentPage.goto(order.id);

    // then
    await expect(paymentPage.amountDue).toHaveText('$1,029.90');
    await expect(paymentPage.cardForm.submitButton).toHaveText(expected({ normal: 'Pay $1,029.90', planted: 'Pay $1029.9' }));
  });
});
