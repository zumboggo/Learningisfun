import {
  validatePackage,
  type StoryPackage,
} from '../../functions/learning-content/src/story-engine.js';
import {
  readClip,
  downloadPack,
  inspectPack,
  removePack,
  publicAsset,
  type Clip,
} from './pronunciation-pack';
import { classRelease } from './episode-catalog';
import { CHINESE_WORKSPACE_CLASS_ID } from './personal-workspace';
import {
  prepareStudyScreens,
  studyScreensReady,
} from './offline-study-screens';
import { prepareVocabulary } from './reader-words';
import { validateIdentities, type EpisodeEdition } from './episode-edition';
export type EpisodePack = StoryPackage & {
  chinese: NonNullable<StoryPackage['chinese']>;
};
const cacheName = (owner: string, e: EpisodeEdition) =>
  'independent-episode:' + owner + ':' + e.episode + ':' + e.edition;
const url = (path: string) =>
  new URL(path, new URL(import.meta.env.BASE_URL, location.origin)).href;
const membership = (e: EpisodeEdition) =>
  'independent:' + e.episode + ':' + e.edition;
export function episodeClips(e: EpisodeEdition, p: EpisodePack): Clip[] {
  if (classRelease(e.episode)) return []; // Its recorded lines are inside the checked private package.
  return [...new Set(Object.values(p.chinese.audio))].map((ref) => {
    if (!publicAsset(ref)) throw Error('Unsupported independent recording.');
    return { ref, card: { $id: 'episode-sound', deckId: membership(e) } };
  });
}
async function classPackage(
  owner: string,
  release: NonNullable<ReturnType<typeof classRelease>>,
  saved?: Response,
) {
  if (!navigator.onLine) {
    if (saved) return saved;
    throw Error('Prepare this class episode while connected.');
  }
  if (saved) {
    const { readAnimatedLibrary } = await import('./use-animated-library');
    const library = await readAnimatedLibrary(owner);
    if (
      !library.assignments.some(
        (a: { assignmentId: string; classId: string }) =>
          a.assignmentId === release.assignment &&
          a.classId === CHINESE_WORKSPACE_CLASS_ID,
      )
    ) {
      throw Error('This episode is unavailable to this class account.');
    }
    return saved;
  }
  const { executeLearningContent } = await import('./learning-content.service');
  const result = await executeLearningContent<{
    pack: EpisodePack;
    assignment: { id: string; classId: string };
  }>({ action: 'animatedRead', assignmentId: release.assignment });
  if (
    result.assignment.id !== release.slug ||
    result.assignment.classId !== CHINESE_WORKSPACE_CLASS_ID
  )
    throw Error('Unexpected class episode.');
  return Response.json(result.pack);
}
async function bundle(owner: string, e: EpisodeEdition, signal?: AbortSignal) {
  const cache =
      typeof caches !== 'undefined'
        ? await caches.open(cacheName(owner, e))
        : null,
    path = url(e.packagePath);
  const saved = await cache?.match(path),
    release = classRelease(e.episode),
    res = release
      ? await classPackage(owner, release, saved)
      : (saved ?? (await fetch(path, { signal })));
  signal?.throwIfAborted();
  if (!res.ok) throw Error('Connect to download this episode edition.');
  const bytes = await res.arrayBuffer(),
    digest = Array.from(
      new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      (b) => b.toString(16).padStart(2, '0'),
    ).join('');
  if (digest !== e.sha256) {
    if (saved) await cache?.delete(path);
    throw Error(
      'The episode differs from the saved edition. Your place is preserved.',
    );
  }
  const pack = JSON.parse(new TextDecoder().decode(bytes)) as EpisodePack,
    compiled = validatePackage(pack);
  if (
    compiled.errors.length ||
    pack.profile !== 'chinese' ||
    !pack.chinese ||
    pack.assessmentMode !== 'none' ||
    pack.writing
  )
    throw Error('Unavailable independent edition.');
  if (release) {
    // Cursors only identify occurrences inside this SHA-pinned release. A revised edition needs its own mapping.
    let branch = 'opening',
      scene = 'opening';
    for (const [cursor, node] of compiled.story.nodes.entries()) {
      if (node.type === 'label') branch = node.id;
      if (node.type === 'scene') scene = node.asset;
      if (node.type !== 'say') continue;
      e.lines[cursor] = {
        id: 'line-' + cursor,
        branch: branch || 'opening',
        scene: scene || 'opening',
        speaker: node.actor,
        expressions: pack.chinese.lines[node.text].interlinear.map(
          (_, i) => 'phrase-' + i,
        ),
      };
    }
  }
  validateIdentities(e, compiled.story, pack);
  return { pack, story: compiled.story, bytes };
}
export async function openEdition(
  owner: string,
  e: EpisodeEdition,
  signal?: AbortSignal,
) {
  return bundle(owner, e, signal);
}
function art(e: EpisodeEdition, p: EpisodePack) {
  if (classRelease(e.episode)) {
    const prefix =
      'https://zumboggo.github.io/ChunkyChinese/stories/animated/cutscenes/' +
      e.episode;
    return [p.chinese.intro?.poster, p.chinese.intro?.video].filter(
      (s): s is string => s === prefix + '.poster.jpg' || s === prefix + '.mp4',
    );
  }
  const prefix = 'stories/shared/chinese-demos/' + e.episode;
  return [
    prefix + '.webp',
    p.chinese.intro?.poster,
    p.chinese.intro?.video,
  ].filter(
    (s): s is string =>
      !!s &&
      [prefix + '.webp', prefix + '.poster.jpg', prefix + '.mp4'].includes(s),
  );
}
const openingMedia = (file: string) =>
  file.endsWith('.mp4') || file.endsWith('.poster.jpg');

