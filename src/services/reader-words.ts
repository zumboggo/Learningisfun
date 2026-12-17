import { db } from '@/db/schema';
import type { FlashcardCard, FlashcardDeck, DeckAssignment } from '@/types';
import {
  collectContexts,
  pullPrivateVocabulary,
  identity,
} from './vocabulary-private';
import { permitted } from './pronunciation-pack';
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
export async function prepareVocabulary(
  owner: string,
  classId?: string,
  refreshPrivate = false,
) {
  if (!owner) throw Error('Sign in to save personal vocabulary.');
  const account = db,
    stamp = 'reader-lexicon:' + owner + ':' + (classId || '*');
  const ready = await account.app_metadata.get(stamp);
  if (
    ready &&
    (!navigator.onLine || Date.now() - Number(ready.value) < 86400000)
  ) {
    if (refreshPrivate && navigator.onLine) await pullPrivateVocabulary(owner);
    return;
  }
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
    await account.app_metadata.bulkPut(
      ids.map((id) => ({
        key: 'vocabulary-class:' + id,
        value: JSON.stringify(
          catalog.assignments
            .filter((a) => a.classId === id)
            .map((a) => a.deckId),
        ),
      })),
    );
    let cursor = 0;
    async function worker() {
      while (cursor < decks.length) {
        if (account !== db) throw Error('Account changed.');
        await ensureDeckCards(owner, decks[cursor++].$id);
      }
    }
    await Promise.all([worker(), worker()]);
    await pullPrivateVocabulary(owner);
    if (account !== db) throw Error('Account changed.');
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
  const active = new Set([
    ...members
      .filter((m) => !m.expiresAt || Date.parse(m.expiresAt) > Date.now())
      .map((m) => m.classId),
    ...owned,
  ]);
  const snapshots = new Map(
    (
      await account.app_metadata
        .where('key')
        .startsWith('vocabulary-class:')
        .toArray()
    ).map((r) => [
      r.key.slice('vocabulary-class:'.length),
      new Set<string>(JSON.parse(r.value)),
    ]),
  );
  const allowed = new Set(
    (await account.deck_assignments.toArray())
      .filter(
        (a) =>
          active.has(a.classId) &&
          (snapshots.get(a.classId)?.has(a.deckId) ?? true),
      )
      .map((a) => a.deckId),
  );
  const { contexts, fields } = await collectContexts(account);
  const decks = (await account.flashcard_decks.toArray()).filter(
    (d) =>
      d.status !== 'archived' && (allowed.has(d.$id) || d.creatorId === owner),
  );
  return {
    contexts,
    fields,
    states: new Map(
      (
        await account.student_card_state.where('userId').equals(owner).toArray()
      ).map((s) => [s.cardId, s]),
    ),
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
  sourceType = 'reading',
  sourceTextId,
  classId,
}: {
  owner: string;
  book: Book;
  sentence: Sentence;
  phrase: Phrase;
  choice?: Match;
  destination?: string;
  sourceType?: 'reading' | 'episode' | 'personal';
  sourceTextId?: string;
  classId?: string;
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
  const offset = sentence.text.indexOf(phrase.text);
  const start = Math.min(
    Math.max(0, offset - 500),
    Math.max(0, sentence.text.length - 1500),
  );
  const source = {
    cardId,
    book: book.id,
    title: book.title,
    sentence: sentence.id,
    paragraph: sentence.paragraph,
    text: sentence.text.slice(start, start + 1500),
    sourceType,
    sourceTextId,
    classId,
    language: book.language,
    audio: permitted(sentence.audio) ? sentence.audio : undefined,
    savedAt: new Date().toISOString(),
    translation: (sentence.translation || '').slice(0, 1500),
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
      // Only corrected sources can have an identity based on another card.
      const corrections = await account.app_metadata
        .where('key')
        .startsWith('vocabulary-field:rc_')
        .filter(
          (r) =>
            r.key.endsWith(':sense') &&
            JSON.parse(r.value).choices[0]?.value === cardId,
        )
        .primaryKeys();
      if (corrections.length) {
        const sources = await account.app_metadata.bulkGet(
          corrections.map((k) => 'reading-context:' + k.split(':')[1]),
        );
        if (
          sources.some((row) => {
            if (!row) return false;
            const c = JSON.parse(row.value);
            return c.book === book.id && c.sentence === sentence.id;
          })
        )
          return 'Already saved from this sentence.';
      }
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
          example: source.text,
          exampleTranslation: source.translation,
          audio: permitted(phrase.audio) ? phrase.audio : undefined,
          exampleAudio: source.audio,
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
