import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { localVocabulary } from '@/services/reader-words';
import {
  readLocal,
  profileKey,
  compatibleContext,
  editionFor,
  resolveLine,
  routeHistory,
  visitedCursors,
  type EpisodeEdition,
} from '@/services/episode-edition';
import {
  episodeAudio,
  openEdition,
  type EpisodePack,
} from '@/services/episode-download';
import {
  replayStory,
  advanceStory,
} from '../../../functions/learning-content/src/story-engine.js';
export type SavedLine = { line: string; edition: string; time: number };
export function EpisodeRevisit({
  owner,
  e,
  pack,
  story,
  contextId,
  lineId,
  listen,
  savedOnly,
  close,
}: {
  owner: string;
  e: EpisodeEdition;
  pack: EpisodePack;
  story: any;
  contextId: string | null;
  lineId: string | null;
  listen: boolean;
  savedOnly: boolean;
  close?: () => void;
}) {
  const inventory = useLiveQuery(() => localVocabulary(owner), [owner]);
  const context =
    inventory &&
    [...inventory.contexts.values()]
      .flat()
      .find(
        (c) =>
          c.id === contextId &&
          c.book === e.episode &&
          c.sourceType === 'episode',
      );
  const routes = useMemo(() => {
      const history = routeHistory(owner, e.episode);
      if (e.edition === 'first') {
        const legacy = readLocal<import('./StoryPlayer').StoryProgress | null>(
          'mandarin-demo:v1:' + owner + ':' + e.episode,
          null,
        );
        if (legacy)
          history.unshift({
            edition: 'first',
            digest: e.sha256,
            progress: legacy,
            updated: 0,
            complete: false,
          });
      }
      return history;
    }, [owner, e]),
    visited = useMemo(
      () => new Set(routes.flatMap((r) => [...visitedCursors(e, r, story)])),
      [routes, e, story],
    );
  const [updated, offer] = useState<{
      edition: EpisodeEdition;
      pack: EpisodePack;
      match: NonNullable<ReturnType<typeof resolveLine>>;
    } | null>(null),
    [useUpdated, chooseEdition] = useState(false);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const current = routes.at(-1);
    if (
      !context ||
      !matchesOriginal() ||
      !current ||
      current.edition === e.edition
    )
      return;
    function matchesOriginal() {
      return context && resolveLine(context, e, pack, story, visited);
    }
    void (async () => {
      const next = await editionFor(e.episode, current.edition),
        mapped = compatibleContext(context, e, next);
      if (!mapped) return;
      const opened = await openEdition(owner, next, controller.signal),
        allowed = visitedCursors(next, current, opened.story);
      const match = resolveLine(
        mapped,
        next,
        opened.pack,
        opened.story,
        allowed,
      );
      if (active && match) offer({ edition: next, pack: opened.pack, match });
    })().catch(() => {});
    return () => {
      active = false;
      controller.abort();
    };
  }, [context?.id, e, owner, routes, pack, story, visited]);
  const saved = readLocal<SavedLine[]>(
    profileKey(owner, e.episode) + ':lines',
    [],
  );
  const matches = context
    ? resolveLine(context, e, pack, story, visited)
    : undefined;
  const found = useMemo(() => {
    if (savedOnly)
      return saved.flatMap((l) =>
        l.edition === e.edition
          ? [...visited].filter((i) => e.lines[i]?.id === l.line)
          : [],
      );
    if (listen) {
      const route = routes
        .filter(
          (r) => r.complete && r.edition === e.edition && r.digest === e.sha256,
        )
        .at(-1);
      if (!route || !visitedCursors(e, route, story).size) return [];
      let state = replayStory(story, [], route.progress.seed);
      const cursors: number[] = [];
      for (const step of route.progress.steps) {
        if (e.lines[state.cursor]) cursors.push(state.cursor);
        state = advanceStory(story, state, step);
      }
      return state.ended ? cursors : [];
    }
    if (matches) return [matches.cursor];
    return [...visited].filter(
      (i) =>
        e.lines[i] &&
        e.lines[i].id === lineId &&
        saved.some((s) => s.edition === e.edition && s.line === lineId),
    );
  }, [
    savedOnly,
    listen,
    e,
    matches?.cursor,
    lineId,
    routes,
    story,
    saved.length,
    visited,
  ]);
  const [index, select] = useState(0),
    [pinyin, pron] = useState(false),
    [translation, translate] = useState(false),
    [auto, continuous] = useState(false),
    [status, tell] = useState('');
  const alternate = useUpdated ? updated : null,
    displayPack = alternate?.pack ?? pack,
    node = alternate?.match.node ?? story.nodes[found[index]],
    line = node ? displayPack.chinese.lines[node.text] : undefined;
  const run = useRef<AbortController | null>(null),
    player = useRef<HTMLAudioElement | null>(null),
    url = useRef('');
  function stop() {
    run.current?.abort();
    player.current?.pause();
    if (player.current) {
      player.current.onended = null;
      player.current.onerror = null;
    }
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = '';
  }
  async function play(advance = false) {
    stop();
    tell('');
    const token = new AbortController();
    run.current = token;
    try {
      const blob = await episodeAudio(
        owner,
        alternate?.edition ?? e,
        displayPack.chinese.audio[node.actor + '|' + node.text],
        token.signal,
      );
      if (token.signal.aborted) return;
      url.current = URL.createObjectURL(blob);
      const audio = new Audio(url.current);
      player.current = audio;
      audio.onended = () => {
        if (!token.signal.aborted && advance) {
          if (index + 1 < found.length) select(index + 1);
          else continuous(false);
        }
      };
      audio.onerror = () => {
        if (!token.signal.aborted) {
          tell('Recording unavailable.');
          continuous(false);
        }
      };
      await audio.play();
    } catch {
      if (!token.signal.aborted) {
        tell('Tap Replay to try the recording again.');
        continuous(false);
      }
    }
  }
  useEffect(() => {
    if (auto && node) void play(true);
    return stop;
  }, [index, auto, node]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        stop();
        continuous(false);
      }
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      stop();
    };
  }, []);
  return (
    <section className="episode-revisit">
      {close ? (
        <button onClick={close}>Return to flashcard</button>
      ) : (
        <Link to={'/chinese/episodes/' + e.episode}>← Return to my story</Link>
      )}
      <h1>
        {savedOnly
          ? 'Listen to saved lines'
          : listen
            ? 'Listen again'
            : 'Revisit conversation'}
      </h1>
      <p>{pack.title}</p>
      {updated && (
        <button
          onClick={() => {
            stop();
            chooseEdition(!useUpdated);
          }}
        >
          {useUpdated
            ? 'View original edition'
            : 'View line in my current edition'}
        </button>
      )}
      {node && line ? (
        <article>
          <p>
            {node.actor === 'I'
              ? 'Narrator'
              : pack.assets.characters[node.actor]?.name}
          </p>
          <h2 lang="zh-CN">
            {line.interlinear.map((g, i) =>
              (alternate?.match.index ?? matches?.index) === i ? (
                <mark key={i}>{g.chinese}</mark>
              ) : (
                <span key={i}>{g.chinese}</span>
              ),
            )}
          </h2>
          {pinyin && <p>{line.pinyin}</p>}
          {translation && <p>{line.english}</p>}
          <button onClick={() => void play(auto)}>Replay Mandarin</button>
          <button aria-pressed={pinyin} onClick={() => pron(!pinyin)}>
            Pinyin
          </button>
          <button
            aria-pressed={translation}
            onClick={() => translate(!translation)}
          >
            Translation
          </button>
          {listen && (
            <div>
              <button disabled={index === 0} onClick={() => select(index - 1)}>
                Previous
              </button>
              <button onClick={() => continuous(!auto)}>
                {auto ? 'Pause' : 'Continuous listening'}
              </button>
              <button
                disabled={index + 1 >= found.length}
                onClick={() => select(index + 1)}
              >
                Next
              </button>
              <p>
                {index + 1} / {found.length} spoken lines
              </p>
            </div>
          )}
        </article>
      ) : (
        <>
          <p role="status">
            {!inventory && contextId
              ? 'Opening your saved example…'
              : listen
                ? 'Finish a route to listen to its conversations.'
                : 'The exact line is unavailable in your visited route on this device.'}
          </p>
          {context && <blockquote>{context.text}</blockquote>}
        </>
      )}
      <p role="status">{status}</p>
      {!close && (
        <Link
          to={
            context
              ? '/vocabulary/' + encodeURIComponent(context.cardId)
              : '/vocabulary'
          }
        >
          Return to My Vocabulary
        </Link>
      )}
    </section>
  );
}
