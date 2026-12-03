import { randomUUID } from 'node:crypto';
import { test as base } from '@fixtures';
import { expect } from '@support/expect';
import { step } from '@support/step';
import { ADMIN_COUPONS_ENDPOINT, AdminCouponsClient, CartCouponClient } from '@api/coupons.client';
import { ReturnsAdminClient, ReturnsClient, type ReturnDto } from '@api/returns.client';
import type { CouponDto } from '@models/coupon';
import type { OrderDto } from '@models/order';
import type { PurchaseOrderDto, SupplierDto } from '@models/inventory';
import type { ApiTestContext } from '@support/api-test-context';
import type { Shopper } from '@support/shopper';
import type { Admin, Warehouse } from '@support/staff';

// PurchaseOrderDto with the submission fields warehouse-service also returns (local date-times).
export type SubmittedPurchaseOrderDto = PurchaseOrderDto & { submittedAt: string; expectedAt: string };

// After-sale steps of the planted warehouse and payment specs: delivered orders, returns, coupons and
// suppliers. Every coupon it creates is deleted after the test.
export class Fulfilment {
  private readonly coupons = new Map<number, CouponDto>();

  constructor(
    private readonly api: ApiTestContext,
    private readonly admin: Admin,
    private readonly warehouse: Warehouse,
  ) {}

  // Pays the order, ships it with the simulated carrier and waits until the backend shows it DELIVERED.
  @step('pay and deliver order {1}')
  async deliver(shopper: Shopper, orderId: number): Promise<OrderDto> {
    await shopper.payAndWaitForPaid(orderId);
    const shipment = await this.warehouse.shipSimulated(orderId);
    await this.warehouse.advanceUntil(shipment, 'DELIVERED');
    return shopper.waitForOrderStatus(orderId, 'DELIVERED');
  }

  returnsOf(shopper: Shopper): ReturnsClient {
    return new ReturnsClient(this.api.request, shopper.token);
  }

  async returnsAdmin(): Promise<ReturnsAdminClient> {
    return new ReturnsAdminClient(this.api.request, await this.api.getAdminToken());
  }

  @step('request a return of {2} x product {1} of order {0}')
  async requestReturn(shopper: Shopper, orderId: number, productId: number, quantity = 1): Promise<ReturnDto> {
    const response = await this.returnsOf(shopper).create(orderId, [{ productId, quantity }]);
    await expect(response, `Return of product ${productId} from order ${orderId}`).toHaveStatus(201);
    return response.json();
  }

  @step('approve return {0}')
  async approve(returnId: number): Promise<void> {
    await expect(await (await this.returnsAdmin()).approve(returnId), `Approve return ${returnId}`).toHaveStatus(200);
  }

  @step('receive the goods of return {0} and refund it')
  async receiveAndRefund(rma: ReturnDto): Promise<ReturnDto> {
    const returnsAdmin = await this.returnsAdmin();
    const received = await returnsAdmin.receive(rma.id, rma.items.map(item => ({ productId: item.productId, condition: 'RESELLABLE' as const })));
    await expect(received, `Receive return ${rma.id}`).toHaveStatus(200);
    const refunded = await returnsAdmin.refund(rma.id);
    await expect(refunded, `Refund return ${rma.id}`).toHaveStatus(200);
    return refunded.json();
  }

  // A PERCENTAGE coupon the test owns, applied to the shopper's cart.
  @step('apply a {1}% coupon')
  async applyPercentCoupon(shopper: Shopper, percent: number): Promise<CouponDto> {
    const coupons = new AdminCouponsClient(this.api.request, await this.api.getAdminToken());
    const code = `PW${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
    const created = await coupons.create({ code, type: 'PERCENTAGE', value: percent });
    await expect(created, `Create coupon ${code}`).toHaveStatus(201);
    const coupon: CouponDto = await created.json();
    this.coupons.set(coupon.id, coupon);
    const applied = await new CartCouponClient(this.api.request, shopper.token).apply(code);
    await expect(applied, `Apply coupon ${code}`).toHaveStatus(200);
    return coupon;
  }

  @step('create a supplier with a lead time of {0} days')
  async supplier(leadTimeDays: number): Promise<SupplierDto> {
    const response = await this.admin.purchasing.createSupplier({
      name: `Playwright supplier ${randomUUID()}`,
      email: 'purchasing@supplier.example',
      leadTimeDays,
    });
    await expect(response, 'Create a supplier').toHaveStatus(201);
    return response.json();
  }

  @step('submit a purchase order of {2} units of product {1} from supplier {0}')
  async submitPurchaseOrder(supplierId: number, productId: number, quantity: number): Promise<SubmittedPurchaseOrderDto> {
    const created = await this.admin.purchasing.createPurchaseOrder({ supplierId, note: 'Playwright planted', lines: [{ productId, quantity, unitCost: 4.5 }] });
    await expect(created, 'Create a purchase order').toHaveStatus(201);
    const order: PurchaseOrderDto = await created.json();
    const submitted = await this.admin.purchasing.submit(order.id);
    await expect(submitted, `Submit purchase order ${order.id}`).toHaveStatus(200);
    return submitted.json();
  }

  // A redeemed coupon cannot be deleted ("deactivate it instead"), so it is switched off.
  async cleanup(): Promise<void> {
    const coupons = new AdminCouponsClient(this.api.request, await this.api.getAdminToken());
    for (const coupon of this.coupons.values()) {
      const deleted = await coupons.remove(coupon.id);
      await expect(deleted, `Cleanup of coupon ${coupon.id}`).toHaveStatus([204, 404, 409]);
      if (deleted.status() === 409) {
        const deactivated = await this.api.request.put(`${ADMIN_COUPONS_ENDPOINT}/${coupon.id}`, {
          data: { code: coupon.code, type: coupon.type, value: coupon.value, active: false },
          headers: { Authorization: `Bearer ${await this.api.getAdminToken()}` },
        });
        await expect(deactivated, `Deactivate redeemed coupon ${coupon.id}`).toHaveStatus(200);
      }
    }
    this.coupons.clear();
  }
}

// `@fixtures` plus `fulfilment`.
export const test = base.extend<{ fulfilment: Fulfilment }>({
  fulfilment: async ({ api, admin, warehouse }, use) => {
    const fulfilment = new Fulfilment(api, admin, warehouse);
    try {
      await use(fulfilment);
    } finally {
      await fulfilment.cleanup();
    }
  },
});
