import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { Deliveries, deliveriesOf } from '@support/deliveries';
import { PlantedServices } from '@support/planted/services';

test.describe('B45 courier attempt limit', { tag: ['@planted', '@deliveries'] }, () => {
  test('B45 after two failed attempts of two the parcel goes back to the sender', { tag: '@slow' }, async ({ shopper, parcels }) => {
    // given
    const { delivery } = await Deliveries.handedOver(shopper, parcels);
    const client = deliveriesOf(shopper);
    await expect(await client.script(delivery.id, ['FAIL', 'FAIL']), 'Script failing attempts').toHaveStatus(200);
    await PlantedServices.advanceUntil(client, delivery.id, 'FAILED_ATTEMPT', 2);

    // when
    const response = await client.advance(delivery.id);

    // then
    await expect(response, `Advance delivery ${delivery.id}`).toHaveStatus(200);
    const next = await response.json();
    expect({ status: next.status, attempts: next.attempts, maxAttempts: next.maxAttempts, latest: next.events.at(-1).description }).toEqual(expected({
      normal: { status: 'RETURNING', attempts: 2, maxAttempts: 2, latest: 'Returning to the sender after 2 failed attempt(s)' },
      planted: { status: 'OUT_FOR_DELIVERY', attempts: 2, maxAttempts: 2, latest: 'Out for delivery again (attempt 3 of 2)' },
    }));
  });
});
