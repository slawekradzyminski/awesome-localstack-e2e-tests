import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { addresses } from '@support/addresses';
import { Deliveries } from '@support/deliveries';

test.describe('B48 delivery destination', { tag: ['@planted', '@deliveries'] }, () => {
  test('B48 the delivery goes to the city of the shipping address', { tag: '@slow' }, async ({ shopper }) => {
    // given
    const { order } = await shopper.placeOrder(25, { ...addresses.poland, city: 'Kraków', zipCode: '30-001' });

    // when
    await shopper.payAndWaitForPaid(order.id);

    // then
    const delivery = await Deliveries.waitFor(shopper, order.id, 'BOOKED');
    expect(delivery.destination).toEqual({ city: expected({ normal: 'Kraków', planted: 'Poland' }), zipCode: '30-001', country: 'Poland' });
  });
});
