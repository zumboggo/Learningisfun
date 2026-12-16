import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { projectSource, type Source } from '@/services/generated-sources';
import { parseMedia, type AudioSettings } from '@/services/card-media';
import { db } from '@/db/schema';
import { ensureDeckCards } from '@/services/flashcard-cache';
import { recommended } from '@/services/study-preferences';
import { atlasOverview } from '@/services/pronunciation-pack';
import { SourceFigure, useStudyImage } from '@/components/flashcards/SourceFigure';
import { ReviewFace, type FaceActions } from '@/components/flashcards/ReviewFace';
import { OfflinePack } from '@/components/flashcards/AudioPreferences';
import { playTrack, prepareSound } from '@/services/pronunciation';
import type { FlashcardCard } from '@/types';
import '@/components/flashcards/sources.css';
type Sheet = { id: string; title: string; cards: FlashcardCard[] };
const titles: Record<string, string> = {
  chengdu: '认识成都 · Discover Chengdu',
  china: '认识中国 · Discover China',
  context: '语境中的中文 · Chinese in Context',
};
async function builtIn(slug: string) {
  const url = import.meta.env.BASE_URL + 'atlas/v1/' + slug + '.json';
  const cache = await window.caches?.open('lif-public-atlas-v1');
  let res: Response | undefined;
  try {
    res = await fetch(url);
    if (!res.ok) throw Error();
    await cache?.put(url, res.clone());
  } catch {
    res = await cache?.match(url);
    if (!res) throw Error('Open this collection once while connected.');
  }
  const pack = (await res.json()) as { sources: Source[] };
  return Promise.all(
    pack.sources.map(async (s, i) => ({
      id: s.id,
      title: s.kind === 'cloze' ? 'Sentence ' + (i + 1) : s.title,
      cards: await projectSource('sample-atlas-' + slug, s, ''),
    })),
  );
}
export default function AtlasPreviewPage() {
  const { slug = '', deckId = '' } = useParams(),
    { user } = useAuth();
  const owner = deckId ? user?.$id || '' : 'public-atlas',
    deck = deckId || 'sample-atlas-' + slug;
  const [sheets, setSheets] = useState<Sheet[]>([]),
    [error, fail] = useState(''),
    [name, setName] = useState(''),
    [si, sheet] = useState(0),
    [ti, target] = useState(0),
    [back, reveal] = useState(false),
    [pack, showPack] = useState(false),
    [overview, setOverview] = useState(false);
  const overviewImage = atlasOverview(deck);
  const [mode, setMode] = useState<
    AudioSettings['visualMode'] | 'explore' | 'english' | 'capital' | 'listen'
  >('one');
  const actions = useRef<FaceActions | null>(null);
  useEffect(() => {
    let live = true;
    sheet(0);
    target(0);
    reveal(false);
    setOverview(false);
    showPack(false);
    setSheets([]);
    fail('');
    async function load() {
      if (deckId) {
        if (!owner) return;
        await ensureDeckCards(owner, deckId);
        const rows = await db.flashcard_cards.where('deckId').equals(deckId).sortBy('sortOrder'),
          groups = new Map<string, Sheet>();
        for (const c of rows) {
          const m = parseMedia(c.languageMedia);
          if (!m.generated) continue;
          const id = m.generated.sourceId,
            item = groups.get(id) || {
              id,
              title: 'Source ' + (groups.size + 1),
              cards: [],
            };
          item.cards.push(c);
          groups.set(id, item);
        }
        const d = await db.flashcard_decks.get(deckId);
        if (live) {
          setName(d?.title || 'Explore');
          setSheets([...groups.values()]);
          if (!groups.size) fail('This deck has no generated prompts.');
        }
      } else {
        if (!Object.prototype.hasOwnProperty.call(titles, slug))
          throw Error('Unknown atlas collection.');
        const result = await builtIn(slug);
        if (live) {
          setSheets(result);
          setName(titles[slug]);
        }
      }
    }
    void load().catch((e) => {
      if (live) fail(e.message);
    });
    return () => {
      live = false;
    };
  }, [deckId, slug, owner]);
  const current = sheets[si],
    card = current?.cards[ti],
    media = useMemo(() => parseMedia(card?.languageMedia), [card]);
  const all = useMemo(() => sheets.flatMap((s) => s.cards), [sheets]);
  const audio = useMemo(
    () => ({
      ...recommended.audio,
      visualMode:
        mode === 'listen'
          ? ('locate' as const)
          : mode === 'english' || mode === 'explore' || mode === 'capital'
            ? ('one' as const)
            : mode,
      mode:
        mode === 'listen'
          ? ('audio' as const)
          : mode === 'english'
            ? ('reverse' as const)
            : ('standard' as const),
      deviceFirst: false,
    }),
    [mode],
  );
  function next(step: number) {
    const n = all.indexOf(card) + step,
      c = all[(n + all.length) % all.length],
      i = sheets.findIndex((s) => s.cards.includes(c));
    sheet(i);
    target(sheets[i].cards.indexOf(c));
    reveal(false);
  }
  if (!card)
    return (
      <main className="source-desk">
        <p role="status">{error || 'Opening learning collection…'}</p>
        <Link to="/decks">Knowledge</Link>
      </main>
    );
  return (
    <main className="source-desk atlas-preview">
      <nav>
        <Link to={deckId ? '/decks/' + deck + '/review' : '/'}>← {deckId ? 'Review' : 'Home'}</Link>
      </nav>
      <h1>{name}</h1>
      <p className="atlas-caption">
        {deckId ? 'Free exploration' : 'Practice preview'} · {all.length} prompts · No review credit
      </p>
      {overviewImage && (
        <div className="source-tools">
          <button aria-expanded={overview} onClick={() => setOverview(!overview)}>
            地图总览 · Atlas overview
          </button>
        </div>
      )}
      {overview && overviewImage && media.generated ? (
        <>
          <SourceFigure
            key={overviewImage}
            owner={owner}
            card={card}
            image={overviewImage}
            g={{ ...media.generated, masks: [], aspect: 1920 / 1370 }}
            revealed
            mode="explore"
          />
          <div className="source-tools">
            <label>
              地名索引 · Place index
              <select
                aria-label="Place index"
                value=""
                onChange={(event) => {
                  const [i, j] = event.currentTarget.value.split('/').map(Number);
                  sheet(i);
                  target(j);
                  reveal(false);
                  setMode('explore');
                  setOverview(false);
                }}
              >
                <option value="" disabled>
                  选择地点 · Choose a place
                </option>
                {sheets.map((s, i) => (
                  <optgroup key={s.id} label={s.title}>
                    {s.cards.map((c, j) => {
                      const entry = parseMedia(c.languageMedia).generated;
                      return (
                        <option key={c.$id} value={i + '/' + j}>
                          {entry?.answer} · {entry?.meaning}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              </select>
            </label>
            <SaveOverview owner={owner} card={card} image={overviewImage} />
          </div>
        </>
      ) : (
        <>
          <div className="source-tools">
            <label>
              Study sheet
              <select
                aria-label="Study sheet"
                value={si}
                onChange={(e) => {
                  sheet(+e.target.value);
                  target(0);
                  reveal(false);
                }}
              >
                {sheets.map((s, i) => (
                  <option key={s.id} value={i}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            {media.generated?.kind === 'image' && (
              <label>
                Practice mode
                <select
                  aria-label="Practice mode"
                  value={mode}
                  onChange={(e) => {
                    setMode(e.target.value as typeof mode);
                    reveal(false);
                  }}
                >
                  <option value="one">Hide one</option>
                  <option value="all">Hide all</option>
                  <option value="locate">Locate it</option>
                  <option value="listen">Hear and locate</option>
                  <option value="english">English to Chinese</option>
                  {(slug === 'china' || deckId === 'atlas45-china') && (
                    <option value="capital">Capital or centre</option>
                  )}
                  <option value="explore">Explore</option>
                </select>
              </label>
            )}
          </div>
          {mode === 'explore' && media.generated?.kind === 'image' && (
            <SourceFigure
              owner={owner}
              card={card}
              image={media.image!}
              g={media.generated}
              revealed
              mode="explore"
              onExplore={(id) => {
                const i = current.cards.findIndex(
                  (c) => parseMedia(c.languageMedia).generated?.targetId === id,
                );
                if (i >= 0) target(i);
              }}
            />
          )}
          <section className="pref-preview atlas-card" data-theme="book">
            {mode === 'explore' && media.generated?.kind === 'image' ? (
              <div className="atlas-caption">
                <h2>
                  {media.generated.answer} <small>{media.pronunciation}</small>
                </h2>
                <p>
                  {media.generated.meaning} · {media.generated.detail}
                </p>
                <p>{media.generated.capital}</p>
                <p>{media.example}</p>
                <p>{media.exampleTranslation}</p>
                <ExploreAudio key={card.$id} owner={owner} card={card} />
              </div>
            ) : (
              <ReviewFace
                key={card.$id + mode}
                owner={owner}
                seed="atlas"
                capitalCue={mode === 'capital'}
                card={card}
                title={current.title}
                position={ti + 1 + ' / ' + current.cards.length}
                mastery=""
                prefs={recommended}
                actions={actions}
                audio={audio}
                revealed={back}
                onReveal={() => reveal(true)}
                onRate={() => {}}
                browse
                onBrowse={() => next(1)}
                leaving={null}
                disabled={false}
                paused={false}
                focus={false}
                arrival={0}
              />
            )}
          </section>
          <div className="source-tools">
            {deckId && (
              <Link
                className="desk-link"
                to={'/decks/' + deckId + '/review?source=' + encodeURIComponent(current.id)}
              >
                Study this sheet
              </Link>
            )}
            <button onClick={() => next(-1)}>Previous</button>
            <button onClick={() => next(1)}>Next</button>
          </div>
        </>
      )}
      <div className="source-tools">
        <button onClick={() => showPack(!pack)}>Offline media</button>
        {!deckId && (
          <a
            download
            className="desk-link"
            href={import.meta.env.BASE_URL + 'atlas/v1/' + slug + '.json'}
          >
            Download source JSON
          </a>
        )}
      </div>
      {pack && <OfflinePack owner={owner} deck={deck} cards={all} />}
      {media.source && <footer>{media.source}</footer>}
    </main>
  );
}
function SaveOverview({
  owner,
  card,
  image,
}: {
  owner: string;
  card: FlashcardCard;
  image: string;
}) {
  const url = useStudyImage(owner, card, image);
  if (!url || url === 'error') return null;
  return (
    <a className="desk-link" download={image.split('/').pop()} href={url}>
      下载总览图 · Save overview
    </a>
  );
}
function ExploreAudio({ owner, card }: { owner: string; card: FlashcardCard }) {
  const abort = useRef<AbortController | null>(null),
    [message, setMessage] = useState('');
  useEffect(() => () => abort.current?.abort(), []);
  async function play(kind: 'word' | 'example') {
    abort.current?.abort();
    const run = new AbortController();
    abort.current = run;
    try {
      prepareSound();
      await playTrack(
        owner,
        card,
        parseMedia(card.languageMedia),
        kind,
        recommended.audio,
        1,
        run.signal,
      );
    } catch {
      if (!run.signal.aborted) setMessage('Pronunciation unavailable');
    }
  }
  return (
    <div className="source-tools">
      <button onClick={() => void play('word')}>Hear place name</button>
      <button onClick={() => void play('example')}>Hear example</button>
      <output>{message}</output>
    </div>
  );
}
