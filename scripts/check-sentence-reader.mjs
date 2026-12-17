// Production frontend, isolated browser profile and synthetic Appwrite transport.
import assert from 'node:assert/strict';
import { readingWordContext } from '../functions/learning-content/src/reading-word-context.js';
import { scopedDataAction } from '../functions/learning-content/src/scoped-data.js';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  academicFixtures,
  articleResponse,
  extendedChecks,
} from './sentence-reader/browser-checks.mjs';
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
);
const base = process.env.LIF_PREVIEW || 'http://127.0.0.1:4195/Learningisfun/';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
  throw Error('Use a local preview for fixtures.');
const episodeCheck = process.argv.includes('--episodes');
const travel = process.argv.includes('--travel');
const profile = travel || (episodeCheck && process.argv.includes('--installed'))
  ? await mkdtemp(join(tmpdir(), 'lif-session6-chrome-'))
  : undefined;
const options = { executablePath: process.env.CHROME_PATH || undefined };
const persistent = profile
  ? await chromium.launchPersistentContext(profile, {
      ...options,
      headless: false,
      viewport: null,
      reducedMotion: 'reduce',
    })
  : undefined;
const browser = persistent?.browser() || (await chromium.launch(options));
const ctx =
    persistent || (await browser.newContext({ reducedMotion: 'reduce' })),
  now = new Date().toISOString();
const user = {
  $id: episodeCheck ? '6a7bc5ea003e7aecc810' : 's4-fixture',
  name: 'Practice learner',
  role: episodeCheck ? 'teacher' : 'student',
  email: 'fixture@example.invalid',
  lastSyncAt: now,
  deviceId: 'test',
  createdAt: now,
};
const cls = {
  $id: 'fixture-class',
  name: 'Practice class',
  courseName: 'Practice',
  teacherId: 'teacher-fixture',
  status: 'active',
  createdAt: now,
};
const deck = {
  $id: 'support',
  title: 'Super Supportive Vocabulary',
  creatorId: 'fixture-teacher',
  type: 'teacher',
  status: 'published',
  createdAt: now,
  updatedAt: now,
};
const card = {
  $id: 'friend',
  deckId: deck.$id,
  front: '朋友',
  back: 'friend',
  frontMarkdown: '朋友',
  backMarkdown: 'friend',
  languageMedia: JSON.stringify({
    language: 'zh-CN',
    pronunciation: 'péngyou',
  }),
  sortOrder: 0,
  tags: [],
  hint: '',
  createdAt: now,
};
const state = {
  $id: 'established',
  cardId: card.$id,
  userId: user.$id,
  deckId: deck.$id,
  repetitions: 7,
  stability: 48,
  lastReview: now,
  due: now,
};
const fixtures = {
  ...academicFixtures(user, cls, now),
  users: [user],
  app_metadata: [{ key: 'currentUserId', value: user.$id }],
  classes: [cls],
  class_members: [
    { $id: 'member', userId: user.$id, classId: cls.$id, role: 'student' },
  ],
  flashcard_decks: [deck],
  flashcard_cards: [card],
  deck_assignments: [
    {
      $id: 'assigned',
      deckId: deck.$id,
      classId: cls.$id,
      isRequired: false,
      assignedAt: now,
    },
  ],
  student_card_state: [state],
};
const vocabularyCheck = episodeCheck || process.argv.includes('--vocabulary');
if (vocabularyCheck) {
  card.languageMedia = JSON.stringify({
    ...JSON.parse(card.languageMedia),
    audio: 'pronunciation/v1/a30b0fa2d704beb05aaf378d.mp3',
  });
  Object.assign(state, {
    status: 'review',
    intervalDays: 32,
    difficulty: 4.2,
    dueDate: '2027-01-05T00:00:00Z',
    reviewCount: 7,
    lastReviewAt: now,
  });
  const event = {
    userId: user.$id,
    cardId: 'friend',
    deckId: deck.$id,
    sessionId: 'former-study',
    rating: 'good',
    reviewedAt: now,
    syncStatus: 'synced',
  };
  const story = JSON.parse(
    await readFile('public/reader/lost-in-chengdu.json', 'utf8'),
  );
  const words = [
    ...new Map(
      story.chapters
        .flatMap((ch) => ch.sentences)
        .flatMap((s) => s.groups)
        .filter((g) => g.text.length >= 2 && g.gloss && g.text !== '朋友')
        .map((g) => [g.text, g]),
    ).values(),
  ].slice(0, 55);
  fixtures.flashcard_cards.push(
    ...words.map((g, i) => ({
      ...card,
      $id: 'phrase-' + i,
      front: g.text,
      frontMarkdown: g.text,
      back: g.gloss,
      backMarkdown: g.gloss,
      languageMedia: JSON.stringify({
        language: 'zh-CN',
        translationLanguage: 'en',
        pronunciation: g.pinyin,
        audio: g.audio,
        reverse: true,
      }),
    })),
  );
  const known = fixtures.flashcard_cards.find((c) => c.front === '刚到');
  if (known)
    fixtures.student_card_state.push({
      ...state,
      $id: 'established-first',
      cardId: known.$id,
    });
  fixtures.flashcard_review_events = [{ ...event, $id: 'review-history' }];
  fixtures.flashcard_cards.push({
    ...card,
    $id: 'friend-other',
    back: 'a romantic partner',
    backMarkdown: 'a romantic partner',
  });
}
let editAttempts = 0,
  episodeWrites = 0;
