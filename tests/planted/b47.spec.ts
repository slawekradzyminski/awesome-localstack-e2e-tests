import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { Deliveries, deliveriesOf, deliveryOf } from '@support/deliveries';
import { PlantedServices } from '@support/planted/services';

test.describe('B47 paused courier', { tag: ['@planted', '@deliveries'] }, () => {
  test('B47 the courier does not move a paused delivery', { tag: '@slow' }, async ({ shopper, parcels }) => {
    // given
    const client = deliveriesOf(shopper);
    const paused = await Deliveries.handedOver(shopper, parcels, false);
    await expect(await client.pause(paused.delivery.id, true), 'Pause the courier').toHaveStatus(200);

    // when
    const moving = await Deliveries.handedOver(shopper, parcels, false);
    await PlantedServices.waitForCourierStep(client, moving.orderId);

    // then
    const delivery = await deliveryOf(shopper, paused.orderId);
    expect(delivery.paused).toBe(true);
    expect(delivery.events.slice(0, 3).map((event) => event.status)).toEqual(expected({
      normal: ['BOOKED', 'PACKED'],
      planted: ['BOOKED', 'PACKED', 'OUT_FOR_DELIVERY'],
    }));
  });
});
