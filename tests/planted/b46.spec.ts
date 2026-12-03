import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { Deliveries, deliveriesOf } from '@support/deliveries';

test.describe('B46 parcel in transit', { tag: ['@planted', '@deliveries'] }, () => {
  test('B46 a packed parcel goes to the sorting hub first', { tag: '@slow' }, async ({ shopper, parcels }) => {
    // given
    const { delivery } = await Deliveries.handedOver(shopper, parcels);

    // when
    const response = await deliveriesOf(shopper).advance(delivery.id);

    // then
    await expect(response, `Advance delivery ${delivery.id}`).toHaveStatus(200);
    const next = await response.json();
    expect(next.events.map((event: { status: string }) => event.status)).toEqual(expected({
      normal: ['BOOKED', 'PACKED', 'IN_TRANSIT'],
      planted: ['BOOKED', 'PACKED', 'OUT_FOR_DELIVERY'],
    }));
    expect(next.status).toBe(expected({ normal: 'IN_TRANSIT', planted: 'OUT_FOR_DELIVERY' }));
  });
});
