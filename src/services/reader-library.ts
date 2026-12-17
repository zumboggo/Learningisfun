import revisions from '@/data/sentence-revisions.json';
import { db } from '@/db/schema';
import { isStory, validateBook, type Book, type Phrase } from './sentence-book';
import { defaultAudio, type LanguageMedia } from './card-media';
import {
  downloadPack,
  inspectPack,
  removePack,
  type Clip,
} from './pronunciation-pack';
import { playTrack } from './pronunciation';
import { prepareStudyScreens } from './offline-study-screens';
import type { FlashcardCard } from '@/types';
const packageKey = (id: string) => 'reader-package:v1:' + id;
export async function storedBook(id:string) {
  if(!isStory(id))return null;
  const row=await db.app_metadata.get(packageKey(id));
  if(!row)return null;
  const book=validateBook(JSON.parse(row.value));
  return book.id===id?book:null;
}
export async function openStory(id: string): Promise<Book> {
  if (!isStory(id)) throw Error('Unknown reading.');
  const account = db,
    cached = await account.app_metadata.get(packageKey(id));
  const saved = cached ? validateBook(JSON.parse(cached.value)) : null;
  if (
    saved &&
    (!navigator.onLine ||
      saved.revision === (revisions as Record<string, string>)[id])
  )
    return saved;
  const res = await fetch(
    import.meta.env.BASE_URL +
      'reader/' +
      id +
      '.json?v=' +
      (revisions as Record<string, string>)[id],
    { cache: 'no-cache' },
  ).catch(() => null);
  if (!res?.ok) {
    if (saved) return saved;
    throw Error('Open this story while connected to prepare it.');
  }
  const book = validateBook(await res.json());
  if (book.id !== id) throw Error('Unexpected book.');
  await account.app_metadata.put({
    key: packageKey(id),
    value: JSON.stringify(book),
  });
  return book;
}
export function speechCard(
  book: Book,
  text: string,
  audio?: string,
): FlashcardCard {
  return {
    $id: 'reader-sound',
    deckId: 'reader-' + book.id,
    front: text,
    back: '',
    frontMarkdown: text,
    backMarkdown: '',
    hint: '',
    tags: [],
    sortOrder: 0,
    createdAt: '',
    languageMedia: JSON.stringify({ language: book.language, audio }),
  };
}
export function voice(
  owner: string,
  book: Book,
  phrase: Pick<Phrase, 'text' | 'audio'>,
  speed: number,
  reps: number,
  signal: AbortSignal,
) {
  const card = speechCard(book, phrase.text, phrase.audio);
  return playTrack(
    owner,
    card,
    JSON.parse(card.languageMedia!) as LanguageMedia,
    'word',
    { ...defaultAudio, deviceFirst: false, speed },
    reps,
    signal,
  );
}
export function bookAudio(book: Book): Clip[] {
  const seen = new Map<string, Clip>();
  for (const c of book.chapters)
    for (const s of c.sentences)
      for (const g of [s, ...s.groups]) {
        if (g.audio && !seen.has(g.audio))
          seen.set(g.audio, {
            ref: g.audio,
            card: { $id: 'reader-sound', deckId: 'reader-' + book.id },
          });
      }
  return [...seen.values()];
}
export const readiness = (owner: string, book: Book) =>
  inspectPack(owner, bookAudio(book));
export async function prepareBook(
  owner: string,
  book: Book,
  audio: boolean,
  signal: AbortSignal,
  update: (done: number, failed: number) => void,
  chapterId?: string,
) {
  await prepareStudyScreens(false, signal, 'reader');
  if (isStory(book.id))
    await db.app_metadata.put({
      key: packageKey(book.id),
      value: JSON.stringify(book),
    });
  if (audio) {
    const result = await downloadPack(
      owner,
      bookAudio(
        chapterId
          ? {
              ...book,
              chapters: book.chapters.filter((c) => c.id === chapterId),
            }
          : book,
      ),
      signal,
      update,
    );
    signal.throwIfAborted();
    if (result.failed)
      throw Error('Some recordings are missing. Retry the download.');
  }
}
export async function removeBook(owner: string, book: Book) {
  await removePack(owner, 'reader-' + book.id);
  await db.app_metadata.delete(packageKey(book.id));
}
