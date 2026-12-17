import { db } from '@/db/schema';
import { localVocabulary, normalize, type Match } from './reader-words';
import { parseMedia } from './card-media';
import { fieldValue, type Context } from './vocabulary-private';
import { masteryBucketForState } from './flashcard.service';
import type { StudentCardState } from '@/types';
import { isStory } from './sentence-book';
export const foldSearch = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase().trim();
export const wordOf = (m: Match) =>
  parseMedia(m.card.languageMedia).generated?.answer || m.card.front;
export type Entry = ReturnType<typeof makeEntry>;
export function makeEntry(
  m: Match,
  state: StudentCardState | undefined,
  examples: Context[],
  note: string,
  archived: boolean,
  encounter = '',
) {
  const media = parseMedia(m.card.languageMedia),
    word = media.generated?.answer || m.card.front;
  const mastery =
    state?.status === 'relearning' || state?.status === 'learning'
      ? 'learning'
      : masteryBucketForState(state);
  const recent = examples.reduce(
    (latest, c) => (c.savedAt && c.savedAt > latest ? c.savedAt : latest),
    [encounter, state?.lastReviewAt || ''].sort().pop() || '',
  );
  return {
    ...m,
    word,
    lang: media.language || 'en',
    media,
    mastery,
    state,
    examples,
    note,
    archived,
    recent,
    saved: examples.some(
      (c) => Date.parse(c.savedAt || '') >= Date.now() - 7 * 86400000,
    ),
    difficult: !!state && (state.status === 'relearning' || state.lapses >= 2),
    search: foldSearch(
      [
        word,
        m.pron,
        m.pron.replace(/\s/g, ''),
        m.meaning,
        media.meanings,
        ...examples.map((c) => c.text + ' ' + (c.translation || '')),
      ].join(' '),
    ),
  };
}
export async function library(owner: string) {
  const account = db;
  if (
    !owner ||
    (await account.app_metadata.get('currentUserId'))?.value !== owner
  )
    throw Error('Sign in to open My Vocabulary.');
  const [v, notes, lookups] = await Promise.all([
    localVocabulary(owner),
    account.student_deck_notes.where('userId').equals(owner).toArray(),
    account.app_metadata.where('key').startsWith('word-lookup:').toArray(),
  ]);
  if (account !== db) throw Error('Account changed.');
  const byCard = v.states,
    aids = new Map(notes.map((n) => [n.cardId, n.personalNote])),
    last = new Map(lookups.map((r) => [r.key.slice(12), r.value]));
  const entries = [...v.index.values()].flatMap((ms) =>
    ms.map((m) =>
      makeEntry(
        m,
        byCard.get(m.card.$id),
        v.contexts.get(m.card.$id) || [],
        fieldValue(v.fields, m.card.$id, 'note') ?? aids.get(m.card.$id) ?? '',
        fieldValue(v.fields, m.card.$id, 'archived') === 'yes',
        last.get(m.card.$id),
      ),
    ),
  );
  return { ...v, entries, byId: new Map(entries.map((e) => [e.card.$id, e])) };
}
export const defaultFilters = {
  query: '',
  lang: '',
  deck: '',
  mastery: '',
  source: '',
  only: '',
  order: 'alphabetical',
};
export function filterEntries(entries: Entry[], f: typeof defaultFilters) {
  const q = foldSearch(f.query);
  return entries
    .filter(
      (e) =>
        e.archived === (f.only === 'archived') &&
        (!q || e.search.includes(q)) &&
        (!f.lang || e.lang === f.lang) &&
        (!f.deck || e.card.deckId === f.deck) &&
        (!f.mastery || e.mastery === f.mastery) &&
        (!f.source || e.examples.some((c) => c.book === f.source)) &&
        (f.only === 'notes'
          ? !!e.note
          : f.only === 'recordings'
            ? !!e.media.audio
            : f.only === 'recent'
              ? e.saved
              : f.only === 'difficult'
                ? e.difficult
                : true),
    )
    .sort((a, b) =>
      f.order === 'recent'
        ? b.recent.localeCompare(a.recent)
        : f.order === 'difficulty'
          ? (b.state?.difficulty || 0) - (a.state?.difficulty || 0)
          : f.order === 'readiness'
            ? (a.state?.dueDate || '9999').localeCompare(
                b.state?.dueDate || '9999',
              )
            : a.word.localeCompare(b.word),
    );
}
export function sourcePath(c: Context) {
  if (c.sourceType === 'personal') return '';
  const sentence =
    'sentenceId=' +
    encodeURIComponent(c.sentence) +
    (c.classId ? '&classId=' + encodeURIComponent(c.classId) : '') +
    (/:(supported|highly_supported)$/.test(c.book)
      ? '&edition=' + c.book.split(':').at(-1)
      : '');
  if (c.sourceType === 'episode' && /^assignment:[\w.-]{1,36}$/.test(c.book))
    return '/game/play/' + encodeURIComponent(c.book.slice(11));
  if (c.sourceType === 'episode')
    return ['today-youre-the-teacher', 'a-message-from-tomorrow'].includes(
      c.book,
    )
      ? '/chinese/episodes/' + c.book + '?context=' + encodeURIComponent(c.id)
      : '';
  if (c.sourceTextId)
    return (
      '/texts/' +
      encodeURIComponent(c.sourceTextId) +
      '?view=sentence&' +
      sentence
    );
  if (isStory(c.book)) return '/read/' + c.book + '?' + sentence;
  const textId = c.book.split(':')[0];
  return /^[a-zA-Z0-9._-]{1,36}$/.test(textId)
    ? '/texts/' + encodeURIComponent(textId) + '?view=sentence&' + sentence
    : '';
}
export function reliableMatch(
  list: Match[],
  text: string,
  pron?: string,
  gloss?: string,
  contexts?: Map<string, Context[]>,
) {
  const canon = (s: string) =>
    normalize(s)
      .replace(/^(?:to |a |an )/, '')
      .replace(/[.;。]+$/, '');
  const sound = (s: string) => normalize(s).replace(/[ ’']/g, '');
  const exact = list.filter(
    (m) =>
      m.kind === 'word' &&
      normalize(text) === normalize(wordOf(m)) &&
      (!pron || !m.pron || sound(pron) === sound(m.pron)) &&
      !!gloss &&
      (m.meaning.split(/[;；]/).some((x) => canon(x) === canon(gloss)) ||
        contexts
          ?.get(m.card.$id)
          ?.some(
            (c) =>
              canon(c.gloss) === canon(gloss) &&
              (!pron ||
                !c.pronunciation ||
                sound(pron) === sound(c.pronunciation)),
          )),
  );
  return exact.length === 1 ? exact[0] : undefined;
}
