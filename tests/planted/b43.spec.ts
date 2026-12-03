import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { PlantedServices } from '@support/planted/services';

test.describe('B43 shipping email', { tag: ['@planted', '@notifications'] }, () => {
  test('B43 the shipping email names the carrier and then the tracking number', { tag: '@slow' }, async ({ api, shopper, parcels }) => {
    // given
    const { orderId, trackingNumber } = await parcels.shipSimulated(shopper, 'DHL');

    // when
    const message = await PlantedServices.waitForOutboxMessage(api, shopper, 'ORDER_SHIPPED');

    // then
    expect(message).toContain(expected({
      normal: `Your order #${orderId} is on its way with DHL. Tracking number: ${trackingNumber}.`,
      planted: `Your order #${orderId} is on its way with ${trackingNumber}. Tracking number: DHL.`,
    }));
  });
});
