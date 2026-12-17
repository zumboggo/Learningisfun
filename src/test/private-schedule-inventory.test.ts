import 'fake-indexeddb/auto';
import { beforeEach, expect, it } from 'vitest';
import { db } from '@/db/schema';
import { privateScheduleInventory } from '@/services/private-schedule-inventory';
import { SUPER_SUPPORTIVE_DECK_ID as deck } from '@/services/personal-workspace';
import type { StudentCardState } from '@/types';
beforeEach(async () => {
  await db.app_metadata.clear();
  await db.student_card_state.clear();
  await db.app_metadata.put({ key: 'currentUserId', value: 'fixture-a' });
});
it('exports only the active learner and selected deck with strictly typed scheduling evidence', async () => {
  const row = {
    cardId: 'one',
    deckId: deck,
    userId: 'fixture-a',
    reviewCount: 4,
    fsrsState: JSON.stringify({
      due: '2026-12-18T08:00:00+08:00',
      reps: 4,
      difficulty: 'private',
      additional: 'private',
    }),
  };
  await db.student_card_state.bulkPut([
    { $id: 'a', ...row },
    { $id: 'b', ...row, userId: 'fixture-b' },
    { $id: 'c', ...row, deckId: 'other' },
    { $id: 'd', ...row, cardId: 'two', fsrsState: 'legacy' },
  ] as StudentCardState[]);
  const exported = await privateScheduleInventory('fixture-a');
  expect(exported.records).toEqual([
    {
      cardId: 'one',
      reviewCount: 4,
      fsrs: { due: '2026-12-18T00:00:00.000Z', reps: 4 },
    },
    { cardId: 'two', reviewCount: 4, fsrs: {} },
  ]);
  expect(await db.student_card_state.count()).toBe(4);
});
it('refuses a different owner and represents an empty schedule accurately', async () => {
  await expect(privateScheduleInventory('fixture-b')).rejects.toThrow(
    /account/,
  );
  expect((await privateScheduleInventory('fixture-a')).records).toEqual([]);
});
