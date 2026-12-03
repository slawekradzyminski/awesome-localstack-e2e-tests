import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';

test.describe('B25 VAT preview message', { tag: ['@planted', '@tax'] }, () => {
  test('B25 an unknown country is checked out without VAT', async ({ shopper, checkoutPage }) => {
    // given
    await shopper.fillCart({ price: 100 });
    await checkoutPage.goto();

    // when
    await checkoutPage.country.fill('Atlantis');

    // then
    await expect(checkoutPage.taxUnavailable).toHaveText(expected({
      normal: 'No VAT rate for "Atlantis"; the order is placed without VAT.',
      planted: 'VAT preview is unavailable right now.',
    }));
  });
});
