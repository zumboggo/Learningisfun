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
import { prepareStudyScreens } from './offline-study-screens';
import { prepareVocabulary } from './reader-words';
import { validateIdentities, type EpisodeEdition } from './episode-edition';
export type EpisodePack = StoryPackage & {
  chinese: NonNullable<StoryPackage['chinese']>;
};
const cacheName = (owner: string, e: EpisodeEdition) =>
  'independent-episode:' + owner + ':' + e.episode + ':' + e.edition;
const url = (path: string) =>
  new URL(import.meta.env.BASE_URL + path, location.origin).href;
const membership = (e: EpisodeEdition) =>
  'independent:' + e.episode + ':' + e.edition;
export function episodeClips(e: EpisodeEdition, p: EpisodePack): Clip[] {
  return [...new Set(Object.values(p.chinese.audio))].map((ref) => {
    if (!publicAsset(ref)) throw Error('Unsupported independent recording.');
    return { ref, card: { $id: 'episode-sound', deckId: membership(e) } };
  });
}
async function bundle(owner: string, e: EpisodeEdition, signal?: AbortSignal) {
  const cache =
      typeof caches !== 'undefined'
        ? await caches.open(cacheName(owner, e))
        : null,
    path = url(e.packagePath);
  const saved = await cache?.match(path),
    res = saved ?? (await fetch(path, { signal }));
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
  return {
    ...audio,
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
    path = url(
      base +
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
  if (!publicAsset(ref)) throw Error('Unavailable recording.');
  return readClip(
    owner,
    { ref, card: { $id: 'episode-sound', deckId: membership(e) } },
    signal,
  );
}
