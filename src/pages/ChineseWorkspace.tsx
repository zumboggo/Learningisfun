import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { stories as books } from '@/services/sentence-book';
import { useAuth } from '@/contexts/AuthContext';
import {
  hasChineseWorkspace,
  CHINESE_WORKSPACE_CLASS_ID as classId,
  SUPER_SUPPORTIVE_DECK_ID,
} from '@/services/personal-workspace';
import {
  personalEpisodes,
  type PersonalEpisode,
} from '@/services/episode-catalog';
import {
  currentRoute,
  profileKey,
  readLocal,
  routeHistory,
} from '@/services/episode-edition';
import './independent-episodes.css';
const readingPath = (id: string) =>
  '/texts/reader-' + id + '?classId=' + classId + '&view=sentence';
const episodePath = (slug: string) => '/chinese/episodes/' + slug;
export function ChineseWorkspace({ children }: { children?: ReactNode }) {
  const { user, isTeacher, workshopMode } = useAuth();
  if (!isTeacher || workshopMode || !user || !hasChineseWorkspace(user))
    return <Navigate to="/dashboard" replace />;
  return children ? <>{children}</> : <Home key={user.$id} owner={user.$id} />;
}
function Cover({
  episode,
  owner,
}: {
  episode: PersonalEpisode;
  owner: string;
}) {
  const original = episode.cover
      ? new URL(
          episode.cover,
          new URL(import.meta.env.BASE_URL, location.origin),
        ).href
      : '',
    [src, setSrc] = useState('');
  useEffect(() => {
    let active = true,
      url = '';
    if (!original) return;
    (async () => {
      const cache =
        typeof caches === 'undefined'
          ? null
          : await caches.open(
              'independent-episode:' +
                owner +
                ':' +
                episode.slug +
                ':' +
                episode.edition,
            );
      const hit = await cache?.match(new URL(original, location.origin));
      if (hit) url = URL.createObjectURL(await hit.blob());
      if (active) setSrc(url || original);
      else if (url) URL.revokeObjectURL(url);
    })().catch(() => {
      if (active) setSrc(original);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [original, owner, episode]);
  return src ? (
    <img alt="" loading="lazy" src={src} />
  ) : (
    <span className="episode-cover-placeholder" />
  );
}
function DownloadState({
  owner,
  item,
  edition,
}: {
  owner: string;
  item: PersonalEpisode;
  edition: string;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    void (async () => {
      if (
        typeof caches === 'undefined' ||
        !(await caches.has(
          'independent-episode:' + owner + ':' + item.slug + ':' + edition,
        ))
      )
        return;
      const { downloadedStory } = await import('@/services/episode-download');
      if ((await downloadedStory(owner, item.slug, edition)) && active)
        setReady(true);
    })().catch(() => {});
    return () => {
      active = false;
    };
  }, [owner, item, edition]);
  return ready ? ' · Downloaded' : null;
}
function Home({ owner }: { owner: string }) {
  const entries = personalEpisodes.map((item) => ({
      item,
      route: currentRoute(owner, item.slug),
      complete: routeHistory(owner, item.slug).some((r) => r.complete),
    })),
    recent = entries
      .filter((r) => r.route && !r.route.complete)
      .sort((a, b) => b.route!.updated - a.route!.updated)[0],
    first = recent || entries.find((r) => !r.complete) || entries[0],
    lastRead = books.find(
      (b) => b.id === readLocal('lif:reader:' + owner + ':last', ''),
    ),
    readFirst =
      !!lastRead &&
      readLocal('lif:reader:' + owner + ':lastAt', 0) >
        (recent?.route?.updated || 0);
  const [progress, show] = useState(() =>
      readLocal('independent-show-progress:' + owner, true),
    ),
    finished = entries.filter((r) => r.complete).length,
    saved = entries.reduce(
      (n, r) =>
        n +
        readLocal<unknown[]>(profileKey(owner, r.item.slug) + ':lines', [])
          .length,
      0,
    );
  return (
    <main className="independent-home">
      <header>
        <h1>Chinese</h1>
        <nav><Link to="/chinese/downloads">Offline study</Link> · <Link to={'/vocabulary?classId=' + classId}>My Vocabulary</Link></nav>
      </header>
      <article className="episode-feature">
        {!readFirst && <Cover episode={first.item} owner={owner} />}
        <div>
          <p>
            {readFirst
              ? 'Continue reading'
              : recent
                ? 'Continue your story'
                : first.complete
                  ? 'Listen again'
                  : 'Start a story'}
          </p>
          <h2 lang="zh-CN">
            {readFirst ? lastRead.title : first.item.chinese}
          </h2>
          <h3>{readFirst ? lastRead.subtitle : first.item.title}</h3>
          <p>
            {readFirst
              ? 'Return to your last sentence.'
              : first.item.description}
          </p>
          <Link
            className="episode-primary"
            to={
              readFirst
                ? readingPath(lastRead.id)
                : episodePath(first.item.slug) +
                  (first.complete && !recent ? '?listen=1' : '')
            }
          >
            {readFirst
              ? 'Continue reading'
              : recent
                ? 'Continue episode'
                : first.complete
                  ? 'Listen again'
                  : 'Begin episode'}{' '}
            →
          </Link>
        </div>
      </article>
      <nav className="episode-actions" aria-label="Today’s learning">
        <Link to={'/decks/' + SUPER_SUPPORTIVE_DECK_ID + '/review'}>
          <strong>Review vocabulary</strong>
          <span>Super Supportive Vocabulary</span>
        </Link>
        <Link to={readingPath(lastRead?.id || books[0].id)}>
          <strong>{lastRead ? 'Continue reading' : 'Read a story'}</strong>
          <span>{lastRead?.subtitle || books[0].subtitle}</span>
        </Link>
        <Link to="/practice/pronunciation/zh">
          <strong>Listening practice</strong>
          <span>Everyday Mandarin</span>
        </Link>
      </nav>
      {['Mandarin stories', 'Super Supportive'].map((series) => (
        <section key={series} aria-label={series}>
          <h2>{series}</h2>
          <div className="episode-shelf">
            {entries
              .filter(({ item }) => item.series === series)
              .map(({ item, route, complete }) => (
                <article key={item.slug}>
                  <Link to={episodePath(item.slug)}>
                    <Cover episode={item} owner={owner} />
                    <span>
                      Episode {item.order}
                      {route && !route.complete
                        ? ' · In progress'
                        : complete
                          ? ' · Completed'
                          : ''}
                      <DownloadState
                        owner={owner}
                        item={item}
                        edition={route?.edition || item.edition}
                      />
                    </span>
                    <h3>{item.title}</h3>
                    <p lang="zh-CN">{item.chinese}</p>
                  </Link>
                  <Link to={episodePath(item.slug) + '?prepare=1'}>
                    Prepare &amp; download
                  </Link>
                  {complete && (
                    <Link to={episodePath(item.slug) + '?listen=1'}>
                      Listen again
                    </Link>
                  )}
                </article>
              ))}
          </div>
        </section>
      ))}
      <section>
        <h2>Mandarin readings</h2>
        <div className="episode-readings">
          {books.map((b) => (
            <article key={b.id}>
              <Link to={readingPath(b.id)}>
                <strong lang="zh-CN">{b.title}</strong>
                <span>{b.subtitle}</span>
              </Link>
              <Link to={readingPath(b.id) + '&preview=vocabulary'}>
                Preview vocabulary
              </Link>
            </article>
          ))}
        </div>
      </section>
      <details>
        <summary>Study collections and personal decks</summary>
        {Object.entries({
          chengdu: '认识成都 · Discover Chengdu',
          china: '认识中国 · Discover China',
          context: '语境中的中文 · Chinese in Context',
        }).map(([slug, title]) => (
          <p key={slug}>
            <strong>{title}</strong> ·{' '}
            <Link to={'/decks/atlas45-' + slug + '/review'}>
              Study with my schedule
            </Link>{' '}
            · <Link to={'/practice/atlas/' + slug}>Explore preview</Link>
          </p>
        ))}
        <Link to="/decks/import">Import a personal deck</Link> ·{' '}
        <a href="https://zumboggo.github.io/ChunkyChinese/">
          Open Chunky Chinese
        </a>
      </details>
      <footer>
        <label>
          <input
            type="checkbox"
            checked={progress}
            onChange={(e) => {
              show(e.target.checked);
              try {
                localStorage.setItem(
                  'independent-show-progress:' + owner,
                  JSON.stringify(e.target.checked),
                );
              } catch {}
            }}
          />{' '}
          Show my story progress
        </label>
        {progress && (
          <p>
            {finished} {finished === 1 ? 'story' : 'stories'} completed ·{' '}
            {saved} saved {saved === 1 ? 'line' : 'lines'}
          </p>
        )}
      </footer>
    </main>
  );
}
