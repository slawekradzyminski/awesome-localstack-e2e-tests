import { test, expect } from '@fixtures';
import { OrderDeliveryPage } from '@pages/shop/order-delivery.page';
import { Deliveries } from '@support/deliveries';

const NO_DELIVERY = 'No delivery for this order. A delivery is booked when the order is paid; a cancelled order never gets one.';

test.describe('order delivery - courier micro-frontend', { tag: ['@deliveries', '@slow'] }, () => {
  test('shows the handed-over parcel and moves it with the test controls', async ({ shopper, parcels, shopperPage }) => {
    // given
    const { orderId, delivery } = await Deliveries.handedOver(shopper, parcels);
    const deliveryPage = new OrderDeliveryPage(shopperPage);
    await deliveryPage.goto(orderId);

    // when
    await deliveryPage.nextAttemptFails.click();
    await deliveryPage.advance.click();
    await deliveryPage.advance.click();
    await deliveryPage.advance.click();

    // then
    await expect(deliveryPage.trackingCode).toHaveText(delivery.trackingCode);
    await expect(deliveryPage.status).toHaveText('Delivery attempt failed');
    await expect(deliveryPage.attempts).toHaveText('Attempts: 1 of 2');
    await expect(deliveryPage.event(0)).toContainText('Delivery attempt 1 failed: nobody at the address');
    await expect(deliveryPage.events).toHaveCount(5);
  });

  test('a delivery that is not booked yet explains when it will be', async ({ shopper, shopperPage }) => {
    // given
    const { order } = await shopper.placeOrder(25);
    const deliveryPage = new OrderDeliveryPage(shopperPage);

    // when
    await deliveryPage.goto(order.id);

    // then
    await expect(deliveryPage.empty).toHaveText(NO_DELIVERY);
  });

  test('an order cancelled before payment is not promised a delivery', async ({ shopper, shopperPage }) => {
    // given
    const { order } = await shopper.placeOrder(25);
    await expect(await shopper.orders.cancel(order.id), 'Cancel the unpaid order').toHaveStatus(200);
    const deliveryPage = new OrderDeliveryPage(shopperPage);

    // when
    await deliveryPage.goto(order.id);

    // then
    await expect(deliveryPage.empty).toHaveText(NO_DELIVERY);
  });

  test("another customer's delivery looks like an order without one", async ({ otherShopper, shopperPage }) => {
    // given
    const { orderId } = await Deliveries.booked(otherShopper);
    const deliveryPage = new OrderDeliveryPage(shopperPage);

    // when
    await deliveryPage.goto(orderId);

    // then
    await expect(deliveryPage.empty).toHaveText(NO_DELIVERY);
    await expect(deliveryPage.card).toBeHidden();
  });

  test('a finished delivery shows no test controls', async ({ shopper, shopperPage }) => {
    // given
    const { orderId } = await Deliveries.booked(shopper);
    await expect(await shopper.orders.cancel(orderId), 'Cancel the paid order').toHaveStatus(200);
    await Deliveries.waitFor(shopper, orderId, 'CANCELLED');
    const deliveryPage = new OrderDeliveryPage(shopperPage);

    // when
    await deliveryPage.goto(orderId);

    // then
    await expect(deliveryPage.status).toHaveText('Cancelled');
    await expect(deliveryPage.controls).toBeHidden();
  });

  test('the order page links to the courier delivery status', async ({ shopper, orderDetailsPage, shopperPage }) => {
    // given
    const { orderId } = await Deliveries.booked(shopper);
    await orderDetailsPage.goto(orderId);

    // when
    await shopperPage.getByTestId('order-details-delivery-link').click();

    // then
    await expect(shopperPage).toHaveURL(new RegExp(`/orders/${orderId}/delivery$`));
    await expect(new OrderDeliveryPage(shopperPage).status).toHaveText('Booked');
  });
});
