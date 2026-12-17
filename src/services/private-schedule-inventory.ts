import { db } from '@/db/schema';
import { SUPER_SUPPORTIVE_DECK_ID as deck } from './personal-workspace';

// A diagnostic export of the active device. Select numeric scheduler fields explicitly
// so author content, notes, unrelated properties and authentication data cannot enter it.
export async function privateScheduleInventory(owner: string) {
  const account = db;
  return account.transaction(
    'r',
    account.app_metadata,
    account.student_card_state,
    async () => {
      if (
        !owner ||
        (await account.app_metadata.get('currentUserId'))?.value !== owner
      )
        throw Error('Reopen the workspace in your account.');
      const rows = await account.student_card_state
        .where('deckId')
        .equals(deck)
        .and((r) => r.userId === owner)
        .toArray();
      const diagnostic = rows
        .map((row) => {
          let saved;
          try {
            saved = JSON.parse(row.fsrsState);
          } catch {
            /* Keep the card reference when its state cannot be read. */
          }
          const fields = [
            'state',
            'stability',
            'difficulty',
            'elapsed_days',
            'scheduled_days',
            'learning_steps',
            'reps',
            'lapses',
          ] as const;
          const clean: Record<string, number | string> = {};
          for (const field of fields)
            if (Number.isFinite(saved?.[field])) clean[field] = saved[field];
          for (const field of ['due', 'last_review']) {
            const value = saved?.[field];
            if (typeof value === 'string' && Number.isFinite(Date.parse(value)))
              clean[field] = new Date(value).toISOString();
          }
          return {
            cardId: row.cardId,
            reviewCount: row.reviewCount,
            fsrs: clean,
          };
        })
        .sort((a, b) => a.cardId.localeCompare(b.cardId));
      return {
        format: 'lif-personal-schedule-inventory-v1',
        account: owner,
        deck,
        createdAt: new Date().toISOString(),
        records: diagnostic,
      };
    },
  );
}
