import { test, expect } from '@fixtures';
import { DeliveriesClient } from '@api/deliveries.client';
import { Deliveries, deliveriesOf } from '@support/deliveries';

test.describe('GET /api/v1/orders/{orderId}/delivery - access', { tag: ['@deliveries', '@security', '@slow'] }, () => {
  test('another customer gets 404, as for an order that does not exist', async ({ shopper, otherShopper }) => {
    // given
    const { orderId, delivery } = await Deliveries.booked(shopper);

    // when
    const byOrder = await deliveriesOf(otherShopper).ofOrder(orderId);
    const byId = await deliveriesOf(otherShopper).byId(delivery.id);

    // then: a 403 would confirm that the other customer's order exists
    await expect(byOrder).toHaveStatus(404);
    expect(await byOrder.json()).toEqual({ message: 'Delivery not found' });
    await expect(byId).toHaveStatus(404);
  });

  test('an anonymous caller gets 401', async ({ api, shopper }) => {
    // given
    const { orderId } = await Deliveries.booked(shopper);

    // when
    const response = await new DeliveriesClient(api.request).ofOrder(orderId);

    // then
    await expect(response).toHaveStatus(401);
  });

  test('the admin and the warehouse account see any delivery - 200', async ({ api, shopper }) => {
    // given
    const { orderId, delivery } = await Deliveries.booked(shopper);
    const admin = new DeliveriesClient(api.request, await api.getAdminToken());
    const warehouse = new DeliveriesClient(api.request, await api.getWarehouseToken());

    // when
    const responses = [await admin.ofOrder(orderId), await warehouse.byId(delivery.id)];

    // then
    await expect(responses[0]).toHaveStatus(200);
    await expect(responses[1]).toHaveStatus(200);
    expect(await responses[1].json()).toMatchObject({ id: delivery.id, orderId, username: shopper.username });
  });

  test('a customer lists only their own deliveries and may not ask for someone else\'s', async ({ shopper, otherShopper }) => {
    // given
    const { delivery } = await Deliveries.booked(shopper);
    await Deliveries.booked(otherShopper);

    // when
    const own = await deliveriesOf(shopper).list();
    const foreign = await deliveriesOf(shopper).list({ username: otherShopper.username });

    // then
    await expect(own).toHaveStatus(200);
    expect(await own.json()).toMatchObject({ totalElements: 1, content: [expect.objectContaining({ id: delivery.id })] });
    await expect(foreign).toHaveStatus(403);
  });

  test('the warehouse account cannot script a customer\'s delivery - 403', async ({ api, shopper }) => {
    // given
    const { delivery } = await Deliveries.booked(shopper);
    const warehouse = new DeliveriesClient(api.request, await api.getWarehouseToken());

    // when
    const response = await warehouse.script(delivery.id, ['FAIL']);

    // then
    await expect(response).toHaveStatus(403);
  });
});

test.describe('GET /api/v1/deliveries/track/{trackingCode}', { tag: ['@deliveries', '@tracking', '@slow'] }, () => {
  test('anyone can track a parcel, without seeing the order, the customer or the address - 200', async ({ api, shopper }) => {
    // given
    const { delivery } = await Deliveries.booked(shopper);

    // when
    const response = await new DeliveriesClient(api.request).track(delivery.trackingCode.toLowerCase());

    // then
    await expect(response).toHaveStatus(200);
    const tracked = await response.json();
    expect(tracked).toMatchObject({ id: delivery.id, trackingCode: delivery.trackingCode, status: 'BOOKED' });
    expect(Object.keys(tracked)).not.toEqual(expect.arrayContaining(['orderId']));
    expect(Object.keys(tracked)).not.toEqual(expect.arrayContaining(['username']));
    expect(Object.keys(tracked)).not.toEqual(expect.arrayContaining(['destination']));
  });
});

test.describe('GET /api/v1/deliveries/track/{trackingCode} - unknown', { tag: ['@deliveries', '@tracking'] }, () => {
  test('an unknown tracking code - 404', async ({ api }) => {
    // when
    const response = await new DeliveriesClient(api.request).track('AWX0000000000');

    // then
    await expect(response).toHaveStatus(404);
    expect(await response.json()).toEqual({ message: 'Delivery not found' });
  });
});

test.describe('PUT /api/v1/deliveries/{id}/courier/script - validation', { tag: ['@deliveries', '@slow'] }, () => {
  const invalid: [string, string[] | undefined, string][] = [
    ['no attempts', undefined, 'attempts is required'],
    ['an empty script', [], 'attempts must hold 1 to 2 outcome(s)'],
    ['more outcomes than attempts left', ['FAIL', 'FAIL', 'FAIL'], 'attempts must hold 1 to 2 outcome(s)'],
    ['an unknown outcome', ['MAYBE'], 'Unknown attempt outcome: MAYBE (use DELIVER or FAIL)'],
  ];
  for (const [name, attempts, message] of invalid) {
    test(`rejects ${name} - 400`, async ({ shopper }) => {
      // given
      const { delivery } = await Deliveries.booked(shopper);

      // when
      const response = await deliveriesOf(shopper).script(delivery.id, attempts);

      // then
      await expect(response).toHaveStatus(400);
      expect(await response.json()).toEqual({ message });
    });
  }
});

test.describe('GET /api/v1/admin/deliveries/courier', { tag: ['@deliveries', '@admin'] }, () => {
  test('shows the admin the courier settings in effect - 200', async ({ api }) => {
    // when
    const response = await new DeliveriesClient(api.request, await api.getAdminToken()).courierSettings();

    // then
    await expect(response).toHaveStatus(200);
    expect(await response.json()).toMatchObject({ enabled: true, maxAttempts: 2, failureRate: expect.any(Number) });
  });

  test('refuses a customer - 403', async ({ shopper }) => {
    // when
    const response = await deliveriesOf(shopper).courierSettings();

    // then
    await expect(response).toHaveStatus(403);
  });
});
