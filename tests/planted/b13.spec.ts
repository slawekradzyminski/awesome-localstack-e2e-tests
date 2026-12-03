import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { addresses } from '@support/addresses';

test.describe('B13 order VAT', { tag: ['@planted', '@tax'] }, () => {
  test('B13 the order keeps the VAT of the checkout preview', async ({ shopper }) => {
    // given
    await shopper.fillCart({ price: 100 });
    const preview = await shopper.tenders.taxPreview('PL');
    await expect(preview, 'Tax preview for Poland').toHaveStatus(200);
    expect(await preview.json()).toMatchObject({ taxAmount: 18.7, netAmount: 81.3 });

    // when
    const order = await shopper.checkout(addresses.poland);

    // then
    expect(order).toMatchObject({
      totalAmount: 100,
      taxRate: 23,
      taxAmount: expected({ normal: 18.7, planted: 23 }),
      netAmount: expected({ normal: 81.3, planted: 77 }),
    });
  });
});
