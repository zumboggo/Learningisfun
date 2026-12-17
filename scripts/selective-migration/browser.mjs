import assert from 'node:assert/strict';
import { fixture, trialGroups, deck } from './synthetic.mjs';
import { planMigration, hash } from './model.mjs';
import { trialStore } from './trial-store.mjs';

export async function rehearse({ page, base, records, offline, fixtures }) {
  const { source, destination, scope } = await fixture();
  const fingerprint = hash(source),
    plan = planMigration(source, destination, scope),
    groups = trialGroups(plan.items);
  const before = await records('student_card_state'),
    eventsBefore = await records('flashcard_review_events');
  async function put(table, row) {
    await page.evaluate(
      async ({ table, row }) => {
        const db = await new Promise((ok, no) => {
          const r = indexedDB.open('LearningIsFunDB:s4-fixture');
          r.onsuccess = () => ok(r.result);
          r.onerror = () => no(r.error);
        });
        try {
          await new Promise((ok, no) => {
            const tx = db.transaction(table, 'readwrite');
            tx.objectStore(table).put(row);
            tx.oncomplete = ok;
            tx.onerror = () => no(tx.error);
          });
        } finally {
          db.close();
        }
      },
      { table, row },
    );
  }
  const run = (action, limit) =>
    page.evaluate(trialStore, { groups, action, limit });
  await put('app_metadata', {
    key: 'session8-isolated-rehearsal',
    value: 'disposable',
  });
  assert.equal((await run('apply', 3)).applied, 3);
  assert.equal((await run('apply')).reused, 3);
  assert.equal((await run('apply')).reused, groups.length);
  for (const item of plan.items) {
    const s = (await records('student_card_state')).find(
      (r) => r.cardId === item.id,
    );
    if (!item.card) {
      assert.equal(s, undefined);
      continue;
    }
    assert.deepEqual(JSON.parse(s.fsrsState), item.card);
    assert.equal(s.dueDate, item.card.due);
  }
  assert.equal((await run('rollback', 3)).removed, 3);
  assert.equal((await run('rollback')).removed, groups.length - 3);
  assert.deepEqual(await records('student_card_state'), before);
  assert.equal((await run('apply')).applied, groups.length);
  // Mirror the isolated content read endpoint. No backend writes are possible.
  for (const group of groups)
    for (const [table, row] of group.rows)
      if (['flashcard_cards', 'flashcard_decks'].includes(table))
        fixtures[table].push(row);
  const open = () => page.goto(base + '#/decks/' + deck + '/review');
  const btn = (name) => page.getByRole('button', { name, exact: true });
  await open();
  await btn('Start mixed session').waitFor();
  await offline(true);
  await page.reload();
  await btn('Start mixed session').click();
  await btn('Reveal answer').click();
  await page
    .getByRole('button', { name: /^Good\b/ })
    .first()
    .waitFor();
  // An edited note and a new linked review each protect their own imported card.
  const notes = await records('student_deck_notes'),
    note = notes.find((r) => r.cardId === plan.items[0].id);
  await put('student_deck_notes', {
    ...note,
    personalNote: 'My edit after import',
  });
  await put('card_reviews', {
    $id: 'trial-followup',
    cardId: plan.items[1].id,
    userId: scope.destinationOwner,
  });
  const rolled = await run('rollback');
  assert.equal(rolled.protected, 3);
  assert.equal(rolled.removed, groups.length - 3);
  const retained = (await records('flashcard_cards')).filter(
    (c) => c.deckId === deck,
  );
  assert.deepEqual(
    retained.map((c) => c.$id).sort(),
    plan.items
      .slice(0, 2)
      .map((c) => c.id)
      .sort(),
  );
  assert.deepEqual(
    (await records('student_card_state')).filter((s) => s.deckId !== deck),
    before,
  );
  assert.deepEqual(await records('flashcard_review_events'), eventsBefore);
  assert.equal(hash(source), fingerprint);
  console.log(
    'Browser trial passed: 10 native cards; interrupted apply and rollback, exact FSRS fields, duplicate replay, offline review from the deck entry point, new note and review protected.',
  );
}
