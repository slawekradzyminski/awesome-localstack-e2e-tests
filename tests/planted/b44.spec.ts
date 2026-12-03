import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { PlantedServices, emailsOf } from '@support/planted/services';

test.describe('B44 notification list order', { tag: ['@planted', '@notifications'] }, () => {
  test('B44 My notifications lists the newest email first', { tag: '@slow' }, async ({ shopper }) => {
    // given
    const { order: first } = await shopper.placeOrder(20);
    await shopper.payAndWaitForPaid(first.id);
    await PlantedServices.waitForEmails(shopper, 'PAYMENT_RECEIVED', 1);
    const { order: second } = await shopper.placeOrder(30);
    await shopper.payAndWaitForPaid(second.id);
    await PlantedServices.waitForEmails(shopper, 'PAYMENT_RECEIVED', 2);

    // when
    const emails = await emailsOf(shopper, 'PAYMENT_RECEIVED');

    // then
    const newest = `Payment received for order #${second.id}`;
    const oldest = `Payment received for order #${first.id}`;
    expect(emails.map((email) => email.subject)).toEqual(expected({ normal: [newest, oldest], planted: [oldest, newest] }));
  });
});