const tenSaves = { calls: 0, bytes: 0 };
const contexts = new Map();
let translationCalls = 0;
let lostAck = false,
  retriedContext = false;
const backendRows = { ...fixtures, reading_word_contexts: [] };
const backend = {
  listDocuments: async (_, table, queries = []) => {
    let rows = backendRows[table] || [];
    for (const query of queries) {
      const q = typeof query === 'string' ? JSON.parse(query) : query;
      if (q.method === 'equal')
        rows = rows.filter((r) => q.values.includes(r[q.attribute]));
    }
    return { documents: rows, total: rows.length };
  },
  getDocument: async (_, table, id) => {
    const r = backendRows[table]?.find((r) => r.$id === id);
    if (!r) throw Object.assign(Error('Unknown fixture record'), { code: 404 });
    return r;
  },
  createDocument: async (_, table, id, data) => {
    const rows = (backendRows[table] ??= []);
    if (rows.some((r) => r.$id === id))
      throw Object.assign(Error('Duplicate ID'), { code: 409 });
    const obj = { $id: id, ...data };
    rows.push(obj);
    return obj;
  },
  updateDocument: async (_, table, id, data) =>
    Object.assign(await backend.getDocument(_, table, id), data),
};
const invoke = (fn, body) =>
  fn({
    db: backend,
    databaseId: 'fixture',
    userId: user.$id,
    memberClassIds: new Set([cls.$id]),
    profile: user,
    body,
  });
let page = await ctx.newPage(),
  offline = false,
  downloads = 0,
  network = 0,
  offlineMedia = 0;
