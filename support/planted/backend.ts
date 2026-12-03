import { randomBytes } from 'node:crypto';
import { test as base, expect } from '@fixtures';
import { ApiClient, segment } from '@api/api-client';
import { AdminCouponsClient, CartCouponClient } from '@api/coupons.client';
import type { APIResponse } from '@playwright/test';
import type { CouponDto, CouponRequestDto } from '@models/coupon';
import type { Shopper } from '@support/shopper';

// Helpers of the backend planted specs (tests/planted/b01-b16) for endpoints the shared clients do not cover.

export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface InventoryItemDto {
  productId: number;
  name: string;
  category: string;
  availableQuantity: number;
  stockStatus: StockStatus;
  lastChangedAt: string;
}

export interface WishlistItemDto {
  productId: number;
  productName: string;
  price: number;
  stockQuantity: number;
  stockStatus: StockStatus;
  notifyWhenAvailable: boolean;
  addedAt: string;
}

// ROLE_ADMIN: one product's stock level and status against a low-stock threshold.
export class InventoryItemClient extends ApiClient {
  item(productId: number, lowStockThreshold?: number) {
    return this.get(`/api/v1/admin/inventory/${segment(productId)}`, { lowStockThreshold });
  }
}

// The signed-in customer's wishlist, newest first.
export class WishlistClient extends ApiClient {
  list() {
    return this.get('/api/v1/wishlist');
  }

  add(productId: number) {
    return this.put(`/api/v1/wishlist/${segment(productId)}`, { notifyWhenAvailable: false });
  }
}

// Public password reset endpoints (the local stack returns the reset token in the forgot-password response).
export class PasswordResetClient extends ApiClient {
  forgot(identifier: string) {
    return this.post('/api/v1/users/password/forgot', { identifier });
  }

  reset(token: string, newPassword: string) {
    return this.post('/api/v1/users/password/reset', { token, newPassword, confirmPassword: newPassword });
  }
}

/** Coupons a test creates for its `shopper`; the fixture takes the coupon off the cart and deletes it afterwards. */
export interface PlantedCoupons {
  create(coupon: Omit<CouponRequestDto, 'code'>): Promise<CouponDto>;
  apply(shopper: Shopper, code: string): Promise<APIResponse>;
}

export const test = base.extend<{ coupons: PlantedCoupons }>({
  coupons: async ({ api, shopper }, use) => {
    const admin = new AdminCouponsClient(api.request, await api.getAdminToken());
    const created: number[] = [];
    await use({
      create: async (coupon) => {
        const code = `PWB-${randomBytes(5).toString('hex').toUpperCase()}`;
        const response = await admin.create({ code, ...coupon });
        await expect(response, `Create coupon ${code}`).toHaveStatus(201);
        const dto: CouponDto = await response.json();
        created.push(dto.id);
        return dto;
      },
      apply: (owner, code) => new CartCouponClient(api.request, owner.token).apply(code),
    });
    await expect(await new CartCouponClient(api.request, shopper.token).remove(), 'Remove the coupon from the cart').toHaveStatus([200, 204]);
    for (const id of created) {
      await expect(await admin.remove(id), `Delete coupon ${id}`).toHaveStatus([204, 404]);
    }
  },
});
