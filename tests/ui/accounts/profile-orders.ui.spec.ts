import { test, expect } from '@fixtures';
import { ProfilePage } from '@pages/account/profile.page';

test.describe('profile - order list', { tag: ['@orders'] }, () => {
  test('counts the units of an order, not its lines', async ({ shopper, shopperPage }) => {
    // given
    await shopper.fillCart({ price: 12 }, 2);
    const order = await shopper.checkout();
    const profilePage = new ProfilePage(shopperPage);

    // when
    await profilePage.goto();

    // then
    await expect(profilePage.itemsCount(order.id)).toHaveText('2 items');
  });
});
