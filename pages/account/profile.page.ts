import type { Locator, Page } from '@playwright/test';
import { BasePage } from '@pages/base.page';

/** /profile: the shopper's details and their orders. */
export class ProfilePage extends BasePage {
  readonly title: Locator;
  readonly orders: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.getByTestId('profile-title');
    this.orders = page.getByTestId('order-list-items');
  }

  async goto(): Promise<void> {
    await this.page.goto('/profile');
    await this.orders.waitFor();
  }

  itemsCount(orderId: number): Locator {
    return this.page.getByTestId(`order-items-count-${orderId}`);
  }
}
