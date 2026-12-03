import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';

test.describe('B12 gift card code case', { tag: ['@planted', '@gift-cards'] }, () => {
  test('B12 a gift card code typed in lower case is found', async ({ admin, shopper }) => {
    // given
    const card = await admin.issueGiftCard({ amount: 25 });

    // when
    const response = await shopper.giftCards.balance(card.code.toLowerCase());

    // then
    await expect(response, 'Balance of the lower-case code').toHaveStatus(expected({ normal: 200, planted: 400 }));
    expect(await response.json()).toMatchObject(expected<Record<string, unknown>>({
      normal: { code: card.code, balance: 25 },
      planted: { message: 'Gift card code must look like GC-XXXX-XXXX-XXXX' },
    }));
  });
});
