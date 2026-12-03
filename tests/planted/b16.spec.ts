import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { generateUser } from '@support/generators/user.generator';

test.describe('B16 sign-up name length', { tag: ['@planted', '@accounts'] }, () => {
  test('B16 a four-letter first name is accepted at sign-up', async ({ api }) => {
    // given
    const user = { ...generateUser(), firstName: 'Anna' };

    // when
    const response = await api.registerUser(user);

    // then
    await expect(response, 'Sign-up with first name Anna').toHaveStatus(expected({ normal: 201, planted: 400 }));
  });
});
