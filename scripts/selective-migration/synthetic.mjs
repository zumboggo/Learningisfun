import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fsrsSnapshot, hash } from './model.mjs';
export const owner = 's4-fixture',
  deck = 'daily-use-trial',
  time = '2026-12-17T02:00:00.000Z';
export async function fixture() {
  const demos = JSON.parse(
    await readFile(
      new URL('../../src/data/pronunciation-demo.json', import.meta.url),
    ),
  ).zh;
  const words = [],
    records = [];
  for (const [i, c] of demos.slice(0, 16).entries()) {
    const state = ['Review', 'Learning', 'Relearning', 'New'][i % 4];
    const w = {
      id: 'fixture-' + String(i).padStart(2, '0'),
      language: 'zh-CN',
      word: c.word,
      pinyin: c.pinyin,
      meaning: c.meaning,
      authorized: true,
      createdAt: '2025-01-01T00:00:00Z',
      updatedAt: time,
      fsrsState: state,
      ...(state === 'New' ? {} : { fsrsDueAt: time }),
      fsrsIntervalDays: state === 'Review' ? 18 : 0,
      fsrsStability: state === 'New' ? 0 : 12.351,
      fsrsDifficulty: state === 'New' ? 0 : 4.672,
      fsrsLearningSteps: state === 'Learning' ? 1 : 0,
      fsrsRepetitions: state === 'New' ? 0 : 5,
      fsrsLapses: state === 'Relearning' ? 1 : 0,
      ...(state === 'New' ? {} : { lastReviewedAt: '2026-11-29T02:00:00Z' }),
      reviews:
        state === 'New'
          ? []
          : [
              {
                id: 'historic-' + i,
                at: '2026-11-29T02:00:00Z',
                rating: 'good',
              },
            ],
    };
    if (i < 5) {
      const file = await readFile(
        new URL('../../public/' + c.audio_filename, import.meta.url),
      );
      w.recording = 'sample-' + i;
      w.recordingDigest = createHash('sha256').update(file).digest('hex');
      records.push({
        source: w.recording,
        ref: c.audio_filename,
        sha256: w.recordingDigest,
        bytes: file.length,
        authorized: true,
      });
    }
    words.push(w);
  }
  Object.assign(words[0], {
    example: '我发现了一条小路。',
    memoryAid: 'Remember the path.',
    fsrsDueAt: '2026-12-30T10:00:00+08:00',
  });
  words[1].suspended = true;
  words[2].buriedUntil = '2026-12-18T02:00:00Z';
  Object.assign(words[4], {
    word: words[0].word,
    pinyin: words[0].pinyin,
    meaning: 'to find out',
    recording: words[0].recording,
    recordingDigest: words[0].recordingDigest,
  });
  words[8].recording = 'missing';
  words[8].recordingDigest = 'unavailable';
  delete words[12].fsrsLearningSteps;
  Object.assign(words[13], {
    word: '行',
    pinyin: 'xíng',
    meaning: 'to travel',
  });
  words[15].authorized = false;
  const make = (w, id) => ({
    id,
    word: w.word,
    language: w.language,
    pinyin: w.pinyin,
    meaning: w.meaning,
    fsrs: fsrsSnapshot(w),
  });
  const first = make(words[10], 'kept-exact'),
    other = make(words[11], 'kept-history');
  other.fsrs = { ...fsrsSnapshot(words[0]) };
  const edition = {
    id: 'trial-story',
    edition: 'first',
    digest: hash(['synthetic opening']),
    authorized: true,
    lines: [{ id: 'opening-hello', expressions: ['hello', 'today'] }],
  };
  const source = {
    format: 'chunky-selected-v1',
    scheduler: 'ts-fsrs@5.4.0',
    owner: 'synthetic-source',
    words,
    episodes: [
      edition,
      { ...edition, id: 'already-present' },
      { ...edition, id: 'revised', edition: 'v2' },
    ],
  };
  const destination = {
    format: 'lif-selected-v1',
    owner,
    cards: [
      first,
      other,
      {
        id: 'kept-bank',
        word: '行',
        language: 'zh-CN',
        pinyin: 'háng',
        meaning: 'profession',
      },
      make(words[14], 'kept-second'),
    ],
    recordings: records,
    episodes: [
      { ...edition, id: 'already-present' },
      { ...edition, id: 'revised' },
    ],
  };
  return {
    source,
    destination,
    scope: { sourceOwner: source.owner, destinationOwner: owner },
  };
}
export function trialGroups(items) {
  const groups = [
    {
      id: deck,
      rows: [
        [
          'flashcard_decks',
          {
            $id: deck,
            creatorId: owner,
            type: 'personal',
            title: 'Selective migration trial',
            description: 'Isolated rehearsal',
            status: 'published',
            createdAt: time,
            updatedAt: time,
          },
        ],
      ],
    },
  ];
  for (const [index, w] of items.entries()) {
    const state = w.card,
      id = w.id,
      key = owner + '_' + id;
    const rows = [
      [
        'flashcard_cards',
        {
          $id: id,
          deckId: deck,
          front: w.word,
          back: w.meaning,
          frontMarkdown: w.word,
          backMarkdown: w.meaning,
          hint: '',
          tags: [],
          sortOrder: index,
          createdAt: w.createdAt,
          languageMedia: JSON.stringify({
            language: w.language,
            pronunciation: w.pinyin,
            reverse: true,
            audio: w.recording,
            example: w.example,
          }),
        },
      ],
      ...(state
        ? [
            [
              'student_card_state',
              {
                $id: key,
                userId: owner,
                deckId: deck,
                cardId: id,
                status: ['new', 'learning', 'review', 'relearning'][
                  state.state
                ],
                fsrsState: JSON.stringify(state),
                dueDate: state.due,
                intervalDays: state.scheduled_days,
                stability: state.stability,
                difficulty: state.difficulty,
                learningSteps: state.learning_steps,
                repetitions: state.reps,
                lapses: state.lapses,
                lastReviewAt: state.last_review || '',
                reviewCount: state.reps,
              },
            ],
          ]
        : []),
      [
        'student_deck_notes',
        {
          $id: key,
          userId: owner,
          cardId: id,
          personalNote: w.memoryAid,
          personalExample: w.example,
          suspended: w.suspended,
          buriedUntil: w.buriedUntil,
        },
      ],
      [
        'app_metadata',
        {
          key: 'migration-evidence:' + id,
          value: JSON.stringify({ origin: w.origin, history: w.reviews }),
        },
      ],
    ];
    if (w.example)
      rows.push([
        'app_metadata',
        {
          key: 'reading-context:' + id,
          value: JSON.stringify({
            cardId: id,
            book: 'synthetic-trial',
            title: 'My example',
            sentence: id,
            paragraph: id,
            text: w.example,
            word: w.word,
            gloss: w.meaning,
            sourceType: 'personal',
            language: w.language,
            savedAt: time,
          }),
        },
      ]);
    groups.push({ id, rows });
  }
  return groups;
}