type Inventory = { refs: string[]; files: string[]; embedded?: number };
function inventory(e: EpisodeEdition, p: EpisodePack): Inventory {
  return {
    refs: episodeClips(e, p).map((c) => c.ref),
    files: [e.packagePath, ...art(e, p)],
    embedded: classRelease(e.episode)
      ? new Set(Object.values(p.chinese.audio)).size
      : 0,
  };
}
async function inspectEpisode(
  owner: string,
  slug: string,
  edition: string,
  cache: Cache,
  index: Inventory,
  screens: boolean,
) {
  const hits = await Promise.all(index.files.map((f) => cache.match(url(f))));
  const audio = await inspectPack(
    owner,
    index.refs.map((ref) => ({
      ref,
      card: {
        $id: 'episode-sound',
        deckId: 'independent:' + slug + ':' + edition,
      },
    })),
  );
  const film = index.files.findIndex((f) => f.endsWith('.mp4'));
  const required = index.files.every(
    (f, i) => openingMedia(f) || Boolean(hits[i]),
  );
  const story = !!hits[0];
  return {
    story,
    screens,
    hasFilm: film >= 0,
    filmReady: film >= 0 && !!hits[film],
    available: audio.available + (index.embedded || 0),
    downloaded: audio.downloaded + (story ? index.embedded || 0 : 0),
    ready: story && required && screens && audio.downloaded === audio.available,
    bytes:
      audio.bytes +
      hits.reduce(
        (n, r) => n + Number(r?.headers.get('x-stored-bytes') || 0),
        0,
      ),
  };
}
export async function episodeReadiness(
  owner: string,
  e: EpisodeEdition,
  p: EpisodePack,
) {
  return inspectEpisode(
    owner,
    e.episode,
    e.edition,
    await caches.open(cacheName(owner, e)),
    inventory(e, p),
    await studyScreensReady('episodes'),
  );
}
export async function prepareEpisode(
  owner: string,
  e: EpisodeEdition,
  p: EpisodePack,
  bytes: ArrayBuffer,
  signal: AbortSignal,
  show: (n: number, f: number) => void,
  includeFilm = true,
) {
  const cache = await caches.open(cacheName(owner, e)),
    index = inventory(e, p);
  await prepareStudyScreens(false, signal, 'episodes');
  await prepareVocabulary(owner);
  signal.throwIfAborted();
  await cache.put(
    url(e.packagePath),
    new Response(bytes, {
      headers: {
        'Content-Type': 'application/json',
        'x-stored-bytes': String(bytes.byteLength),
      },
    }),
  );
  await cache.put(url(e.packagePath) + '?inventory', Response.json(index));
  async function save(path: string) {
    signal.throwIfAborted();
    if (await cache.match(url(path))) return;
    const res = await fetch(url(path), { signal });
    if (!res.ok) throw Error('Could not download episode media.');
    const blob = await res.blob();
    if (
      !blob.size ||
      !(path.endsWith('.mp4')
        ? blob.type.startsWith('video/')
        : blob.type.startsWith('image/'))
    )
      throw Error('Unsupported episode media.');
    await cache.put(
      url(path),
      new Response(blob, {
        headers: {
          'Content-Type': blob.type,
          'x-stored-bytes': String(blob.size),
        },
      }),
    );
  }
  for (const path of index.files.slice(1).filter((f) => !openingMedia(f)))
    await save(path);
  await downloadPack(owner, episodeClips(e, p), signal, show);
  signal.throwIfAborted();
  for (const file of includeFilm ? index.files.filter(openingMedia) : []) {
    try {
      await save(file);
    } catch {
      signal.throwIfAborted(); /* A missing optional opening never invalidates prepared dialogue. */
    }
  }
  return episodeReadiness(owner, e, p);
}
export async function removeOpeningFilm(
  owner: string,
  e: EpisodeEdition,
  p: EpisodePack,
) {
  const cache = await caches.open(cacheName(owner, e));
  await Promise.all(
    art(e, p)
      .filter(openingMedia)
      .map((path) => cache.delete(url(path))),
  );
}
export async function storedEpisode(
  owner: string,
  slug: string,
  edition: string,
  screens?: boolean,
) {
  const key = 'independent-episode:' + owner + ':' + slug + ':' + edition;
  if (typeof caches === 'undefined' || !(await caches.has(key))) return null;
  const cache = await caches.open(key),
    release = classRelease(slug);
  const path = release
    ? 'private-episodes/' + release.assignment + '/episode.json'
    : 'stories/shared/chinese-demos/' +
      slug +
      '/' +
      (edition === 'first' ? '' : 'editions/' + edition + '/') +
      'episode.json';
  const stored = await cache.match(url(path) + '?inventory');
  if (!stored) return null;
  const index: Inventory = await stored.json();
  if (index.files[0] !== path || !Array.isArray(index.refs)) return null;
  if (release && index.embedded === undefined) {
    // Session 7 manifests omitted embedded recording counts.
    const saved = await cache.match(url(path));
    if (saved)
      index.embedded = new Set(
        Object.values((await saved.json()).chinese.audio),
      ).size;
  }
  return inspectEpisode(
    owner,
    slug,
    edition,
    cache,
    index,
    screens ?? (await studyScreensReady('episodes')),
  );
}
export async function downloadedStory(
  owner: string,
  slug: string,
  edition: string,
) {
  return !!(await storedEpisode(owner, slug, edition))?.ready;
}
export async function artwork(owner: string, e: EpisodeEdition, path: string) {
  const res =
    typeof caches !== 'undefined'
      ? await (await caches.open(cacheName(owner, e))).match(url(path))
      : null;
  return res
    ? URL.createObjectURL(await res.blob())
    : navigator.onLine
      ? url(path)
      : '';
}
export async function removeEpisode(owner: string, e: EpisodeEdition) {
  await removePack(owner, membership(e));
  await caches.delete(cacheName(owner, e));
}
export async function episodeAudio(
  owner: string,
  e: EpisodeEdition,
  ref: string,
  signal: AbortSignal,
) {
  if (classRelease(e.episode) && /^data:audio\/mpeg;base64,/.test(ref)) {
    signal.throwIfAborted();
    return (await fetch(ref, { signal })).blob();
  }
  if (!publicAsset(ref)) throw Error('Unavailable recording.');
  return readClip(
    owner,
    { ref, card: { $id: 'episode-sound', deckId: membership(e) } },
    signal,
  );
}
