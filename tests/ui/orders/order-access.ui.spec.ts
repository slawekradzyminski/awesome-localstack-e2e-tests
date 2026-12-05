import { test, expect } from '@fixtures';

// Another customer's order looks the same as one that does not exist, over both Shop APIs.
test.describe('order details - another customer\'s order', { tag: ['@orders'] }, () => {
  test('shows "not found" over REST', async ({ otherShopper, orderDetailsPage }) => {
    // given
    const { order } = await otherShopper.placeOrder(10);

    // when
    await orderDetailsPage.gotoForeign(order.id);

    // then
    await expect(orderDetailsPage.notFound).toBeVisible();
  });

  test('shows "not found" over GraphQL instead of retrying', async ({ otherShopper, orderDetailsPage }) => {
    // given
    const { order } = await otherShopper.placeOrder(10);
    await orderDetailsPage.useGraphQl();

    // when
    await orderDetailsPage.gotoForeign(order.id);

    // then
    await expect(orderDetailsPage.notFound).toBeVisible();
  });
});
