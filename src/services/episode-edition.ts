import {
  replayStory,
  advanceStory,
  type StoryPackage,
} from '../../functions/learning-content/src/story-engine.js';
import type { StoryProgress } from '@/components/animated/StoryPlayer';
import type { Context } from './vocabulary-private';
import { classRelease, findEpisode } from './episode-catalog';
import { fingerprint } from './sentence-book';
export interface LineIdentity {
  id: string;
  branch: string;
  scene: string;
  speaker: string;
  expressions: string[];
}
export interface EpisodeEdition {
  episode: string;
  edition: string;
  packagePath: string;
  equivalents?: Record<string,{line:string;expression:string}>;
  sha256: string;
  lines: Record<string, LineIdentity>;
}
export interface Route {
  edition: string;
  digest: string;
  progress: StoryProgress;
  complete: boolean;
  updated: number;
  position?: number;
}
export const profileKey = (owner: string, slug: string) =>
  'independent-story:v1:' + owner + ':' + slug;
export function readLocal<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
export function validateIdentities(
  e: EpisodeEdition,
  story: any,
  pack: StoryPackage,
) {
  const ids = new Set<string>();
  for (const [cursor, n] of story.nodes.entries()) {
    if (n.type !== 'say') continue;
    const line = e.lines[cursor],
      groups = pack.chinese?.lines[n.text]?.interlinear;
    if (
      !line ||
      !groups ||
      line.speaker !== n.actor ||
      !line.branch ||
      !line.scene ||
      !line.id ||
      ids.has(line.id) ||
      !Array.isArray(line.expressions) ||
      groups.length !== line.expressions.length ||
      new Set(line.expressions).size !== groups.length ||
      line.expressions.some((id) => !id || id.includes('.'))
    )
      throw Error('Invalid independent line or expression identities.');
    ids.add(line.id);
  }
}
export function currentRoute(owner: string, slug: string) {
  return readLocal<Route | null>(profileKey(owner, slug), null);
}
export function assertRoute(edition: EpisodeEdition, route: Route, story: any) {
  if (route.edition !== edition.edition || route.digest !== edition.sha256)
    throw Error('This bookmark belongs to another edition.');
  if (
    !Number.isInteger(route.progress.seed) ||
    !Array.isArray(route.progress.steps) ||
    route.progress.steps.length > 5000
  )
    throw Error('This bookmark is incomplete.');
  return replayStory(story, route.progress.steps, route.progress.seed);
}
export function visitedCursors(
  edition: EpisodeEdition,
  route: Route,
  story: any,
) {
  const seen = new Set<number>();
  if (
    route.edition !== edition.edition ||
    route.digest !== edition.sha256 ||
    !Number.isInteger(route.progress.seed) ||
    !Array.isArray(route.progress.steps) ||
    route.progress.steps.length > 5000
  )
    return seen;
  try {
    let state = replayStory(story, [], route.progress.seed);
    for (const option of route.progress.steps) {
      if (state.ended) return new Set<number>();
      seen.add(state.cursor);
      state = advanceStory(story, state, option);
    }
    if (!state.ended) seen.add(state.cursor);
  } catch {
    return new Set<number>();
  }
  return seen;
}
export const sourceLocation = (
  edition: string,
  line: LineIdentity,
  expression: string,
) => [edition, line.id, expression].join('.');
export function resolveLine(
  context: Pick<Context, 'book' | 'sentence' | 'text' | 'word'>,
  edition: EpisodeEdition,
  pack: StoryPackage,
  story: any,
  visited: Set<number>,
) {
  if (context.book !== edition.episode) return;
  for (const cursor of visited) {
    const line = edition.lines[cursor],
      node = story.nodes[cursor];
    if (!line || node?.type !== 'say' || node.actor !== line.speaker) continue;
    const annotation = pack.chinese?.lines[node.text];
    if (!annotation) continue;
    const slot = line.expressions.findIndex(
      (id) => sourceLocation(edition.edition, line, id) === context.sentence,
    );
    const legacy =
      edition.edition === 'first' &&
      context.sentence === cursor + '-' + fingerprint(context.text) &&
      context.text === node.text;
    const index =
      slot >= 0
        ? slot
        : legacy
          ? annotation.interlinear.findIndex(
              (g) =>
                g.chinese.replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, '') ===
                context.word,
            )
          : -1;
    if (index >= 0 && annotation.interlinear[index])
      return {
        cursor,
        line,
        node,
        annotation,
        index,
        audio: pack.chinese?.audio[node.actor + '|' + node.text],
      };
  }
}
// A compatible reference still requires a visit in the destination edition. IDs are never inferred from text.
export function compatibleContext(
  context: Pick<Context, 'book' | 'sentence' | 'text' | 'word'>,
  old: EpisodeEdition,
  next: EpisodeEdition,
) {
  if (context.book !== old.episode || old.episode !== next.episode) return;
  const [edition, id, expression] = context.sentence.split('.');
  if (edition !== old.edition) return;
  const from = Object.values(old.lines).find(
    (l) => l.id === id && l.expressions.includes(expression),
  );
  const mapped=next.equivalents?.[context.sentence] ?? {line:id,expression};
  const to = Object.values(next.lines).find(
    (l) => l.id === mapped.line && l.expressions.includes(mapped.expression),
  );
  if (
    from &&
    to &&
    from.branch === to.branch &&
    from.scene === to.scene &&
    from.speaker === to.speaker
  )
    return {
      ...context,
      sentence: sourceLocation(next.edition, to, mapped.expression),
    };
}
const editionsRoot = (slug: string) =>
  import.meta.env.BASE_URL + 'stories/shared/chinese-demos/' + slug + '/';
