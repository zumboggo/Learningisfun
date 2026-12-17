import { useEffect, useMemo, useState, lazy, Suspense } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '@/contexts/AuthContext';
import StoryPlayer, {
  type StoryProgress,
} from '@/components/animated/StoryPlayer';
import {
  EpisodeRevisit,
  type SavedLine,
} from '@/components/animated/EpisodeRevisit';
import EpisodeDownload from '@/components/animated/EpisodeDownload';
import {
  forExperience,
  type Experience,
  type Assistance,
  type IndependentControls,
} from '@/components/animated/independent-controls';
import { hasChineseWorkspace } from '@/services/personal-workspace';
import {
  findEpisode,
  personalEpisodes,
  type PersonalEpisode,
} from '@/services/episode-catalog';
import {
  assertRoute,
  checkEditions,
  currentRoute,
  routeHistory,
  editionFor,
  profileKey,
  readLocal,
  startReplay,
  type EpisodeEdition,
  type Route,
} from '@/services/episode-edition';
import {
  openEdition,
  episodeAudio,
  artwork,
} from '@/services/episode-download';
import { readerKeys } from '@/services/reader-preferences';
import {
  assistance,
  wordEvidence,
  previewVocabulary,
} from '@/services/reading-familiarity';
import { localVocabulary } from '@/services/reader-words';
import { useStudyPreferences } from '@/services/study-preferences';
import {
  replayStory,
  advanceStory,
} from '../../functions/learning-content/src/story-engine.js';
import type { EpisodeSelection } from '@/components/vocabulary/EpisodeWord';
import type { Sentence } from '@/services/sentence-book';
const EpisodeWord = lazy(() => import('@/components/vocabulary/EpisodeWord'));
import './independent-episodes.css';
type Loaded = Awaited<ReturnType<typeof openEdition>> & {
  edition: EpisodeEdition;
  initial?: StoryProgress;
  position?: number;
  poster?: string;
  video?: string;
};
export default function IndependentEpisodePage() {
  const { user } = useAuth(),
    { slug = '' } = useParams(),
    [query] = useSearchParams(),
    episode = findEpisode(slug);
  if (!user || !episode) return <p>Episode unavailable.</p>;
  return (
    <Episode
      key={user.$id + slug + query.toString()}
      owner={user.$id}
      item={episode}
      query={query}
    />
  );
}
export function FlashcardConversation({
  slug,
  id,
  close,
}: {
  slug: string;
  id: string;
  close: () => void;
}) {
  const { user, isTeacher, workshopMode } = useAuth(),
    item = findEpisode(slug);
  if (
    !user ||
    !hasChineseWorkspace(user) ||
    !isTeacher ||
    workshopMode ||
    !item
  )
    return <p>Conversation unavailable.</p>;
  return (
    <Episode
      owner={user.$id}
      item={item}
      query={new URLSearchParams({ context: id })}
      close={close}
    />
  );
}
function Episode({
  owner,
  item,
  query,
  close,
}: {
  owner: string;
  item: PersonalEpisode;
  query: URLSearchParams;
  close?: () => void;
}) {
  const slug = item.slug,
    key = profileKey(owner, slug),
    [data, load] = useState<Loaded>(),
    [error, fail] = useState(''),
    [run, restart] = useState(0),
    [started, begin] = useState(!query.has('prepare'));
  const [latest, setLatest] = useState(() =>
      readLocal(key + ':latest', item.edition),
    ),
    [editionStatus, editionMessage] = useState('');
  const ctx = query.get('context'),
    lineId = query.get('line'),
    listen = query.has('listen'),
    revisiting = !!(ctx || lineId || listen);
  const [previewWord, inspect] = useState<EpisodeSelection | null>(null);
  const [lines, saveLines] = useState(() =>
    readLocal<SavedLine[]>(key + ':lines', []),
  );
  const [prefs, change] = useState(() =>
    readLocal('independent-viewing:' + owner, {
      mode: 'Enjoy the Story' as Experience,
      assistance: 'adaptive' as Assistance,
      encounters: forExperience('Enjoy the Story'),
      automatic: true,
    }),
  );
  const inventory = useLiveQuery(() => localVocabulary(owner), [owner]),
    study = useStudyPreferences(owner),
    keys = useMemo(() => readerKeys(owner, study.keys), [owner, study.keys]);
  const context =
    ctx && inventory
      ? [...inventory.contexts.values()]
          .flat()
          .find((c) => c.id === ctx && c.book === slug)
      : undefined;
  const sourceEdition = context?.sentence.includes('.')
    ? context.sentence.split('.')[0]
    : lineId
      ? lines.find((l) => l.line === lineId)?.edition
      : listen
        ? query.get('listen') === 'saved'
          ? lines.at(-1)?.edition
          : routeHistory(owner, slug)
              .filter((r) => r.complete)
              .at(-1)?.edition
        : undefined;
  useEffect(() => {
    let live = true;
    const token = new AbortController(),
      urls: string[] = [];
    if (ctx && !inventory) return;
    async function open() {
      const route = currentRoute(owner, slug),
        e = await editionFor(
          slug,
          (revisiting ? sourceEdition : route?.edition) ||
            (revisiting ? item.edition : latest),
        ),
        opened = await openEdition(owner, e, token.signal);
      let initial: StoryProgress | undefined, position: number | undefined;
      if (!revisiting) {
        const legacy =
          e.edition === 'first' && !readLocal(key + ':fresh', false)
            ? readLocal<StoryProgress | null>(
                'mandarin-demo:v1:' + owner + ':' + slug,
                null,
              )
            : null;
        const r =
          route ||
          (legacy
            ? {
                edition: e.edition,
                digest: e.sha256,
                progress: legacy,
                complete: false,
                updated: 0,
              }
            : undefined);
        if (r) {
          assertRoute(e, r, opened.story);
          initial = r.progress;
          position = Math.max(
            0,
            Math.min(
              initial.steps.length,
              route?.position ?? initial.steps.length,
            ),
          );
        }
      }
      const resolveArt = async (path?: string) => {
        if (!path || revisiting || initial) return;
        const u = await artwork(owner, e, path);
        if (u.startsWith('blob:')) {
          if (!live) URL.revokeObjectURL(u);
          else urls.push(u);
        }
        return u;
      };
      const poster = await resolveArt(opened.pack.chinese.intro?.poster),
        video = await resolveArt(opened.pack.chinese.intro?.video);
      if (live)
        load({ ...opened, edition: e, initial, position, poster, video });
    }
    void open().catch((e) => {
      if (live) fail(e.message);
    });
    return () => {
      live = false;
      token.abort();
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [owner, slug, run, revisiting, sourceEdition, !!ctx && !!inventory]);
  function replay() {
    try {
      startReplay(owner, slug);
      localStorage.setItem(key + ':fresh', 'true');
      load(undefined);
      fail('');
      restart((n) => n + 1);
      begin(true);
    } catch {
      fail(
        'Your bookmark could not be archived. Check device storage to replay.',
      );
    }
  }
  function preferences(v: typeof prefs) {
    change(v);
    try {
      localStorage.setItem('independent-viewing:' + owner, JSON.stringify(v));
    } catch {
      /* Current session still works. */
    }
  }
  const suggestions = useMemo(() => {
    if (!data || started) return [];
    const sentences: Sentence[] = [],
      selections = new Map<string, EpisodeSelection>();
    // Preparation only follows the opening, stopping at the first decision.
    let s = replayStory(data.story, [], 1);
    for (let i = 0; i < 12 && !s.ended; i++) {
      const n = data.story.nodes[s.cursor];
      if (n.type !== 'say') break;
      const line = data.edition.lines[s.cursor],
        ann = data.pack.chinese.lines[n.text];
      if (!line || !ann) break;
      const audio = data.pack.chinese.audio[n.actor + '|' + n.text];
      const groups = ann.interlinear.map((g, i) => {
        const phrase = {
          text: g.chinese.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, ''),
          pinyin: g.pinyin.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, ''),
          gloss: g.gloss,
        };
        selections.set(line.id + ':' + phrase.text, {
          lineId: line.id,
          location: [data.edition.edition, line.id, line.expressions[i]].join(
            '.',
          ),
          phrase,
          text: n.text,
          translation: ann.english,
          audio,
        });
        return phrase;
      });
      sentences.push({
        id: line.id,
        paragraph: line.scene,
        text: n.text,
        translation: ann.english,
        groups,
      });
      s = advanceStory(data.story, s, null);
    }
    const preview = previewVocabulary(
      {
        id: slug,
        title: item.title,
        language: 'zh-CN',
        translationLanguage: 'en',
        revision: data.edition.edition,
        chapters: [{ id: 'opening', title: 'Opening', sentences }],
      },
      inventory ?? null,
    );
    return preview.suggestions.map((s) => ({
      selection: selections.get(s.sentence + ':' + s.phrase.text)!,
      level: s.level,
    }));
  }, [data, started, inventory]);
  if (error)
    return (
      <section className="episode-revisit">
        <h1>Episode unavailable</h1>
        <p role="alert">{error}</p>
        {context && <blockquote>{context.text}</blockquote>}
        {!revisiting && (
          <button onClick={replay}>Keep old bookmark and start again</button>
        )}
        <Link to="/chinese">Return to library</Link>
      </section>
    );
  if (!data) return <p role="status">Opening your episode…</p>;
  const { pack, story, edition } = data;
  if (revisiting)
    return (
      <EpisodeRevisit
        owner={owner}
        e={edition}
        pack={pack}
        story={story}
        contextId={ctx}
        lineId={lineId}
        listen={listen}
        savedOnly={query.get('listen') === 'saved'}
        close={close}
      />
    );
  function save(p: StoryProgress, ended: boolean) {
    try {
      const route: Route = {
        edition: edition.edition,
        digest: edition.sha256,
        progress: p,
        complete: ended,
        updated: Date.now(),
        position: p.steps.length,
      };
      localStorage.setItem(key, JSON.stringify(route));
    } catch {
      fail('This device could not save your place. Check browser storage.');
    }
  }
  const control: IndependentControls = {
    edition,
    mode: prefs.mode,
    assistance: prefs.assistance,
    encounters: prefs.encounters,
    keys,
    pauseKey: study.keys.pause,
    choiceKeys: [
      study.keys.again,
      study.keys.hard,
      study.keys.good,
      study.keys.easy,
    ],
    automaticallyRead: prefs.automatic,
    position: data.position,
    onEnter: () => save({ steps: [], quizzes: [], seed: 1 }, false),
    onPosition: (n) => {
      const r = currentRoute(owner, slug);
      if (r)
        try {
          localStorage.setItem(
            key,
            JSON.stringify({ ...r, position: n, updated: Date.now() }),
          );
        } catch {
          fail('Could not save your viewing position.');
        }
    },
    onMode: (mode) =>
      preferences({ ...prefs, mode, encounters: forExperience(mode) }),
    onAssistance: (assistance) => preferences({ ...prefs, assistance }),
    onEncounters: (encounters) => preferences({ ...prefs, encounters }),
    onRead: (automatic) => preferences({ ...prefs, automatic }),
    support: (g) => {
      const evidence = wordEvidence(inventory ?? null, 'zh-CN', {
        text: g.chinese.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, ''),
        pinyin: g.pinyin.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, ''),
        gloss: g.gloss,
      });
      return assistance(
        prefs.assistance,
        evidence.level,
        evidence.override ?? undefined,
      );
    },
    audio: (ref, signal) => episodeAudio(owner, edition, ref, signal),
    poster: data.poster,
    video: data.video,
    saveLine: (cursor) => {
      const id = edition.lines[cursor]?.id;
      if (
        !id ||
        lines.some((l) => l.line === id && l.edition === edition.edition)
      )
        return;
      const next = [
        ...lines,
        { line: id, edition: edition.edition, time: Date.now() },
      ];
      try {
        localStorage.setItem(key + ':lines', JSON.stringify(next));
        saveLines(next);
      } catch {
        fail('The line could not be saved on this device.');
      }
    },
  };
  const tools = (
    <>
      <section className="episode-version">
        <button
          onClick={() =>
            void checkEditions(slug)
              .then((index) => {
                setLatest(index.current);
                localStorage.setItem(
                  key + ':latest',
                  JSON.stringify(index.current),
                );
                editionMessage(
                  index.current === edition.edition
                    ? 'You have the current edition.'
                    : 'A newer edition is available.',
                );
              })
              .catch(() => editionMessage('Connect to check editions.'))
          }
        >
          Check for a newer edition
        </button>
        {latest !== edition.edition && (
          <button onClick={replay}>
            Keep my route and start the new edition
          </button>
        )}
        <p role="status">{editionStatus}</p>
      </section>
      <EpisodeDownload
        owner={owner}
        e={edition}
        pack={pack}
        bytes={data.bytes}
      />
      {started ? (
        <Link to={'/chinese/episodes/' + slug + '?prepare=1'}>
          Preview expressions
        </Link>
      ) : (
        <section>
          <h3>Five expressions from the opening</h3>
          <ul>
            {suggestions.map(({ selection, level }) => (
              <li key={selection.location}>
                <button onClick={() => inspect(selection)}>
                  <strong lang="zh-CN">{selection.phrase.text}</strong> ·{' '}
                  {selection.phrase.pinyin}
                </button>{' '}
                {selection.phrase.gloss}
                {level === 'difficult' ? ' · Recently difficult' : ''}
              </li>
            ))}
          </ul>
        </section>
      )}
      {lines.length > 0 && (
        <details>
          <summary>My saved lines ({lines.length})</summary>
          <Link to={'/chinese/episodes/' + slug + '?listen=saved'}>
            Listen to saved lines
          </Link>
          {lines.map((l) => {
            const pair = Object.entries(edition.lines).find(
              ([, v]) => v.id === l.line,
            );
            return (
              <p key={l.line}>
                <Link to={'/chinese/episodes/' + slug + '?line=' + l.line}>
                  {pair
                    ? story.nodes[Number(pair[0])].text
                    : 'Saved conversation'}
                </Link>
              </p>
            );
          })}
        </details>
      )}
    </>
  );
  if (!started)
    return (
      <section className="episode-revisit">
        <Link to="/chinese">← Library</Link>
        <h1>{item.title}</h1>
        <p lang="zh-CN">{item.chinese}</p>
        {tools}
        {previewWord && (
          <Suspense fallback={null}>
            <EpisodeWord
              owner={owner}
              slug={slug}
              title={pack.title}
              selection={previewWord}
              close={() => inspect(null)}
            />
          </Suspense>
        )}
        <button onClick={() => begin(true)}>Continue to episode</button>
      </section>
    );
  const next = personalEpisodes.find(
    (i) => i.series === item.series && i.order === item.order + 1,
  );
  const savedWords = inventory
    ? [...inventory.contexts.values()]
        .flat()
        .filter((c) => c.sourceType === 'episode' && c.book === slug).length
    : 0;
  return (
    <StoryPlayer
      key={run}
      pack={pack}
      vocabulary={{ owner, slug }}
      initial={data.initial}
      independent={control}
      cinema
      tools={tools}
      onReplay={replay}
      onProgress={(p, s) => save(p, !!s?.ended)}
      endContent={
        <div className="episode-finish">
          <h2>Your story</h2>
          <p>
            {savedWords} saved vocabulary examples · {lines.length} saved lines
          </p>
          <Link to={'/chinese/episodes/' + slug + '?listen=1'}>
            Listen to this route
          </Link>
          <Link to="/vocabulary">Review saved vocabulary</Link>
          {next && (
            <Link to={'/chinese/episodes/' + next.slug}>{next.title} →</Link>
          )}
          <Link to="/chinese">Return to library</Link>
        </div>
      }
    />
  );
}
