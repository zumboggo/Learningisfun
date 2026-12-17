// A rehearsal only. This fixture is served by the isolated acceptance harness.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { validatePackage } from '../../functions/learning-content/src/story-engine.js';
export const slug = 'today-youre-the-teacher';
const read = (path) =>
  JSON.parse(readFileSync(new URL('../../' + path, import.meta.url), 'utf8'));
export function revisedEpisode() {
  const original = read(
      'public/stories/shared/chinese-demos/' + slug + '/episode.json',
    ),
    pack = structuredClone(original);
  const first = read('src/data/episode-editions/' + slug + '.json'),
    e = structuredClone(first),
    story = validatePackage(original).story;
  const rows = pack.script
    .split('\n')
    .map((text, i) => ({
      text,
      identity: structuredClone(
        first.lines[story.nodes.findIndex((n) => n.line === i + 1)],
      ),
    }));
  function row(text) {
    const r = rows.find((r) => r.text === text);
    assert(r, text);
    return r;
  }
  const clock = row('I: 还有十分钟。'),
    today = row('I: 我是老师。今天，我要用中文说话。');
  rows.splice(rows.indexOf(clock), 0, {
    ...clock,
    identity: {
      ...clock.identity,
      id: 'lnewopening',
      expressions: ['xnewtime', 'xnewminutes'],
    },
  });
  const before = today.text.slice(3),
    after = before.replace('今天，', '今天：');
  today.text = 'I: ' + after;
  const ann = (pack.chinese.lines[after] = structuredClone(
    pack.chinese.lines[before],
  ));
  ann.english = 'I am the teacher. Today I need to speak Chinese.';
  ann.interlinear[1].chinese = '今天：';
  ann.interlinear[1].pinyin = 'jīntiān';
  ann.interlinear.splice(2,2,{chinese:'我要用中文',pinyin:'wǒ yào yòng zhōngwén',gloss:'I need to use Chinese'});
  today.identity.expressions.splice(2,2,'xcombinedphrase');
  ann.pinyin = ann.interlinear.map((g) => g.pinyin).join(' ');
  pack.chinese.audio['I|' + after] = pack.chinese.audio['I|' + before];
  const moved = row('I: 学生的爸爸妈妈快来了。');
  rows.splice(rows.indexOf(moved), 1);
  rows.splice(rows.indexOf(clock), 0, moved);
  const removed = row('Alex: 你怎么还没回家？');
  rows.splice(rows.indexOf(removed), 1);
  const changed = row('Kevin: 对！这次不用吃老师了。');
  const replacement = 'Kevin: 我帮你练习，好吗？';
  const alternate = row(replacement);
  changed.text = replacement;
  changed.identity = {
    ...changed.identity,
    id: 'lnewproposal',
    expressions: alternate.identity.expressions.map((_, i) => 'xnew' + i),
  };
  row('option repeat "请再说一遍。" -> repeat').text =
    'option repeat "我们写短一点。" -> repeat';
  const relocated = row('Kevin: 那今天，我是老师。');
  rows.splice(rows.indexOf(relocated), 1);
  rows.splice(rows.indexOf(row('goto practice')), 0, relocated);
  relocated.identity.branch = 'repeat';
  return finish();
  function finish() {
    pack.script = rows.map((r) => r.text).join('\n');
    const compiled = validatePackage(pack);
    assert.deepEqual(compiled.errors, []);
    e.edition = 'rehearsal';
    e.packagePath =
      'stories/shared/chinese-demos/' +
      slug +
      '/editions/rehearsal/episode.json';
    e.sha256 = createHash('sha256').update(JSON.stringify(pack)).digest('hex');
    e.lines = {};
    for (const [i, n] of compiled.story.nodes.entries())
      if (n.type === 'say') {
        const id = rows[n.line - 1].identity;
        assert(id, n.text);
        e.lines[i] = id;
      }
    return {
      original,
      first,
      story,
      pack,
      edition: e,
      revised: compiled.story,
    };
  }
}
