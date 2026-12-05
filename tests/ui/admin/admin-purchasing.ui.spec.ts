import { test, expect } from '@fixtures';
import { AdminPurchasingPage } from '@pages/admin/admin-purchasing.page';

test.describe('admin purchasing - new purchase order', { tag: ['@inventory', '@admin'] }, () => {
  test('a quantity the warehouse cannot store shows an error message, not the error envelope', async ({ admin, adminPage }) => {
    // given
    const supplier = await admin.createSupplier();
    const purchasingPage = new AdminPurchasingPage(adminPage);
    await purchasingPage.goto();
    await purchasingPage.draftLine(supplier.id, '99999999999', '1.50');

    // when
    await purchasingPage.create.click();

    // then
    await expect(purchasingPage.draftError).toHaveText('Unable to create the purchase order.');
  });
});
