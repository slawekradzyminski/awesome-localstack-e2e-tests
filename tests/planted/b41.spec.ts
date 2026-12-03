import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { InboxReceiver, createInbox } from '@support/webhooks';

test.describe('B41 re-enabled webhook', { tag: ['@planted', '@webhooks'] }, () => {
  test('B41 re-enabling a webhook clears its failures', async ({ shopper }) => {
    // given
    const receiver = await InboxReceiver.subscribe(shopper, ['order.created']);
    const { id } = receiver.subscription;
    await expect(await shopper.webhooks.deleteInbox(receiver.inbox.token), 'Delete the target inbox').toHaveStatus(204);
    await expect(await shopper.webhooks.ping(id), 'First failing ping').toHaveStatus(201);
    await expect(await shopper.webhooks.ping(id), 'Second failing ping').toHaveStatus(201);
    const { url } = await createInbox(shopper.webhooks);
    const disabled = await shopper.webhooks.update(id, { url, events: ['order.created'], active: false });
    await expect(disabled, 'Disable the webhook').toHaveStatus(200);

    // when
    const response = await shopper.webhooks.update(id, { url, events: ['order.created'], active: true });

    // then
    await expect(response, 'Enable the webhook').toHaveStatus(200);
    expect(await (await shopper.webhooks.getById(id)).json()).toMatchObject({
      active: true,
      consecutiveFailures: expected({ normal: 0, planted: 2 }),
      disabledReason: null,
    });
  });
});
