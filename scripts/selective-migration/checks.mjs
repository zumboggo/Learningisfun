import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { fsrs } from 'ts-fsrs';
import { planMigration, hash, fsrsSnapshot } from './model.mjs';
import { fixture, trialGroups, owner, deck } from './synthetic.mjs';
import { trialStore } from './trial-store.mjs';
const base = await fixture(),
  plan = (f) => planMigration(f.source, f.destination, f.scope);
const clone = () => structuredClone(base);
test('read-only preview is repeatable and leaves both inputs byte-identical', () => {
  const f = clone(),
    before = hash(f),
    p = plan(f);
  assert.deepEqual(plan(f), p);
  assert.equal(hash(f), before);
  assert.deepEqual(p.counts, {
    'Optional import': 10,
    'Reuse existing': 2,
    'Conflicting history': 1,
    Review: 2,
    Excluded: 1,
  });
  assert.deepEqual(
    p.episodes.map((e) => e.action),
    ['Dry run only', 'Already present', 'Review edition'],
  );
  assert.equal(p.items[0].recording, p.items[4].recording);
  assert.equal(p.items[8].recording, undefined);
  assert.equal(p.items[0].card.due, '2026-12-30T02:00:00.000Z');
  assert.equal(p.items[1].suspended, true);
  assert.ok(p.items[2].buriedUntil);
});
test('unknown source stays unknown and selected owners and version must match', () => {
  const f = clone();
  assert.equal(planMigration(null, f.destination, f.scope).counts, null);
  for (const k of ['sourceOwner', 'destinationOwner'])
    assert.throws(() =>
      planMigration(f.source, f.destination, {
        ...f.scope,
        [k]: 'someone-else',
      }),
    );
  f.source.words[0].owner = 'another-reader';
  assert.equal(plan(f).rows[0].action, 'Excluded');
  f.destination.cards[0].historyOwner = 'another-reader';
  assert.throws(() => plan(f), /owner/);
  delete f.destination.cards[0].historyOwner;
  f.source.scheduler = 'other';
  assert.throws(() => plan(f));
});
test('stable origin changed meaning and two homographs require review', () => {
  const f = clone(),
    original = plan(f).items[0];
  f.destination.cards.push({
    origin: original.origin,
    id: 'original',
    word: '无',
    meaning: 'none',
    language: 'zh-CN',
    pinyin: 'wú',
  });
  assert.equal(plan(f).rows[0].action, 'Review');
  assert.equal(plan(f).rows[13].action, 'Review');
});
test('existing history never overwritten; unknown destination state flagged', () => {
  const f = clone();
  f.destination.cards[0].reviews = [
    { id: 'another-event', at: f.source.words[10].updatedAt, rating: 'hard' },
  ];
  assert.equal(plan(f).rows[10].action, 'Conflicting history');
  delete f.destination.cards[0].reviews;
  delete f.destination.cards[0].fsrs;
  assert.equal(plan(f).rows[10].action, 'Conflicting history');
});
test('unknown legacy schedule, malformed history, missing digest and stale episode explicitly classified', () => {
  const f = clone();
  delete f.source.words[0].fsrsLapses;
  assert.equal(plan(f).rows[0].action, 'Review');
  f.source.words[3].reviews = [
    { id: 'historic-2', at: f.source.words[3].createdAt, rating: 'easy' },
  ];
  assert.equal(plan(f).rows[2].action, 'Review');
  assert.equal(plan(f).rows[3].action, 'Review');
  delete f.source.words[1].recordingDigest;
  delete f.destination.recordings[1].sha256;
  assert.equal(
    plan(f).items.find((i) => i.word === f.source.words[1].word)?.recording,
    undefined,
  );
  f.source.episodes[0].lines.push(f.source.episodes[0].lines[0]);
  assert.equal(plan(f).episodes[0].action, 'Review identities');
});
test('untouched unscheduled vocabulary remains new with no fabricated due date', () => {
  const f = clone(),
    w = f.source.words[3];
  for (const k of Object.keys(w)) if (k.startsWith('fsrs')) delete w[k];
  const item = plan(f).items.find((x) => x.word === w.word);
  assert.equal(item.card, null);
  assert.ok(
    !trialGroups([item])[1].rows.some(([k]) => k === 'student_card_state'),
  );
  const scheduledNew = {
    ...base.source.words[3],
    fsrsDueAt: base.source.words[3].updatedAt,
  };
  const edited = clone();
  edited.source.words[3] = scheduledNew;
  assert.equal(plan(edited).rows[3].action, 'Review');
  w.lastReviewedAt = w.createdAt;
  assert.equal(plan(f).rows[3].action, 'Review');
});
test('FSRS raw instants and precision retained, future scheduling follows native LIF interval ordering', () => {
  const w = {
    ...base.source.words[0],
    fsrsIntervalDays: 800,
    fsrsStability: 850.1234,
    fsrsDueAt: '2029-02-01T08:00:00+08:00',
  };
  const s = fsrsSnapshot(w);
  assert.equal(s.scheduled_days, 800);
  assert.equal(s.stability, 850.1234);
  assert.equal(s.due, '2029-02-01T00:00:00.000Z');
  const r = fsrs({
    maximum_interval: 365,
    request_retention: 0.9,
    enable_short_term: true,
    learning_steps: ['1m', '5m'],
    relearning_steps: ['1m', '5m'],
  }).repeat(s, new Date(s.due));
  assert.deepEqual(
    [1, 2, 3, 4].map((n) => r[n].card.scheduled_days),
    [0, 365, 366, 367],
  );
});
const request = (q) =>
  new Promise((ok, no) => {
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
async function createTrial() {
  globalThis.indexedDB = new IDBFactory();
  const open = indexedDB.open('LearningIsFunDB:s4-fixture', 1);
  open.onupgradeneeded = () => {
    for (const table of [
      'app_metadata',
      'flashcard_decks',
      'flashcard_cards',
      'student_card_state',
      'student_deck_notes',
      'card_reviews',
      'flashcard_review_events',
      'sync_queue',
    ]) {
      const s = open.result.createObjectStore(table, {
        keyPath: table === 'app_metadata' ? 'key' : '$id',
      });
      if (table === 'flashcard_cards') s.createIndex('deckId', 'deckId');
    }
  };
  const db = await request(open),
    groups = trialGroups(plan(clone()).items);
  const write = (table, row) =>
    request(db.transaction(table, 'readwrite').objectStore(table).put(row));
  const read = (table) =>
    request(db.transaction(table).objectStore(table).getAll());
  const run = (action, limit) => trialStore({ groups, action, limit });
  await write('app_metadata', { key: 'currentUserId', value: owner });
  await write('app_metadata', {
    key: 'session8-isolated-rehearsal',
    value: 'disposable',
  });
  return { read, write, run, db, groups };
}
test('atomic apply, retries after interruption and lost acknowledgement, clean reversible rollback', async () => {
  const { groups, run, read, write, db } = await createTrial();
  try {
    await write('flashcard_cards', {
      $id: 'unrelated',
      deckId: 'unrelated',
      front: 'Existing',
    });
    assert.equal((await run('apply', 3)).applied, 3);
    assert.equal((await run('apply')).applied, groups.length - 3);
    assert.equal((await run('apply')).reused, groups.length);
    assert.equal((await read('student_card_state')).length, 8);
    assert.equal((await read('card_reviews')).length, 0);
    assert.equal((await read('flashcard_review_events')).length, 0);
    assert.equal((await run('rollback', 4)).removed, 4);
    assert.equal((await run('rollback')).removed, groups.length - 4);
    assert.deepEqual(await read('flashcard_cards'), [
      { $id: 'unrelated', deckId: 'unrelated', front: 'Existing' },
    ]);
    assert.equal((await read('flashcard_decks')).length, 0);
    assert.equal((await run('rollback')).removed, 0);
  } finally {
    db.close();
  }
});
test('rollback protects notes, related reviews, queued operations and the containing deck', async () => {
  const { groups, run, read, write, db } = await createTrial();
  try {
    await run('apply');
    const [a, b, c] = groups.slice(1).map((g) => g.id);
    await write('student_deck_notes', {
      $id: owner + '_' + a,
      userId: owner,
      cardId: a,
      personalNote: 'My change',
    });
    await write('flashcard_review_events', { $id: 'new-review', cardId: b });
    await write('sync_queue', {
      $id: 'new-event',
      entityId: 'new-event',
      payload: { cardId: c },
    });
    assert.equal((await run('rollback')).protected, 4);
    assert.equal((await read('flashcard_decks'))[0].$id, deck);
    assert.deepEqual(
      (await read('flashcard_cards')).map((r) => r.$id).sort(),
      [a, b, c].sort(),
    );
  } finally {
    db.close();
  }
});
test('foreign user and missing marker rejected; mid-group collision rolls back the group', async () => {
  const { groups, run, read, write, db } = await createTrial();
  try {
    await write('app_metadata', {
      key: 'currentUserId',
      value: 'someone-else',
    });
    await assert.rejects(run('apply'), /owner/);
    await write('app_metadata', { key: 'currentUserId', value: owner });
    await write('app_metadata', {
      key: 'session8-isolated-rehearsal',
      value: 'wrong',
    });
    await assert.rejects(run('apply'), /marker/);
    await write('app_metadata', {
      key: 'session8-isolated-rehearsal',
      value: 'disposable',
    });
    await write('student_card_state', {
      $id: owner + '_' + groups[1].id,
      legacy: true,
    });
    await assert.rejects(run('apply'), /collision/i);
    assert.equal((await read('flashcard_cards')).length, 0);
    assert.deepEqual(await read('student_card_state'), [
      { $id: owner + '_' + groups[1].id, legacy: true },
    ]);
  } finally {
    db.close();
  }
});
