import { test, expect } from '@fixtures';
import { expected } from '@support/bug-mode';
import { toolChat } from '@support/planted/services';

test.describe('B52 product snapshot tool', { tag: ['@planted', '@llm'] }, () => {
  test('B52 the snapshot describes the product the list named', async ({ shopper }) => {
    // when
    const { list, snapshot } = await toolChat(shopper, 'Walk me through a two-step catalog lookup where you narrate between tool calls');

    // then
    const [first] = list.products;
    expect(snapshot.id).toBe(expected({ normal: first.id, planted: first.id + 1 }));
  });
});
