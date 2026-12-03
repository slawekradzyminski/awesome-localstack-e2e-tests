import { expect } from '@support/expect';
import { step } from '@support/step';
import { LlmClient, sseEvents } from '@api/llm.client';
import { NotificationsClient } from '@api/notifications.client';
import type { DeliveriesClient } from '@api/deliveries.client';
import { ASYNC_TIMEOUT, POLL_INTERVALS } from '@config';
import type { ChatResponseDto } from '@models/commerce-fixes';
import type { DeliveryDto, DeliveryStatus } from '@models/delivery';
import type { NotificationEmailDto, NotificationEmailPageDto, NotificationTemplate, OutboxEmailDto } from '@models/notification';
import type { ApiTestContext } from '@support/api-test-context';
import type { Shopper } from '@support/shopper';

// Helpers of the planted specs for notification-service, delivery-service and llm-service (B41-B52).

/** What `list_products` returned to the model. */
export interface ProductListOutput {
  products: { id: number; name: string }[];
  total: number;
  page: number;
  size: number;
}

/** The function outputs of one tool chat, by tool name (each tool is called once by ollama-mock's scenarios). */
export interface ToolOutputs {
  list: ProductListOutput;
  snapshot: Record<string, unknown>;
}

/**
 * Sends `prompt` to the tool chat with the published tool definitions and returns what the tools answered.
 * ollama-mock replays a fixed scenario per prompt, so the tool calls are deterministic.
 */
export async function toolChat(shopper: Shopper, prompt: string): Promise<ToolOutputs> {
  const llm = new LlmClient(shopper.api.request, shopper.token);
  const definitions = await llm.toolDefinitions();
  await expect(definitions, 'Tool definitions').toHaveStatus(200);
  const response = await llm.chatWithTools([{ role: 'user', content: prompt }], await definitions.json());
  await expect(response, `Tool chat: ${prompt}`).toHaveStatus(200);
  const toolMessages = sseEvents<ChatResponseDto>(await response.text())
    .map((event) => event.message)
    .filter((message) => message?.role === 'tool');
  const output = (name: string) => JSON.parse(toolMessages.find((message) => message?.tool_name === name)?.content ?? 'null');
  return { list: output('list_products'), snapshot: output('get_product_snapshot') };
}

/** The customer's emails of one template, in the order My notifications lists them. */
export async function emailsOf(shopper: Shopper, template: NotificationTemplate): Promise<NotificationEmailDto[]> {
  const response = await new NotificationsClient(shopper.api.request, shopper.token).emails();
  await expect(response, `Notification emails of ${shopper.username}`).toHaveStatus(200);
  return ((await response.json()) as NotificationEmailPageDto).content.filter((email) => email.template === template);
}

export class PlantedServices {
  @step('wait until {0} has {2} {1} email(s)')
  static async waitForEmails(shopper: Shopper, template: NotificationTemplate, count: number): Promise<NotificationEmailDto[]> {
    await expect.poll(async () => (await emailsOf(shopper, template)).length,
      { message: `${count} ${template} email(s)`, timeout: ASYNC_TIMEOUT, intervals: POLL_INTERVALS }).toBe(count);
    return emailsOf(shopper, template);
  }

  /** The body of the email of `template` the local-outbox transport sent to the customer (administrators read it). */
  @step('wait for the {1} email text of the customer')
  static async waitForOutboxMessage(api: ApiTestContext, shopper: Shopper, template: NotificationTemplate): Promise<string> {
    const notifications = new NotificationsClient(api.request, await api.getAdminToken());
    const find = async () => {
      const response = await notifications.outbox();
      await expect(response, 'Local notification outbox').toHaveStatus(200);
      return ((await response.json()) as OutboxEmailDto[])
        .find((sent) => sent.payload.to === shopper.user.email && sent.payload.template === template);
    };
    await expect.poll(async () => (await find()) !== undefined,
      { message: `${template} email reaches the outbox`, timeout: ASYNC_TIMEOUT, intervals: POLL_INTERVALS }).toBe(true);
    return (await find())!.payload.message;
  }

  /** Advances the courier until the delivery is in `status` with `attempts` made (bounded). */
  @step('advance delivery {1} until {2} after {3} attempt(s)')
  static async advanceUntil(client: DeliveriesClient, id: number, status: DeliveryStatus, attempts: number, maxSteps = 8): Promise<DeliveryDto> {
    for (let i = 0; i < maxSteps; i++) {
      const response = await client.advance(id);
      await expect(response, `Advance delivery ${id}`).toHaveStatus(200);
      const delivery: DeliveryDto = await response.json();
      if (delivery.status === status && delivery.attempts === attempts) return delivery;
    }
    throw new Error(`Delivery ${id} did not reach ${status} after ${attempts} attempt(s) within ${maxSteps} steps`);
  }

  /** Waits until the scheduled courier has moved the delivery of `orderId` past PACKED by itself. */
  @step('wait until the courier moves the delivery of order {1}')
  static async waitForCourierStep(client: DeliveriesClient, orderId: number): Promise<void> {
    await expect.poll(async () => {
      const response = await client.ofOrder(orderId);
      return ((await response.json()) as DeliveryDto).events.length;
    }, { message: `the courier moves the delivery of order ${orderId}`, timeout: ASYNC_TIMEOUT, intervals: POLL_INTERVALS })
      .toBeGreaterThan(2);
  }
}
