import type { Locator, Page } from '@playwright/test';
import { BasePage } from '@pages/base.page';

/** /admin/purchasing: suppliers, the new purchase order form and the purchase orders. */
export class AdminPurchasingPage extends BasePage {
  readonly supplier: Locator;
  readonly create: Locator;
  readonly draftError: Locator;

  constructor(page: Page) {
    super(page);
    this.supplier = page.getByTestId('po-supplier');
    this.create = page.getByTestId('po-create');
    this.draftError = page.getByTestId('po-draft-error');
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin/purchasing');
    await this.supplier.waitFor();
  }

  /** Fills the first line of the new purchase order with the first product of the catalogue. */
  async draftLine(supplierId: number, quantity: string, unitCost: string): Promise<void> {
    await this.supplier.selectOption(String(supplierId));
    await this.page.getByTestId('po-line-product-0').selectOption({ index: 1 });
    await this.page.getByTestId('po-line-quantity-0').fill(quantity);
    await this.page.getByTestId('po-line-cost-0').fill(unitCost);
  }
}
