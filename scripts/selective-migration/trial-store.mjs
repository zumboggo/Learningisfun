// Test runner only. This function is also evaluated in a temporary loopback browser profile.
export async function trialStore({ groups, action, limit = Infinity }) {
  const dbName = 'LearningIsFunDB:s4-fixture',
    marker = 'session8-isolated-rehearsal',
    deck = 'daily-use-trial';
  if (
    typeof location !== 'undefined' &&
    !['127.0.0.1', 'localhost'].includes(location.hostname)
  )
    throw Error('Trial requires a disposable local origin.');
  const req = (q) =>
    new Promise((ok, no) => {
      q.onsuccess = () => ok(q.result);
      q.onerror = () => no(q.error);
    });
  const db = await req(indexedDB.open(dbName));
  const tables = [
    'flashcard_decks',
    'flashcard_cards',
    'student_card_state',
    'student_deck_notes',
    'app_metadata',
    'card_reviews',
    'flashcard_review_events',
    'sync_queue',
  ];
  const done = (tx) =>
    new Promise((ok, no) => {
      tx.oncomplete = () => ok();
      tx.onabort = () => no(tx.error || Error('Transaction aborted'));
      tx.onerror = () => {};
    });
  const result = { applied: 0, reused: 0, removed: 0, protected: 0 };
  try {
    for (const group of (action === 'rollback'
      ? [...groups].reverse()
      : groups
    ).slice(0, limit)) {
      if (
        !['apply', 'rollback'].includes(action) ||
        !(group.id === deck || /^mv_[a-f0-9]{24}$/.test(group.id))
      )
        throw Error('Invalid trial group');
      const tx = db.transaction(tables, 'readwrite'),
        commit = done(tx),
        metadata = tx.objectStore('app_metadata');
      try {
        if (
          (await req(metadata.get(marker)))?.value !== 'disposable' ||
          (await req(metadata.get('currentUserId')))?.value !== 's4-fixture'
        )
          throw Error('Missing isolated trial owner or marker');
        const receiptKey = 'migration-trial:' + group.id,
          original = await req(metadata.get(receiptKey));
        if (action === 'apply') {
          if (original) {
            if (original.value !== JSON.stringify(group.rows))
              throw Error('Changed import snapshot');
            result.reused++;
          } else {
            for (const [name, row] of group.rows) {
              const store = tx.objectStore(name),
                key = row.$id || row.key;
              if (await req(store.get(key)))
                throw Error('Destination collision');
              await req(store.add(row));
            }
            await req(
              metadata.add({
                key: receiptKey,
                value: JSON.stringify(group.rows),
              }),
            );
            result.applied++;
          }
        } else if (original) {
          const rows = JSON.parse(original.value);
          let safe = true;
          for (const [name, row] of rows) {
            const found = await req(
              tx.objectStore(name).get(row.$id || row.key),
            );
            if (JSON.stringify(found) !== JSON.stringify(row)) safe = false;
          }
          if (group.id === deck) {
            if (
              (await req(
                tx.objectStore('flashcard_cards').index('deckId').count(deck),
              )) > 0
            )
              safe = false;
          } else {
            for (const name of ['card_reviews', 'flashcard_review_events'])
              if (
                (await req(tx.objectStore(name).getAll())).some(
                  (r) => r.cardId === group.id,
                )
              )
                safe = false;
            if (
              (await req(metadata.getAll())).some(
                (r) =>
                  (r.key.startsWith('reading-context:') ||
                    r.key.startsWith('vocabulary-edit:')) &&
                  !rows.some(
                    ([n, x]) => n === 'app_metadata' && x.key === r.key,
                  ) &&
                  r.value.includes(group.id),
              )
            )
              safe = false;
          }
          if (
            (await req(tx.objectStore('sync_queue').getAll())).some(
              (r) =>
                r.entityId === group.id ||
                JSON.stringify(r.payload || {}).includes(group.id),
            )
          )
            safe = false;
          if (safe) {
            for (const [name, row] of rows)
              await req(tx.objectStore(name).delete(row.$id || row.key));
            await req(metadata.delete(receiptKey));
            result.removed++;
          } else result.protected++;
        }
        await commit;
      } catch (e) {
        try {
          tx.abort();
        } catch {}
        await commit.catch(() => {});
        throw e;
      }
    }
    return result;
  } finally {
    db.close();
  }
}
