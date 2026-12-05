import type { Locator, Page } from '@playwright/test';

/** Returns part of /orders/:id (delivered orders): the order's returns and the return request form. */
export class OrderReturns {
  readonly list: Locator;
  readonly noneLeft: Locator;
  readonly openButton: Locator;
  readonly form: Locator;

  constructor(private readonly page: Page) {
    this.list = page.getByTestId('order-returns');
    this.noneLeft = page.getByTestId('order-return-none-left');
    this.openButton = page.getByTestId('order-return-open');
    this.form = page.getByTestId('order-return-form');
  }

  status(returnId: number): Locator {
    return this.page.getByTestId(`order-return-status-${returnId}`);
  }

  refund(returnId: number): Locator {
    return this.page.getByTestId(`order-return-refund-${returnId}`);
  }

  line(productId: number): Locator {
    return this.page.getByTestId(`order-return-line-${productId}`);
  }

  async open(): Promise<void> {
    await this.openButton.click();
  }
}
