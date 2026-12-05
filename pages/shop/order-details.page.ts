import type { Locator, Page } from '@playwright/test';
import { BasePage } from '@pages/base.page';
import { ReservationCountdown } from '@pages/components/reservation-countdown.component';
import { expect } from '@support/expect';
import { OrderPaymentPanel } from './order-payment-panel.component';
import { OrderShipment } from './order-shipment.component';
import { OrderVat } from './order-vat.component';
import { OrderReturns } from './order-returns.component';

/** /orders/:id: status, total with its VAT and tenders, card payments, delivery tracking and returns. */
export class OrderDetailsPage extends BasePage {
  readonly status: Locator;
  readonly total: Locator;
  readonly tenders: Locator;
  readonly giftCard: Locator;
  readonly points: Locator;
  readonly cardLabel: Locator;
  readonly cardAmount: Locator;
  readonly cancelButton: Locator;
  readonly notFound: Locator;
  readonly shopApi: Locator;
  readonly returns: OrderReturns;
  readonly vat: OrderVat;
  readonly payment: OrderPaymentPanel;
  readonly shipment: OrderShipment;
  readonly reservation: ReservationCountdown;

  constructor(page: Page) {
    super(page);
    this.status = page.getByTestId('order-details-status');
    this.total = page.getByTestId('order-details-total-amount');
    this.tenders = page.getByTestId('order-details-tenders');
    this.giftCard = page.getByTestId('order-details-gift-card');
    this.points = page.getByTestId('order-details-points');
    this.cardLabel = page.getByTestId('order-details-card-label');
    this.cardAmount = page.getByTestId('order-details-card-amount');
    this.cancelButton = page.getByTestId('order-details-cancel-button');
    this.notFound = page.getByTestId('order-details-not-found');
    this.shopApi = page.getByTestId('commerce-transport');
    this.returns = new OrderReturns(page);
    this.vat = new OrderVat(page);
    this.payment = new OrderPaymentPanel(page);
    this.shipment = new OrderShipment(page);
    this.reservation = new ReservationCountdown(page);
  }

  async goto(orderId: number): Promise<void> {
    await this.page.goto(orderPath(orderId));
    await this.status.waitFor();
  }

  /** Opens an order the shopper may not see: the page settles on "Order not found". */
  async gotoForeign(orderId: number): Promise<void> {
    await this.page.goto(orderPath(orderId));
    await this.notFound.waitFor();
  }

  /** Switches the tab from REST to the GraphQL Shop API (the page reloads) before an order is opened. */
  async useGraphQl(): Promise<void> {
    await this.page.goto('/');
    await Promise.all([this.page.waitForEvent('load'), this.shopApi.selectOption('graphql')]);
  }

  async expectOpenFor(orderId: number): Promise<void> {
    await expect(this.page).toHaveURL(orderPath(orderId));
  }
}

const orderPath = (orderId: number) => `/orders/${orderId}`;
