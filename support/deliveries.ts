import { expect } from './expect';
import { step } from './step';
import { DeliveriesClient } from '@api/deliveries.client';
import { ASYNC_TIMEOUT, POLL_INTERVALS } from '@config';
import type { DeliveryDto, DeliveryStatus } from '@models/delivery';
import type { Shopper } from './shopper';
import type { Parcels } from './tracking';

// delivery-service learns about orders from the commerce events (feed every 5 s or the broker), so a
// delivery appears and changes a few seconds after the order does.

export const TRACKING_CODE = /^AWX\d{10}$/;
export const FINISHED = { message: 'Delivery is finished' };
export const NOT_HANDED_OVER = { message: 'The warehouse has not handed the parcel over yet' };

export function deliveriesOf(shopper: Shopper): DeliveriesClient {
  return new DeliveriesClient(shopper.api.request, shopper.token);
}

export async function deliveryOf(shopper: Shopper, orderId: number): Promise<DeliveryDto> {
  const response = await deliveriesOf(shopper).ofOrder(orderId);
  await expect(response, `Delivery of order ${orderId}`).toHaveStatus(200);
  return response.json();
}

export class Deliveries {
  @step('wait until the delivery of order {1} is {2}')
  static async waitFor(shopper: Shopper, orderId: number, status: DeliveryStatus): Promise<DeliveryDto> {
    const client = deliveriesOf(shopper);
    await expect.poll(async () => {
      const response = await client.ofOrder(orderId);
      return response.ok() ? ((await response.json()) as DeliveryDto).status : `HTTP ${response.status()}`;
    }, { message: `delivery of order ${orderId} becomes ${status}`, timeout: ASYNC_TIMEOUT, intervals: POLL_INTERVALS }).toBe(status);
    return deliveryOf(shopper, orderId);
  }

  // A paid order whose delivery is booked (not handed over yet).
  @step('pay a new order and wait for its delivery booking')
  static async booked(shopper: Shopper, price = 25): Promise<{ orderId: number; delivery: DeliveryDto }> {
    const { order } = await shopper.placeOrder(price);
    await shopper.payAndWaitForPaid(order.id);
    return { orderId: order.id, delivery: await Deliveries.waitFor(shopper, order.id, 'BOOKED') };
  }

  // A delivery handed over to the courier: the warehouse shipped the order (simulated carrier).
  // `frozen` (the default) pauses the courier for it, so only the test's own `advance` calls move it
  // (the scheduler steps every 15 s locally and every minute on the server).
  @step('ship a new order and wait until its delivery is PACKED')
  static async handedOver(shopper: Shopper, parcels: Parcels, frozen = true): Promise<{ orderId: number; delivery: DeliveryDto }> {
    const { orderId } = await parcels.shipSimulated(shopper);
    const packed = await Deliveries.waitFor(shopper, orderId, 'PACKED');
    if (!frozen) return { orderId, delivery: packed };
    const response = await deliveriesOf(shopper).pause(packed.id, true);
    await expect(response, `Pause the courier for delivery ${packed.id}`).toHaveStatus(200);
    return { orderId, delivery: await response.json() };
  }

  // Advances the courier `steps` times; returns the statuses in order.
  @step('advance delivery {1} {2} times')
  static async advance(client: DeliveriesClient, id: number, steps: number): Promise<DeliveryStatus[]> {
    const statuses: DeliveryStatus[] = [];
    for (let i = 0; i < steps; i++) {
      const response = await client.advance(id);
      await expect(response, `Advance delivery ${id}`).toHaveStatus(200);
      statuses.push(((await response.json()) as DeliveryDto).status);
    }
    return statuses;
  }
}
