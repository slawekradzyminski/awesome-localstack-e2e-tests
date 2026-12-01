import type { Locator, Page } from '@playwright/test';
import { BasePage } from '@pages/base.page';

/**
 * `/orders/{id}/delivery`: delivery-service's `<awesome-delivery-tracking>` micro-frontend, mounted by
 * the shop. Its elements live in an open shadow root, which `getByTestId` pierces.
 */
export class OrderDeliveryPage extends BasePage {
  readonly backLink: Locator;
  readonly card: Locator;
  readonly empty: Locator;
  readonly unavailable: Locator;
  readonly trackingCode: Locator;
  readonly status: Locator;
  readonly attempts: Locator;
  readonly events: Locator;
  readonly advance: Locator;
  readonly nextAttemptFails: Locator;
  readonly nextAttemptSucceeds: Locator;
  readonly pause: Locator;
  readonly scripted: Locator;
  readonly controls: Locator;

  constructor(page: Page) {
    super(page);
    this.backLink = page.getByTestId('order-delivery-back-link');
    this.card = page.getByTestId('delivery-tracking');
    this.empty = page.getByTestId('delivery-empty');
    this.unavailable = page.getByTestId('order-delivery-remote-unavailable');
    this.trackingCode = page.getByTestId('delivery-tracking-code');
    this.status = page.getByTestId('delivery-status');
    this.attempts = page.getByTestId('delivery-attempts');
    this.events = page.getByTestId('delivery-event');
    this.controls = page.getByTestId('delivery-controls');
    this.advance = page.getByTestId('delivery-advance');
    this.nextAttemptFails = page.getByTestId('delivery-script-fail');
    this.nextAttemptSucceeds = page.getByTestId('delivery-script-deliver');
    this.pause = page.getByTestId('delivery-pause');
    this.scripted = page.getByTestId('delivery-scripted');
  }

  async goto(orderId: number): Promise<void> {
    await this.page.goto(`/orders/${orderId}/delivery`);
    await this.card.or(this.empty).or(this.unavailable).waitFor();
  }

  event(index: number): Locator {
    return this.events.nth(index);
  }
}
