import type { Locator, Page } from '@playwright/test';

/** One row of /cart: the quantity stepper and its Update button. */
export class CartRow {
  readonly quantity: Locator;
  readonly increaseButton: Locator;
  readonly updateButton: Locator;

  constructor(page: Page, productId: number) {
    this.quantity = page.getByTestId(`cart-item-quantity-${productId}`);
    this.increaseButton = page.getByTestId(`cart-item-increase-${productId}`);
    this.updateButton = page.getByTestId(`cart-item-update-${productId}`);
  }

  async increase(): Promise<void> {
    await this.increaseButton.click();
  }

  async saveQuantity(): Promise<void> {
    await this.updateButton.click();
  }
}

/** The toast shown after a cart, checkout or admin action. */
export class Toast {
  readonly title: Locator;
  readonly description: Locator;

  constructor(page: Page) {
    this.title = page.getByTestId('toast-title');
    this.description = page.getByTestId('toast-description');
  }
}

/** The pagination and error parts of /admin/orders that AdminOrderListPage does not expose. */
export class AdminOrderListPaging {
  readonly pageInfo: Locator;
  readonly nextPageButton: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.pageInfo = page.getByTestId('admin-order-list-pagination-info');
    this.nextPageButton = page.getByTestId('admin-order-list-next-page');
    this.error = page.getByTestId('admin-order-list-error');
  }

  async nextPage(): Promise<void> {
    await this.nextPageButton.click();
  }
}
