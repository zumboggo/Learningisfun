import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  matches,
  localVocabulary,
  prepareVocabulary,
  saveReadingWord,
  type Match,
} from '@/services/reader-words';
import { recordLookup } from '@/services/reading-familiarity';
import { reliableMatch } from '@/services/my-vocabulary';
import { voice } from '@/services/reader-library';
import { defaultAudio, parseMedia } from '@/services/card-media';
import { playTrack, prepareSound } from '@/services/pronunciation';
import { fingerprint, type Book, type Phrase } from '@/services/sentence-book';
import '../texts/sentence-reader.css';
import { PreparedWordPanel } from './VocabularyEntry';
export type EpisodeSelection = {
  phrase: Phrase;
  text: string;
  translation: string;
  lineId: string;
  audio?: string;
  location?: string;
};
export default function EpisodeWord({
  owner,
  slug,
  title,
  selection: s,
  close,
}: {
  owner: string;
  slug: string;
  title: string;
  selection: EpisodeSelection;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    audio = useRef<AbortController | null>(null);
  const [status, tell] = useState(''),
    [detail, open] = useState(''),
    [busy, wait] = useState(false);
  const vocab = useLiveQuery(() => localVocabulary(owner), [owner]);
  const book: Book = {
    id: slug,
    title,
    language: 'zh-CN',
    translationLanguage: 'en',
    revision: '1',
    chapters: [],
  };
  const list = vocab ? matches(vocab.index, book.language, s.phrase) : [];
  const match = reliableMatch(
    list,
    s.phrase.text,
    s.phrase.pinyin,
    s.phrase.gloss,
    vocab?.contexts,
  );
  useEffect(() => {
    if (match)
      void recordLookup(owner, match.card.$id, slug, s.lineId).catch(() => {});
  }, [owner, match?.card.$id, slug, s.lineId]);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => {
      audio.current?.abort();
      el?.close();
    };
  }, []);
  async function hear() {
    prepareSound();
    audio.current?.abort();
    const token = new AbortController();
    audio.current = token;
    try {
      if (match)
        await playTrack(
          owner,
          match.card,
          parseMedia(match.card.languageMedia),
          'word',
          { ...defaultAudio, deviceFirst: false },
          1,
          token.signal,
        );
      else await voice(owner, book, s.phrase, 1, 1, token.signal);
      tell('');
    } catch (err) {
      if (!token.signal.aborted) tell((err as Error).message);
    }
  }
  async function save(choice?: Match, distinct = false) {
    wait(true);
    try {
      await prepareVocabulary(owner);
      const fresh = await localVocabulary(owner),
        choices = matches(fresh.index, book.language, s.phrase);
      if (!choice && !distinct && choices.length) {
        tell('Choose a meaning for this example.');
        return;
      }
      if(choice && s.location){
        const others=(fresh.contexts.get(choice.card.$id)||[]).filter(c=>c.book===slug&&c.sourceType==='episode');
        for(const c of others){
          if(c.sentence===s.lineId+'-'+fingerprint(s.text)){tell('Already saved from this conversation.');return;}
          const from:string=c.sentence.split('.')[0],to:string=s.location.split('.')[0];if(!c.sentence.includes('.')||from===to)continue;
          const {editionFor,compatibleContext}=await import('@/services/episode-edition');
          const previous:import('@/services/episode-edition').EpisodeEdition|null=await editionFor(slug,from).catch(()=>null),current=await editionFor(slug,to).catch(()=>null);
          if(previous&&current&&compatibleContext(c,previous,current)?.sentence===s.location){tell('Already saved from this conversation.');return;}
        }
      }
      tell(
        await saveReadingWord({
          owner,
          book,
          phrase: s.phrase,
          choice,
          sourceType: 'episode',
          sentence: {
            id: s.location || s.lineId + '-' + fingerprint(s.text),
            paragraph: s.lineId,
            text: s.text,
            translation: s.translation,
            audio: s.audio?.startsWith('data:') ? undefined : s.audio,
            groups: [],
          },
        }),
      );
    } catch (e) {
      tell((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <dialog
      className="sr-sheet"
      ref={dialog}
      aria-label="Episode vocabulary"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <section>
        <header>
          <h2>{s.phrase.text}</h2>
          <button aria-label="Close vocabulary" onClick={close}>
            ×
          </button>
        </header>
        {detail && vocab && list.some((m) => m.card.$id === detail) ? (
          <PreparedWordPanel
            owner={owner}
            match={list.find((m) => m.card.$id === detail)!}
            inventory={vocab}
            revisit={(c) => {
              if (c.sourceType !== 'episode' || c.book !== slug || s.location) return false;
              close();
              return true;
            }}
            onClose={() => open('')}
          />
        ) : (
          <>
            <p>{s.phrase.pinyin}</p>
            <p>{s.phrase.gloss}</p>
            <button onClick={() => void hear()}>Hear phrase</button>
            <blockquote>{s.text}</blockquote>
            {list.map((m) => (
              <div key={m.card.$id}>
                <button disabled={busy} onClick={() => void save(m)}>
                  {'Link to ' + m.meaning + ' · ' + m.deck}
                </button>{' '}
                <button
                  onClick={() => {
                    audio.current?.abort();
                    open(m.card.$id);
                  }}
                >
                  Open word entry
                </button>
              </div>
            ))}
            <button
              disabled={busy}
              onClick={() => void save(undefined, list.length > 0)}
            >
              {list.length
                ? 'Save as a distinct sense'
                : 'Save to my vocabulary'}
            </button>
          </>
        )}
        <output role="status">{status}</output>
      </section>
    </dialog>
  );
}