const safeEdition = (id: unknown): id is string =>
  typeof id === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(id);
export async function checkEditions(slug: string) {
  if (!findEpisode(slug)) throw Error('Unknown episode.');
  if (classRelease(slug)) return {current:'first', releases:['first']};
  const response = await fetch(editionsRoot(slug) + 'editions.json', {
    cache: 'no-cache',
  });
  if (!response.ok) throw Error('Could not check for a new edition.');
  const record = await response.json();
  if (
    !safeEdition(record.current) ||
    !Array.isArray(record.releases) ||
    !record.releases.every(safeEdition) ||
    !record.releases.includes(record.current)
  )
    throw Error('Unrecognized edition list.');
  return record as { current: string; releases: string[] };
}
export async function editionFor(
  slug: string,
  edition: string,
): Promise<EpisodeEdition> {
  if (!findEpisode(slug) || !safeEdition(edition))
    throw Error('Unknown episode edition.');
  const release = classRelease(slug);
  if (release) {
    if (edition !== 'first') throw Error('Unavailable class edition.');
    return {episode:slug, edition, sha256:release.sha256, packagePath:'private-episodes/'+release.assignment+'/episode.json', lines:{}};
  }
  if (edition !== 'first') {
    const path = editionsRoot(slug) + 'editions/' + edition + '/identity.json',
      cache = await caches.open('lif-published-episode-identities-v1');
    let res = await cache.match(path);
    if (!res) {
      const index = await checkEditions(slug);
      if (!index.releases.includes(edition))
        throw Error(
          'This edition is unavailable. Your saved position has been kept.',
        );
      res = await fetch(path);
      if (!res.ok) throw Error('Could not open the authored identities.');
    }
    const data: EpisodeEdition = await res.clone().json();
    if (
      data.edition !== edition ||
      data.episode !== slug ||
      data.packagePath !==
        'stories/shared/chinese-demos/' +
          slug +
          '/editions/' +
          edition +
          '/episode.json' ||
      !/^[a-f0-9]{64}$/.test(data.sha256) ||
      !data.lines
    )
      throw Error('Unexpected edition.');
    await cache.put(path, res);
    return data;
  }
  if (slug === 'today-youre-the-teacher')
    return (
      await import('@/data/episode-editions/today-youre-the-teacher.json')
    ).default;
  if (slug === 'a-message-from-tomorrow')
    return (
      await import('@/data/episode-editions/a-message-from-tomorrow.json')
    ).default;
  throw Error('Episode unavailable.');
}
export function routeHistory(owner: string, slug: string) {
  const active = currentRoute(owner, slug),
    old = readLocal<Route[]>(profileKey(owner, slug) + ':past', []);
  return active ? [...old, active] : old;
}
export function startReplay(owner: string, slug: string) {
  const key = profileKey(owner, slug),
    active = currentRoute(owner, slug);
  if (active) {
    localStorage.setItem(
      key + ':past',
      JSON.stringify([...readLocal<Route[]>(key + ':past', []), active]),
    );
    localStorage.removeItem(key);
  }
}
