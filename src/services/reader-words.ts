import { db } from '@/db/schema';
import type { FlashcardCard, FlashcardDeck, DeckAssignment } from '@/types';
import { parseMedia } from './card-media';
import { addToQueue } from './sync.service';
import { ensureDeckCards } from './flashcard-cache';
import { executeLearningContent } from './learning-content.service';
import type { Book, Phrase, Sentence } from './sentence-book';

export const normalize = (s: string) =>
  s.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
const pronunciation = (s: string) => normalize(s).replace(/[\s'’·]/g, '');
const key = (lang: string, word: string) =>
  lang.toLowerCase().split('-')[0] + '|' + normalize(word);
async function identity(prefix: string, parts: string[]) {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(parts)),
  );
  return (
    prefix +
    Array.from(new Uint8Array(bytes).slice(0, 15), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('')
  );
}
export type Match = {
  card: FlashcardCard;
  deck: string;
  pron: string;
  meaning: string;
  kind: 'word' | 'image' | 'cloze';
};
export function vocabularyIndex(
  cards: FlashcardCard[],
  decks: FlashcardDeck[],
) {
  const titles = new Map(decks.map((d) => [d.$id, d.title])),
    index = new Map<string, Match[]>();
  for (const card of cards) {
    const d = titles.get(card.deckId),
      m = parseMedia(card.languageMedia),
      language =
        m.language || (/^[a-z][a-z ’'-]{0,68}$/i.test(card.front) ? 'en' : '');
    if (!d || !language) continue;
    const id = key(language, m.generated?.answer || card.front),
      bucket = index.get(id) || [];
    bucket.push({
      card,
      deck: d,
      pron: m.pronunciation || '',
      meaning: m.generated?.meaning || card.back,
      kind: m.generated?.kind || 'word',
    });
    index.set(id, bucket);
  }
  return index;
}
export function matches(
  index: ReturnType<typeof vocabularyIndex>,
  lang: string,
  phrase: Phrase,
) {
  return index.get(key(lang, phrase.text)) || [];
}
const preparation = new Map<string, Promise<void>>();
export async function prepareVocabulary(owner: string, classId?: string) {
  if (!owner) throw Error('Sign in to save personal vocabulary.');
  const account = db,
    stamp = 'reader-lexicon:' + owner + ':' + (classId || '*');
  const ready = await account.app_metadata.get(stamp);
  if (
    ready &&
    (!navigator.onLine || Date.now() - Number(ready.value) < 86400000)
  )
    return;
  if (!navigator.onLine)
    throw Error(
      'Connect once to prepare vocabulary matching before saving on this device.',
    );
  const running = preparation.get(stamp);
  if (running) return running;
  const job = (async () => {
    const member = await account.class_members
        .where('userId')
        .equals(owner)
        .toArray(),
      owned = await account.classes.where('teacherId').equals(owner).toArray();
    const ids = classId
      ? [classId]
      : [
          ...new Set([
            ...member.map((x) => x.classId),
            ...owned.map((x) => x.$id),
          ]),
        ];
    const catalog = await executeLearningContent<{
      decks: FlashcardDeck[];
      assignments: DeckAssignment[];
    }>({ action: 'readFlashcardCatalog', classIds: ids });
    const assigned = new Set(catalog.assignments.map((x) => x.deckId));
    const decks = catalog.decks.filter(
      (d) =>
        d.status !== 'archived' &&
        (assigned.has(d.$id) ||
          (d.type === 'personal' && d.creatorId === owner)),
    );
    if (account !== db) throw Error('Account changed.');
    const pending = new Set(
      (await account.sync_queue.where('entityType').equals('deck').toArray())
        .filter((op) => op.syncStatus !== 'synced')
        .map((op) => op.entityId),
    );
    await account.flashcard_decks.bulkPut(
      decks.filter((d) => !pending.has(d.$id)),
    );
    await account.deck_assignments.bulkPut(catalog.assignments);
    let cursor = 0;
    async function worker() {
      while (cursor < decks.length) {
        if (account !== db) throw Error('Account changed.');
        await ensureDeckCards(owner, decks[cursor++].$id);
      }
    }
    await Promise.all([worker(), worker()]);
    const result = await executeLearningContent<{
      rows: { key: string; value: string }[];
    }>({ action: 'readingWordContexts' });
    if (account !== db) throw Error('Account changed.');
    await account.app_metadata.bulkPut(
      result.rows.map((r) => ({
        key: 'reading-context:' + r.key,
        value: r.value,
      })),
    );
    await account.app_metadata.put({ key: stamp, value: String(Date.now()) });
  })().finally(() => preparation.delete(stamp));
  preparation.set(stamp, job);
  return job;
}
export async function localVocabulary(owner: string) {
  const account = db,
    members = await account.class_members
      .where('userId')
      .equals(owner)
      .toArray(),
    owned = await account.classes
      .where('teacherId')
      .equals(owner)
      .primaryKeys();
  const active = new Set([...members.map((m) => m.classId), ...owned]);
  const allowed = new Set(
    (await account.deck_assignments.toArray())
      .filter((a) => active.has(a.classId))
      .map((a) => a.deckId),
  );
  const contexts = new Map<
    string,
    { book: string; title: string; sentence: string; text: string }[]
  >();
  for (const row of await account.app_metadata
    .where('key')
    .startsWith('reading-context:')
    .toArray()) {
    try {
      const c = JSON.parse(row.value);
      if (typeof c.cardId === 'string') {
        const examples = contexts.get(c.cardId) || [];
        examples.push(c);
        contexts.set(c.cardId, examples);
      }
    } catch {
      /* Older incomplete imports can be skipped. */
    }
  }
  const decks = (await account.flashcard_decks.toArray()).filter(
    (d) =>
      d.status !== 'archived' && (allowed.has(d.$id) || d.creatorId === owner),
  );
  return {
    contexts,
    index: vocabularyIndex(
      await account.flashcard_cards
        .where('deckId')
        .anyOf(decks.map((d) => d.$id))
        .toArray(),
      decks,
    ),
    destinations: decks.filter(
      (d) => d.type === 'personal' && d.creatorId === owner,
    ),
  };
}
export async function saveReadingWord({
  owner,
  book,
  sentence,
  phrase,
  choice,
  destination,
}: {
  owner: string;
  book: Book;
  sentence: Sentence;
  phrase: Phrase;
  choice?: Match;
  destination?: string;
}) {
  if (!owner || !phrase.gloss)
    throw Error('Choose a word with a meaning first.');
  const meaning = phrase.gloss;
  const account = db,
    defaultDeck = await identity('rd_', [owner]),
    deckId = choice?.card.deckId || destination || defaultDeck;
  const cardId =
    choice?.card.$id ||
    (await identity('rw_', [
      owner,
      key(book.language, phrase.text),
      pronunciation(phrase.pinyin || ''),
      normalize(phrase.sense || phrase.gloss),
    ]));
  const contextId = await identity('rc_', [
    owner,
    cardId,
    book.id,
    sentence.id,
  ]);
  const source = {
    cardId,
    book: book.id,
    title: book.title,
    sentence: sentence.id,
    paragraph: sentence.paragraph,
    text: sentence.text,
    translation: sentence.translation || '',
    word: phrase.text,
    gloss: phrase.gloss,
    pronunciation: phrase.pinyin || '',
  };
  if (account !== db) throw Error('Account changed.');
  return account.transaction(
    'rw',
    [
      account.flashcard_decks,
      account.flashcard_cards,
      account.sync_queue,
      account.app_metadata,
    ],
    async () => {
      if ((await account.app_metadata.get('currentUserId'))?.value !== owner)
        throw Error('Sign in again to save.');
      if (await account.app_metadata.get('reading-context:' + contextId))
        return 'Already saved from this sentence.';
      let card = await account.flashcard_cards.get(cardId);
      if (!card && choice)
        throw Error('Reopen the word to refresh its vocabulary match.');
      if (!card) {
        const now = new Date().toISOString();
        let deck = await account.flashcard_decks.get(deckId);
        if (!deck && deckId === defaultDeck) {
          deck = {
            $id: deckId,
            creatorId: owner,
            type: 'personal',
            title: 'Words from Reading',
            description: 'Words deliberately saved while reading.',
            status: 'published',
            createdAt: now,
            updatedAt: now,
          };
          await account.flashcard_decks.add(deck);
          await addToQueue(owner, 'deck', deckId, 'create', deck);
        }
        if (!deck || deck.creatorId !== owner || deck.type !== 'personal')
          throw Error('Choose your own vocabulary deck.');
        const media = {
          language: book.language,
          translationLanguage: book.translationLanguage,
          pronunciation: phrase.pinyin,
          example: sentence.text,
          exampleTranslation: sentence.translation,
          audio: phrase.audio,
          exampleAudio: sentence.audio,
          source: book.title + ' · ' + sentence.id,
          reverse: true,
        };
        card = {
          $id: cardId,
          deckId,
          front: phrase.text,
          back: meaning,
          frontMarkdown: phrase.text,
          backMarkdown: meaning,
          hint: '',
          tags: ['reading'],
          sortOrder: await account.flashcard_cards
            .where('deckId')
            .equals(deckId)
            .count(),
          createdAt: now,
          languageMedia: JSON.stringify(media),
        };
        await account.flashcard_cards.add(card);
        await addToQueue(owner, 'card', cardId, 'create', card);
      }
      const payload = {
        cardId,
        deckId: card.deckId,
        key: contextId,
        value: JSON.stringify(source),
      };
      await account.app_metadata.put({
        key: 'reading-context:' + contextId,
        value: payload.value,
      });
      await addToQueue(
        owner,
        'reading_word_context',
        contextId,
        'create',
        payload,
      );
      return choice
        ? 'Reading example linked to ' + choice.deck + '.'
        : 'Saved to ' +
            (await account.flashcard_decks.get(card.deckId))?.title +
            '.';
    },
  );
}
