import { test, expect } from '@fixtures';
import { TEST_CARDS } from '@api/payments.client';
import { Notifications } from '@support/notifications';
import { applyGiftCard, applyPoints, earnPoints } from '@support/tenders';

// backend-rs 1.5.0 requests an ORDER_CANCELLED email whenever an order is cancelled (customer, admin,
// warehouse, reservation expiry); notification-service-rs 1.4.0 renders it with what went back to the
// customer: the card refund, the gift card amount and the loyalty points.
const NOTHING_CHARGED = 'Nothing was charged to your card; a card payment still being processed will be voided.';

test.describe('ORDER_CANCELLED email', { tag: ['@notifications', '@orders', '@slow'] }, () => {
  test('an unpaid order cancelled by the customer: nothing was charged', async ({ shopper, api }) => {
    // given
    const { order } = await shopper.placeOrder(25);

    // when
    const response = await shopper.orders.cancel(order.id);

    // then
    await expect(response, 'Customer cancels').toHaveStatus(200);
    const email = await Notifications.waitForOrderEmail(api, shopper, 'ORDER_CANCELLED', order.id);
    expect(email.subject).toBe(`Order #${order.id} was cancelled`);
    expect(email.message).toBe(`Hi ${shopper.username},\n\nYour order #${order.id} was cancelled at your request. ${NOTHING_CHARGED}`);
    expect(email.properties).toEqual({ orderId: String(order.id), reason: 'CUSTOMER', username: shopper.username });
  });

  test('a paid order cancelled by the customer: the card refund is announced', async ({ shopper, api }) => {
    // given
    const { order } = await shopper.placeOrder(40);
    await shopper.payAndWaitForPaid(order.id);

    // when
    const response = await shopper.orders.cancel(order.id);

    // then
    await expect(response, 'Customer cancels').toHaveStatus(200);
    const email = await Notifications.waitForOrderEmail(api, shopper, 'ORDER_CANCELLED', order.id);
    const refund = order.totalAmount.toFixed(2);
    expect(email.message).toBe(
      `Hi ${shopper.username},\n\nYour order #${order.id} was cancelled at your request. We are refunding ${refund} USD to your card; it may take a few days to appear.`,
    );
    expect(email.properties).toMatchObject({ refundAmount: refund, currency: 'USD' });
  });

  test('an order cancelled while its card payment is processing: the payment is voided', async ({ shopper, api }) => {
    // given
    const { order } = await shopper.placeOrder(35);
    const payment = await shopper.pay(order.id, TEST_CARDS.asyncSuccess);
    expect(payment.status).toBe('PROCESSING');

    // when
    const response = await shopper.orders.cancel(order.id);

    // then
    await expect(response, 'Customer cancels').toHaveStatus(200);
    const email = await Notifications.waitForOrderEmail(api, shopper, 'ORDER_CANCELLED', order.id);
    expect(email.message).toContain(`cancelled at your request. ${NOTHING_CHARGED}`);
    await shopper.waitForPaymentStatus(payment.id, 'VOIDED');
  });

  test('a cancelled order paid with a gift card, points and a card: everything given back is listed', async ({ shopper, admin, api }) => {
    // given
    await earnPoints(shopper, 100);
    const card = await admin.issueGiftCard({ amount: 10 });
    await shopper.fillCart({ price: 50 });
    await applyGiftCard(shopper, card.code);
    await applyPoints(shopper, 100);
    const order = await shopper.checkout();
    await shopper.payAndWaitForPaid(order.id);

    // when
    const response = await shopper.orders.cancel(order.id);

    // then
    await expect(response, 'Customer cancels').toHaveStatus(200);
    const email = await Notifications.waitForOrderEmail(api, shopper, 'ORDER_CANCELLED', order.id);
    const refund = (order.totalAmount - 10 - 1).toFixed(2);
    expect(email.message).toBe(
      `Hi ${shopper.username},\n\nYour order #${order.id} was cancelled at your request. We are refunding ${refund} USD to your card; it may take a few days to appear. 10.00 USD is back on your gift card. 100 loyalty points are back in your account.`,
    );
    expect(email.properties).toMatchObject({ refundAmount: refund, giftCardAmount: '10.00', pointsRestored: '100' });
  });

  test('an order cancelled by an administrator', async ({ shopper, admin, api }) => {
    // given
    const { order } = await shopper.placeOrder(15);

    // when
    const response = await admin.orders.cancel(order.id);

    // then
    await expect(response, 'Administrator cancels').toHaveStatus(200);
    const email = await Notifications.waitForOrderEmail(api, shopper, 'ORDER_CANCELLED', order.id);
    expect(email.message).toContain(`Your order #${order.id} was cancelled by our team. ${NOTHING_CHARGED}`);
    expect(email.properties.reason).toBe('ADMIN');
  });

  test('an order whose reservation expired unpaid', async ({ shopper, admin, api }) => {
    // given
    const { order } = await shopper.placeOrder(15);

    // when
    const response = await admin.orders.expireReservation(order.id);

    // then
    await expect(response, 'Reservation expires').toHaveStatus(200);
    const email = await Notifications.waitForOrderEmail(api, shopper, 'ORDER_CANCELLED', order.id);
    expect(email.message).toContain(`Your order #${order.id} was cancelled because it was not paid in time. ${NOTHING_CHARGED}`);
    expect(email.properties.reason).toBe('RESERVATION_EXPIRED');
  });
});
