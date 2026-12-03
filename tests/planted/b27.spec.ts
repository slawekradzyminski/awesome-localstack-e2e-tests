import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { AdminOrderListPaging } from '@pages/planted/frontend';

test.describe('B27 client-side role guard', { tag: ['@planted', '@security'] }, () => {
  test('B27 a customer opening /admin/orders is sent to the home page', async ({ shopperPage }) => {
    // given
    const paging = new AdminOrderListPaging(shopperPage);

    // when
    await shopperPage.goto('/admin/orders');

    // then
    await expect(shopperPage).toHaveURL(expected({ normal: /:\/\/[^/]+\/$/, planted: /\/admin\/orders$/ }));
    await expect(paging.error).toHaveCount(expected({ normal: 0, planted: 1 }));
  });
});
