import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { AdminOrderListPage } from '@pages/admin/admin-order-list.page';
import { AdminOrderListPaging } from '@pages/planted/frontend';

const PAGE_SIZE = 10;

test.describe('B24 admin order filter page', { tag: ['@planted', '@admin'] }, () => {
  test('B24 changing the status filter goes back to page 1', async ({ shopper, adminPage }) => {
    // given: more than one page of orders, the list on page 2
    for (let placed = 0; placed <= PAGE_SIZE; placed++) await shopper.placeOrder(10);
    const orders = new AdminOrderListPage(adminPage);
    const paging = new AdminOrderListPaging(adminPage);
    await orders.goto();
    await paging.nextPage();
    await expect(paging.pageInfo).toHaveText(/^Page 2 of \d+$/);

    // when
    await orders.statusFilter.selectOption('PENDING');

    // then
    await expect(paging.pageInfo).toHaveText(expected({ normal: /^Page 1 of \d+$/, planted: /^Page 2 of \d+$/ }));
  });
});
