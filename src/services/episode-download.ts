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
import { prepareStudyScreens } from './offline-study-screens';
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
export async function episodeReadiness(
  owner: string,
  e: EpisodeEdition,
  p: EpisodePack,
) {
  const clips = episodeClips(e, p),
    audio = await inspectPack(owner, clips),
    cache = await caches.open(cacheName(owner, e));
  const files = await Promise.all(
    [e.packagePath, ...art(e, p)].map((path) => cache.match(url(path))),
  );
  const code = await cache.match(url(e.packagePath) + '?screens'),
    paths: string[] = code ? await code.json() : [];
  const screens =
    paths.length > 0 &&
    (
      await Promise.all(
        paths.map((path) => caches.match(url(path), { ignoreVary: true })),
      )
    ).every(Boolean);
  const embedded = classRelease(e.episode)
    ? new Set(Object.values(p.chinese.audio)).size
    : 0;
  return {
    ...audio,
    available: audio.available + embedded,
    downloaded: audio.downloaded + (files[0] ? embedded : 0),
    ready:
      audio.available === audio.downloaded && files.every(Boolean) && screens,
    bytes:
      audio.bytes +
      files.reduce(
        (n, r) => n + Number(r?.headers.get('x-stored-bytes') || 0),
        0,
      ),
  };
}
export async function prepareEpisode(
  owner: string,
  e: EpisodeEdition,
  p: EpisodePack,
  bytes: ArrayBuffer,
  signal: AbortSignal,
  show: (n: number, f: number) => void,
) {
  const cache = await caches.open(cacheName(owner, e));
  await prepareStudyScreens(false, signal, 'episodes');
  await prepareVocabulary(owner);
  const index = await (
    await caches.open('lif-feature-code-v1')
  ).match(url('study-offline.json'));
  if (index) {
    const manifest = await index.json();
    await cache.put(
      url(e.packagePath) + '?screens',
      Response.json(manifest.episodes),
    );
  }
  await cache.put(
    url(e.packagePath),
    new Response(bytes, {
      headers: {
        'Content-Type': 'application/json',
        'x-stored-bytes': String(bytes.byteLength),
      },
    }),
  );
  for (const path of art(e, p)) {
    signal.throwIfAborted();
    if (await cache.match(url(path))) continue;
    const res = await fetch(url(path), { signal });
    if (!res.ok) throw Error('Artwork or opening film unavailable.');
    const blob = await res.blob();
    if (!blob.size || !/^(image|video)\//.test(blob.type))
      throw Error('Artwork or film could not be prepared.');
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
  await downloadPack(owner, episodeClips(e, p), signal, show);
  signal.throwIfAborted();
  await cache.put(
    url(e.packagePath) + '?inventory',
    Response.json({
      refs: episodeClips(e, p).map((c) => c.ref),
      files: [e.packagePath, ...art(e, p)],
    }),
  );
  return episodeReadiness(owner, e, p);
}
export async function downloadedStory(
  owner: string,
  slug: string,
  edition: string,
) {
  const key = 'independent-episode:' + owner + ':' + slug + ':' + edition;
  if (typeof caches === 'undefined' || !(await caches.has(key))) return false;
  const cache = await caches.open(key),
    base = 'stories/shared/chinese-demos/' + slug + '/',
    release = classRelease(slug),
    path = url(
      release
        ? 'private-episodes/' + release.assignment + '/episode.json'
        : base +
            (edition === 'first' ? '' : 'editions/' + edition + '/') +
            'episode.json',
    );
  const index = await cache.match(path + '?inventory'),
    screens = await cache.match(path + '?screens');
  if (!index || !screens) return false;
  const { refs, files } = (await index.json()) as {
      refs: string[];
      files: string[];
    },
    code = (await screens.json()) as string[];
  const clips = await inspectPack(
    owner,
    refs.map((ref) => ({
      ref,
      card: {
        $id: 'episode-sound',
        deckId: 'independent:' + slug + ':' + edition,
      },
    })),
  );
  return (
    clips.downloaded === refs.length &&
    code.length > 0 &&
    (await Promise.all(files.map((f) => cache.match(url(f))))).every(Boolean) &&
    (
      await Promise.all(
        code.map((f) => caches.match(url(f), { ignoreVary: true })),
      )
    ).every(Boolean)
  );
}
export async function artwork(owner: string, e: EpisodeEdition, path: string) {
  const res =
    typeof caches !== 'undefined'
      ? await (await caches.open(cacheName(owner, e))).match(url(path))
      : null;
  return res ? URL.createObjectURL(await res.blob()) : url(path);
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
