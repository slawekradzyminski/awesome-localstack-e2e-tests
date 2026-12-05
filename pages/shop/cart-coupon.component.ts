import type { Locator, Page } from '@playwright/test';

/** Coupon panel of /cart: apply a code, the discount preview and why a coupon does not apply. */
export class CartCouponPanel {
  readonly root: Locator;
  readonly input: Locator;
  readonly applyButton: Locator;
  readonly error: Locator;
  readonly notApplicable: Locator;

  constructor(page: Page) {
    this.root = page.getByTestId('cart-coupon-panel');
    this.input = page.getByTestId('cart-coupon-input');
    this.applyButton = page.getByTestId('cart-coupon-apply');
    this.error = page.getByTestId('cart-coupon-error');
    this.notApplicable = page.getByTestId('cart-coupon-invalid');
  }

  async apply(code: string): Promise<void> {
    await this.input.fill(code);
    await this.applyButton.click();
  }
}
