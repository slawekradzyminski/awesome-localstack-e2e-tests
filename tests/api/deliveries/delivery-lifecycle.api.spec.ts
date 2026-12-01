import { test, expect } from '@fixtures';
import { DeliveriesClient } from '@api/deliveries.client';
import { ASYNC_TIMEOUT, POLL_INTERVALS } from '@config';
import { Deliveries, NOT_HANDED_OVER, FINISHED, TRACKING_CODE, deliveriesOf, deliveryOf } from '@support/deliveries';

// delivery-service books a delivery when an order is paid, hands it to its courier when the warehouse
// ships, and never changes the order (docs/DELIVERY_SERVICE_CONTRACT.md in awesome-localstack).

test.describe('delivery lifecycle from commerce events', { tag: ['@deliveries', '@slow'] }, () => {
  test('a paid order gets a BOOKED delivery with a tracking code', async ({ shopper }) => {
    // given
    const { order } = await shopper.placeOrder(25);

    // when
    await shopper.payAndWaitForPaid(order.id);

    // then
    const delivery = await Deliveries.waitFor(shopper, order.id, 'BOOKED');
    expect(delivery).toMatchObject({ orderId: order.id, username: shopper.username, attempts: 0, maxAttempts: 2,
      paused: false, scripted: [], discrepancy: false, estimatedDelivery: null });
    expect(delivery.trackingCode).toMatch(TRACKING_CODE);
    expect(delivery.events).toEqual([expect.objectContaining({ status: 'BOOKED', actor: 'shop' })]);
  });

  test('an unpaid order has no delivery - 404', async ({ shopper }) => {
    // given
    const { order } = await shopper.placeOrder(25);

    // when
    const response = await deliveriesOf(shopper).ofOrder(order.id);

    // then
    await expect(response).toHaveStatus(404);
    expect(await response.json()).toEqual({ message: 'Delivery not found' });
  });

  test('the courier cannot move a delivery the warehouse has not handed over - 409', async ({ shopper }) => {
    // given
    const { delivery } = await Deliveries.booked(shopper);

    // when
    const response = await deliveriesOf(shopper).advance(delivery.id);

    // then
    await expect(response).toHaveStatus(409);
    expect(await response.json()).toEqual(NOT_HANDED_OVER);
  });

  test('shipping the order hands the parcel to the courier', async ({ shopper, parcels }) => {
    // when
    const { delivery } = await Deliveries.handedOver(shopper, parcels, false);

    // then
    expect(delivery.status).toBe('PACKED');
    expect(delivery.nextStepAt).not.toBeNull();
    expect(delivery.estimatedDelivery).not.toBeNull();
    expect(delivery.events.map((event) => event.status)).toEqual(['BOOKED', 'PACKED']);
  });

  test('a scripted failed attempt is retried and delivered, and the order is left alone', async ({ shopper, parcels }) => {
    // given
    const { orderId, delivery } = await Deliveries.handedOver(shopper, parcels);
    const client = deliveriesOf(shopper);
    await expect(await client.script(delivery.id, ['FAIL', 'DELIVER']), 'Script the attempts').toHaveStatus(200);

    // when
    const statuses = await Deliveries.advance(client, delivery.id, 5);

    // then
    expect(statuses).toEqual(['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'FAILED_ATTEMPT', 'OUT_FOR_DELIVERY', 'DELIVERED']);
    const delivered = await deliveryOf(shopper, orderId);
    expect(delivered).toMatchObject({ status: 'DELIVERED', attempts: 2, scripted: [], nextStepAt: null, estimatedDelivery: null });
    expect(delivered.events.at(-1)).toMatchObject({ status: 'DELIVERED', actor: 'tester' });
    expect((await shopper.getOrder(orderId)).status).toBe('SHIPPED');
  });

  test('a finished delivery cannot be advanced - 409', async ({ shopper, parcels }) => {
    // given
    const { delivery } = await Deliveries.handedOver(shopper, parcels);
    const client = deliveriesOf(shopper);
    await client.script(delivery.id, ['DELIVER']);
    await Deliveries.advance(client, delivery.id, 3);

    // when
    const response = await client.advance(delivery.id);

    // then
    await expect(response).toHaveStatus(409);
    expect(await response.json()).toEqual(FINISHED);
  });

  test('two failed attempts send the parcel back, and the shop delivering it raises a discrepancy', async ({ shopper, warehouse, parcels }) => {
    // given
    const { orderId, shipment } = await parcels.shipSimulated(shopper);
    const { id } = await Deliveries.waitFor(shopper, orderId, 'PACKED');
    const client = deliveriesOf(shopper);
    await client.pause(id, true);
    await client.script(id, ['FAIL', 'FAIL']);
    const statuses = await Deliveries.advance(client, id, 7);

    // when
    await warehouse.advanceUntil(shipment, 'DELIVERED');
    await shopper.waitForOrderStatus(orderId, 'DELIVERED');

    // then
    expect(statuses.slice(-2)).toEqual(['RETURNING', 'RETURNED']);
    await expect.poll(async () => (await deliveryOf(shopper, orderId)).discrepancy, { message: 'discrepancy flagged', timeout: ASYNC_TIMEOUT, intervals: POLL_INTERVALS }).toBe(true);
    expect(await deliveryOf(shopper, orderId)).toMatchObject({ status: 'RETURNED', attempts: 2 });
  });

  test('cancelling a paid order before shipping cancels its delivery', async ({ shopper }) => {
    // given
    const { orderId } = await Deliveries.booked(shopper);

    // when
    await expect(await shopper.orders.cancel(orderId), 'Cancel the paid order').toHaveStatus(200);

    // then
    const delivery = await Deliveries.waitFor(shopper, orderId, 'CANCELLED');
    expect(delivery.events.at(-1)?.description).toBe('Delivery cancelled: the order was cancelled (CUSTOMER)');
  });

  test('a paused delivery waits for its courier but can still be advanced by hand', async ({ shopper, parcels }) => {
    // given
    const { delivery } = await Deliveries.handedOver(shopper, parcels, false);
    const client = deliveriesOf(shopper);

    // when
    const paused = await client.pause(delivery.id, true);

    // then
    await expect(paused).toHaveStatus(200);
    expect(await paused.json()).toMatchObject({ paused: true, nextStepAt: null, estimatedDelivery: null });
    expect(await Deliveries.advance(client, delivery.id, 1)).toEqual(['IN_TRANSIT']);
    const resumed = await client.pause(delivery.id, false);
    expect(await resumed.json()).toMatchObject({ paused: false, status: 'IN_TRANSIT' });
  });
});

test.describe('POST /api/v1/deliveries/{id}/courier/advance - roles', { tag: ['@deliveries', '@slow'] }, () => {
  test('the warehouse account may advance any delivery - 200', async ({ api, shopper, parcels }) => {
    // given
    const { delivery } = await Deliveries.handedOver(shopper, parcels);
    const staff = new DeliveriesClient(api.request, await api.getWarehouseToken());

    // when
    const response = await staff.advance(delivery.id);

    // then
    await expect(response).toHaveStatus(200);
    expect(await response.json()).toMatchObject({ status: 'IN_TRANSIT' });
  });
});
