import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';

test.describe('B21 ZIP+4 postcode', { tag: ['@planted', '@orders'] }, () => {
  test('B21 checkout accepts the ZIP+4 postcode 12345-6789', async ({ shopper, shopperPage, checkoutPage }) => {
    // given
    await shopper.fillCart({ price: 100 });
    await checkoutPage.goto();
    await checkoutPage.fillAddress({ street: '1 Main St', city: 'Springfield', state: 'IL', zipCode: '12345-6789', country: 'US' });

    // when
    await checkoutPage.submitButton.click();

    // then
    await expect(shopperPage).toHaveURL(expected({ normal: /\/orders\/\d+/, planted: /\/checkout$/ }));
    await expect(shopperPage.getByTestId('checkout-zip-error'))
      .toHaveText(expected({ normal: [], planted: ['Invalid postal/zip code format'] }));
  });
});
