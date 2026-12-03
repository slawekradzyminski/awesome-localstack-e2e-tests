import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { earnPoints } from '@support/tenders';

test.describe('B01 loyalty tier', { tag: ['@planted', '@loyalty'] }, () => {
  test('B01 1000 loyalty points reach SILVER', async ({ shopper }) => {
    // given
    await earnPoints(shopper, 1000);

    // when
    const account = await shopper.loyaltyAccount();

    // then
    expect(account.lifetimeEarned).toBe(1000);
    expect(account.tier).toBe(expected({ normal: 'SILVER', planted: 'BRONZE' }));
  });
});
