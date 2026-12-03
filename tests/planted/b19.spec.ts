import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';

// The backend sends updatedAt in UTC without an offset; the browser runs in UTC+1.
test.describe('B19 reservation time zone', { tag: ['@planted', '@reservations'] }, () => {
  test.use({ timezoneId: 'Europe/Warsaw' });

  test('B19 an order cancelled when its reservation ran out says so in a Warsaw browser', async ({ shopper, admin, orderDetailsPage }) => {
    // given
    const { order } = await shopper.placeOrder(35);
    await expect(await admin.orders.expireReservation(order.id), 'Expire the reservation').toHaveStatus(200);

    // when
    await orderDetailsPage.goto(order.id);

    // then
    await expect(orderDetailsPage.status).toHaveText(/cancelled/i);
    await expect(orderDetailsPage.reservation.root).toBeHidden();
    await expect(orderDetailsPage.reservation.expired).toHaveCount(expected({ normal: 1, planted: 0 }));
  });
});
