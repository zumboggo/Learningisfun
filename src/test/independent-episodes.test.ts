import { describe, it, expect } from 'vitest';
// @ts-expect-error Shared Node rehearsal fixture is also served by the browser acceptance harness.
import { revisedEpisode } from '../../scripts/independent-episodes/revision.mjs';
import {
  assertRoute,
  visitedCursors,
  resolveLine,
  compatibleContext,
  sourceLocation,
  profileKey,
  type EpisodeEdition,
  type Route,
} from '@/services/episode-edition';
import {
  advanceStory,
  replayStory,
} from '../../functions/learning-content/src/story-engine.js';
import { forExperience } from '@/components/animated/independent-controls';
const f = revisedEpisode(),
  first = f.first as EpisodeEdition,
  next = f.edition as EpisodeEdition;
function route(story: any, e: EpisodeEdition, pick: string) {
  const p: Route = {
    edition: e.edition,
    digest: e.sha256,
    updated: 1,
    complete: false,
    progress: { seed: 1, steps: [], quizzes: [] },
  };
  let state = replayStory(story, [], 1);
  while (!state.ended && p.progress.steps.length < 27) {
    const node = story.nodes[state.cursor];
    const option =
      node.type === 'choice'
        ? (
            node.options.find((o: { id: string }) => o.id === pick) ||
            node.options[0]
          ).id
        : null;
    p.progress.steps.push(option);
    state = advanceStory(story, state, option);
  }
  return p;
}
const oldRoute = route(f.story, first, 'honest'),
  newRoute = route(f.revised, next, 'honest');
function source(text: string, slot = 0) {
  const i = f.story.nodes.findIndex(
      (n: any) => n.type === 'say' && n.text === text,
    ),
    line = first.lines[i];
  return {
    book: first.episode,
    sentence: sourceLocation(first.edition, line, line.expressions[slot]),
    text,
    word: f.original.chinese.lines[text].interlinear[slot].chinese,
  };
}
const today = source('我是老师。今天，我要用中文说话。', 1);
describe('published editions and visited conversations', () => {
  it('keeps the original route, FSRS reference and saved example byte-identical through a compatible edit', () => {
    const unchanged = JSON.stringify([oldRoute, today]),
      mapped = compatibleContext(today, first, next)!;
    const original = resolveLine(
      today,
      first,
      f.original,
      f.story,
      visitedCursors(first, oldRoute, f.story),
    )!;
    const revised = resolveLine(
      mapped,
      next,
      f.pack,
      f.revised,
      visitedCursors(next, newRoute, f.revised),
    )!;
    expect(revised.cursor).not.toBe(original.cursor);
    expect(revised.line.id).toBe(original.line.id);
    expect(revised.annotation.interlinear[revised.index].pinyin).toBe(
      'jīntiān',
    );
    expect(revised.annotation.english).toContain('speak Chinese');
    expect(JSON.stringify([oldRoute, today])).toBe(unchanged);
    expect(assertRoute(first, oldRoute, f.story).cursor).toBe(
      replayStory(f.story, oldRoute.progress.steps, 1).cursor,
    );
  });
  it('denies incompatible replay and unvisited branches', () => {
    expect(() => assertRoute(next, oldRoute, f.revised)).toThrow();
    expect(visitedCursors(next, oldRoute, f.revised).size).toBe(0);
    const other = source('欢迎你们来看我们。慢慢说。');
    expect(
      resolveLine(
        other,
        first,
        f.original,
        f.story,
        visitedCursors(first, oldRoute, f.story),
      ),
    ).toBeUndefined();
    expect(
      compatibleContext(source('那今天，我是老师。'), first, next),
    ).toBeUndefined();
  });
  it('honours an explicitly renamed occurrence only in its original branch and scene',()=>{
    const edited=structuredClone(next),line=Object.values(edited.lines).find(l=>l.id===today.sentence.split('.')[1])!;
    const expression=line.expressions[1];line.id='renamed-line';edited.equivalents={[today.sentence]:{line:line.id,expression}};
    expect(compatibleContext(today,first,edited)?.sentence).toBe('rehearsal.renamed-line.'+expression);
    line.branch='different';expect(compatibleContext(today,first,edited)).toBeUndefined();
  });
  it('distinguishes identical lines and rejects deleted or replaced expressions', () => {
    expect(compatibleContext(source('我是老师。今天，我要用中文说话。',2),first,next)).toBeUndefined();
    const repeats = f.revised.nodes.flatMap((n: any, i: number) =>
      n.text === '还有十分钟。' ? [next.lines[i].id] : [],
    );
    expect(new Set(repeats).size).toBe(2);
    for (const text of ['你怎么还没回家？', '对！这次不用吃老师了。'])
      expect(compatibleContext(source(text), first, next)).toBeUndefined();
  });
  it('preserves a moved, compatible line independently of its new position', () => {
    const moved = source('学生的爸爸妈妈快来了。');
    expect(
      resolveLine(
        compatibleContext(moved, first, next)!,
        next,
        f.pack,
        f.revised,
        visitedCursors(next, newRoute, f.revised),
      )?.node.text,
    ).toBe(moved.text);
  });
  it('separates profiles and offers one or three encounters', () => {
    expect(profileKey('a', 'story')).not.toBe(profileKey('b', 'story'));
    expect(forExperience('Enjoy the Story').count).toBe(1);
    expect(forExperience('Learn the Language').count).toBe(3);
    expect(forExperience('Listening Immersion').items[0].characters).toBe(
      false,
    );
  });
});
