import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { AuthClient } from '@api/auth.client';
import { PasswordResetClient } from '@support/planted/backend';

test.describe('B15 password reset link', { tag: ['@planted', '@accounts', '@security'] }, () => {
  test('B15 a password reset token works only once', async ({ api, shopper }) => {
    // given: the local stack returns the reset token in the forgot-password response
    const passwordReset = new PasswordResetClient(api.request);
    const forgot = await passwordReset.forgot(shopper.username);
    await expect(forgot, 'Forgot password').toHaveStatus(202);
    const { token } = await forgot.json();
    await expect(await passwordReset.reset(token, 'First-Reset-123!'), 'First reset').toHaveStatus(200);

    // when
    const again = await passwordReset.reset(token, 'Second-Reset-456!');

    // then
    await expect(again, 'Second reset with the same token').toHaveStatus(expected({ normal: 400, planted: 200 }));
    const login = await new AuthClient(api.request).login({ username: shopper.username, password: 'Second-Reset-456!' });
    await expect(login, 'Sign-in with the second password').toHaveStatus(expected({ normal: 422, planted: 200 }));
  });
});