const saved = new Set();
page.setDefaultTimeout(20000);
page.on('pageerror', (e) => console.error('Browser error', e.message));
const btn = (name) => page.getByRole('button', { name, exact: true });
await ctx.addInitScript(
  (id) =>
    localStorage.setItem(
      'learning-account-scope',
      localStorage.getItem('fixture-account-override') || id,
    ),
  user.$id,
);
await ctx.route('**/*', async (route) => {
  const req = route.request(),
    url = new URL(req.url());
  if (url.origin === new URL(base).origin) network++;
  if (offline) {
    if (url.pathname.endsWith('.mp3')) offlineMedia++;
    return route.abort();
  }
  if (url.origin === new URL(base).origin) {
    if (url.pathname.endsWith('.mp3')) downloads++;
    return route.continue();
  }
  if (req.method() === 'OPTIONS')
    return route.fulfill({
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
      },
    });
  if (!url.pathname.includes('/executions') || req.method() !== 'POST')
    return route.abort();
  const b = JSON.parse(req.postDataJSON().body || '{}');
  if (b.action === 'generateTextTranslation') translationCalls++;
  let result;
  if (['readTexts', 'generateTextTranslation'].includes(b.action))
    result = articleResponse(b, fixtures);
  else if (
    vocabularyCheck &&
    b.action === 'animatedRead' &&
    b.assignmentId === 'vocab-fixture'
  ) {
    result = {
      pack: JSON.parse(
        await readFile(
          'public/stories/shared/chinese-demos/today-youre-the-teacher/episode.json',
          'utf8',
        ),
      ),
      assignment: { id: 'vocab-fixture', classId: cls.$id, version: 1 },
      preview: true,
      attempts: [
        { id: 'offline-attempt', steps: [null], quizzes: [], seed: 1 },
      ],
    };
  } else if (vocabularyCheck && b.action === 'animatedSaveAttempt') {
    episodeWrites++;
    return route.abort();
  } else if (b.action === 'readFlashcardCatalog')
    result = {
      decks: fixtures.flashcard_decks,
      assignments: fixtures.deck_assignments,
      preferences: [],
    };
  else if (b.action === 'readFlashcardDeck')
    result = {
      deck: fixtures.flashcard_decks.find((d) => d.$id === b.deckId),
      revision: now,
      cards: fixtures.flashcard_cards.filter((c) => c.deckId === b.deckId),
    };
  else if (b.action === 'readingWordContexts')
    result = await invoke(readingWordContext, b);
  else if (b.action === 'saveVocabularyEdit') {
    result = await invoke(readingWordContext, b);
    if (b.edit.field === 'sense' && ++editAttempts === 1) return route.abort();
  } else if (b.action === 'saveReadingContext') {
    if (
      vocabularyCheck &&
      JSON.parse(b.value).text?.startsWith('Offline example ')
    ) {
      tenSaves.calls++;
      tenSaves.bytes += Buffer.byteLength(JSON.stringify(b));
    }
    const repeat = contexts.has(b.key);
    result = await invoke(readingWordContext, b);
    contexts.set(result.key, b.value);
    if (repeat) retriedContext = true;
    if (!lostAck) {
      lostAck = true;
      return route.abort();
    }
  } else if (b.action === 'scopedData') {
    if (
      ['create', 'update'].includes(b.operation) &&
      ['flashcard_decks', 'flashcard_cards'].includes(b.collection)
    ) {
      result = await invoke(scopedDataAction, b);
      return route.fulfill({
        json: {
          status: 'completed',
          responseStatusCode: 200,
          responseBody: JSON.stringify(result),
        },
      });
    }
    const list = (fixtures[b.collection] ??= []);
    if (b.operation === 'list')
      result = { documents: list, total: list.length };
    else if (b.operation === 'get')
      result = list.find((x) => x.$id === b.id) || {};
    else if (['update', 'create'].includes(b.operation)) {
      const obj = { ...b.data, $id: b.id },
        old = list.find((d) => d.$id === b.id);
      if (old) Object.assign(old, obj);
      else list.push(obj);
      saved.add(b.id);
      result = obj;
    } else return route.abort();
  } else if (b.action === 'saveFlashcardBatch')
    result = { results: b.operations.map((o) => ({ id: o.id, ok: true })) };
  else return route.abort();
  return route.fulfill({
    json: {
      status: 'completed',
      responseStatusCode: 200,
      responseBody: JSON.stringify(result),
    },
  });
});
async function records(table) {
  return page.evaluate(
    async ({ id, table }) => {
      const db = await new Promise((r) => {
        const q = indexedDB.open('LearningIsFunDB:' + id);
        q.onsuccess = () => r(q.result);
      });
      try {
        return await new Promise((r) => {
          const q = db.transaction(table).objectStore(table).getAll();
          q.onsuccess = () => r(q.result);
        });
      } finally {
        db.close();
      }
    },
    { id: user.$id, table },
  );
}
try {
  await page.goto(base + '#/practice/pronunciation/zh');
  await btn('Study now').waitFor();
  await page.evaluate(
    async ({ id, fixtures }) => {
      const db = await new Promise((r) => {
        const q = indexedDB.open('LearningIsFunDB:' + id);
        q.onsuccess = () => r(q.result);
      });
      await new Promise((resolve, reject) => {
        const tx = db.transaction(Object.keys(fixtures), 'readwrite');
        for (const [name, rows] of Object.entries(fixtures))
          for (const r of rows) tx.objectStore(name).put(r);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    },
    { id: user.$id, fixtures },
  );
  await page.reload();

  if(process.argv.includes('--migration-trial')) {
    await (await import('./selective-migration/browser.mjs')).rehearse({page,base,fixtures,records,offline:async v=>{offline=v;await ctx.setOffline(v)}});
  } else if (episodeCheck) {
    await (await import('./independent-episodes/browser.mjs')).checkEpisodes({ctx,page,base,user,records,backendRows,browser,installed:!!profile,retried:()=>retriedContext,setPage:p=>{page=p},episodeWrites:()=>episodeWrites,traffic:()=>network,offline:async v=>{offline=v;await ctx.setOffline(v)}});
  } else if (travel) {
    await (
      await import('./vocabulary/travel.mjs')
    ).travelChecks({
      page,
      base,
      ctx,
      browser,
      fixtures,
      user,
      setPage: (p) => {
        page = p;
      },
      offline: async (value) => {
        offline = value;
        await ctx.setOffline(value);
      },
      traffic: () => network,
    });
  } else if (process.argv.includes('--benchmark')) {
    await (
      await import('./vocabulary/benchmark.mjs')
    ).benchmark({ page, base, user, deck, card, ctx });
  } else if (vocabularyCheck) {
    await (
      await import('./vocabulary/browser.mjs')
    ).checkVocabulary({
      ctx,
      page,
      base,
      records,
      fixtures,
      backendRows,
      setPage: (p) => {
        page = p;
      },
      offline: async (value) => {
        offline = value;
        await ctx.setOffline(value);
      },
      edits: () => editAttempts,
      episodeWrites: () => episodeWrites,
      network: () => network,
      downloads: () => downloads + offlineMedia,
      tenSaves,
    });
  } else {
    const path = base + '#/read/lost-in-chengdu';
    await page.goto(path);
    await btn('Next sentence').waitFor();
    const act = async (name) => btn(name).click(),
      shot = async (name) =>
        page.screenshot({
          path:
            (process.env.LIF_READER_CAPTURES || 'docs/design/sentence-reader') +
            '/' +
            name +
            '.png',
        });
    await page.setViewportSize({ width: 412, height: 915 });
    await shot('immersion');
    await act('Pinyin');
    await shot('pronunciation');
    await act('Pinyin');
    await act('Meanings');
    await shot('meanings');
    await act('Pinyin');
    await act('Translation');
    await shot('full-support');
    await act('Listen');
    await btn('Stop').waitFor();
    await btn('Listen').waitFor();
    await act('Reading preferences');
    await page.getByText('Offline reading', { exact: true }).click();
    await act('Download for offline reading');
    await page
      .getByText(/Text ready · (\d+) of \1 recordings stored/)
      .waitFor({ timeout: 120000 });
    await act('Close dialog');
    await act('Next sentence');
    const lookupStart = performance.now();
    await btn('当导游').click();
    await page.getByRole('dialog').waitFor();
    const wordSheetMs = Math.round(performance.now() - lookupStart);
    await act('Save to my vocabulary');
    await page.getByText('Saved to Words from Reading.').waitFor();
    await shot('saved-word');
    await act('Close dialog');
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    await btn('朋友').waitFor();
    const before = await records('student_card_state');
    await page.close();
    const reopenStart = performance.now();
    offline = true;
    await ctx.setOffline(true);
    page = await ctx.newPage();
    await page.goto(path);
    await btn('朋友').waitFor();
    const reopenMs = Math.round(performance.now() - reopenStart);
    await btn('朋友').click();
    await page
      .getByRole('button', { name: /Super Supportive Vocabulary/ })
      .click();
    await page
      .getByText('Reading example linked to Super Supportive Vocabulary.')
      .waitFor();
    await act('Close dialog');
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft');
    await btn('当导游').click();
    await page.getByRole('button', { name: /Words from Reading ·/ }).click();
    await page.getByText('Already saved from this sentence.').waitFor();
    await act('Close dialog');
    await btn('我').click();
    await act('Save to my vocabulary');
    await page.getByText('Saved to Words from Reading.').waitFor();
    await act('Close dialog');
    await act('Listen');
    await btn('Stop').waitFor();
    await btn('Listen').waitFor();
    await btn('给你').click();
    await act('Save to my vocabulary');
    await page.getByText('Saved to Words from Reading.').waitFor();
    await act('Close dialog');
    await act('Sentence actions');
    await act('Bookmark this sentence');
    await page.close();
    page = await ctx.newPage();
    await page.goto(path);
    await btn('给你').waitFor();
    await page.keyboard.press('ArrowLeft');
    await btn('刚到').waitFor();
    for (let i = 0; i < 23; i++) await page.keyboard.press('ArrowRight');
    assert.equal(await btn('Next sentence').isDisabled(), true);
    const all = await records('flashcard_cards'),
      decks = await records('flashcard_decks'),
      personal = decks.find((d) => d.title === 'Words from Reading');
    assert.equal(all.filter((c) => c.front === '当导游').length, 1);
    assert.equal(all.filter((c) => c.front === '朋友').length, 1);
    assert.deepEqual(await records('student_card_state'), before);
    assert.equal((await records('card_reviews')).length, 0);
    await page.goto(base + '#/decks/' + personal.$id + '/review');
    await btn('Start mixed session').waitFor();
    await act('Start mixed session');
    await btn('Reveal answer').waitFor();
    assert.equal((await records('card_reviews')).length, 0);
    offline = false;
    await ctx.setOffline(false);
    for (let i = 0; i < 50 && contexts.size < 4; i++)
      await page.waitForTimeout(1000);
    if (contexts.size !== 4)
      console.log(
        'Save queue',
        (await records('sync_queue')).map((o) => [
          o.entityType,
          o.syncStatus,
          o.error,
        ]),
      );
    assert.equal(contexts.size, 4);
    // A lost acknowledgement must recover while the connection remains up.
    for (let i = 0; i < 30; i++) {
      const rows = (await records('sync_queue')).filter(
        (r) => r.entityType === 'reading_word_context',
      );
      if (retriedContext && rows.every((r) => r.syncStatus === 'synced')) break;
      await page.waitForTimeout(500);
    }
    assert(retriedContext, 'The response-lost write must be retried');
    assert.equal(backendRows.reading_word_contexts.length, 4);
    assert(
      (await records('sync_queue'))
        .filter((r) => r.entityType === 'reading_word_context')
        .every((r) => r.syncStatus === 'synced'),
    );
    assert.equal(
      fixtures.flashcard_cards.filter((c) => c.front === '当导游').length,
      1,
    );
    console.log(
      JSON.stringify({
        sentences: 24,
        offlineReopenMs: reopenMs,
        wordSheetMs,
        offlineMediaAttempts: offlineMedia,
        networkClipRequests: downloads,
        personalWords: all.filter((c) => c.deckId === personal.$id).length,
        distinctSyncedContexts: contexts.size,
        lostAcknowledgementRetried: retriedContext,
        scheduledRatings: 0,
        historyPreserved: true,
      }),
    );
    assert.equal(offlineMedia, 0);
    await extendedChecks({ base, page, records, traffic: () => network });
    assert.equal(translationCalls, 2);
    console.log(
      'Two English paragraph translations prepared, zero additional translation requests on sentence re-reading.',
    );
    if (process.env.LIF_RECORD_READER === '1')
      await (
        await import('./sentence-reader/record.mjs')
      ).walkthrough(ctx, base);
  }
} catch (e) {
  console.error(
    'Reader status:',
    page.isClosed()
      ? 'Closed'
      : (await page.locator('body').innerText()).slice(-1200),
  );
  throw e;
} finally {
  await browser.close();
  if (profile) await rm(profile, { recursive: true, force: true });
}
