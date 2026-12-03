import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { Deliveries } from '@support/deliveries';
import { OrderDeliveryPage } from '@pages/shop/order-delivery.page';

const shown = (iso: string, timeZone: string) =>
  `${new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone })} UTC`;

test.describe('B49 tracking times', { tag: ['@planted', '@deliveries'] }, () => {
  test.use({ timezoneId: 'Europe/Warsaw', locale: 'en-US' });

  test('B49 the timeline shows event times in UTC', { tag: '@slow' }, async ({ shopper, shopperPage }) => {
    // given
    const { orderId, delivery } = await Deliveries.booked(shopper);
    const [booked] = delivery.events;
    const deliveryPage = new OrderDeliveryPage(shopperPage);

    // when
    await deliveryPage.goto(orderId);

    // then
    await expect(deliveryPage.event(0)).toContainText(
      `${booked.location} · ${expected({ normal: shown(booked.occurredAt, 'UTC'), planted: shown(booked.occurredAt, 'Europe/Warsaw') })} · ${booked.actor}`,
    );
  });
});
