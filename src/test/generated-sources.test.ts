import { describe, expect, it } from 'vitest';
import {
  blanks,
  projectSource,
  stableKey,
  validateSource,
  type Source,
} from '@/services/generated-sources';
import { clozeTargets, hideSelection } from '@/services/cloze-author';
import { csvSources, exportSources, inspectSources, pastedRows } from '@/services/source-package';
import { packClips } from '@/services/pronunciation-pack';
import { exampleSource } from '@/data/source-examples';
const map = (): Source => {
  const s = exampleSource('image');
  s.targets = [s.targets[0], { ...s.targets[0], id: 'second', answer: 'Second label' }];
  return s;
};
const copy = (s: Source) => structuredClone(s);
async function ids(s: Source) {
  return (await projectSource('deck', s, '')).map((c) => c.$id);
}
describe('Persisted targets', () => {
  it.each([
    'move',
    'resize',
    'shape',
    'explanation',
    'spelling',
    'audio',
    'reorder',
    'add',
    'remove',
    'image',
    'timing',
  ])('preserves unrelated FSRS identities for %s', async (edit) => {
    const a = map(),
      b = copy(a),
      target = b.targets[0],
      g = target.shapes![0],
      before = await ids(a);
    switch (edit) {
      case 'move':
        g.x = 0.3;
        break;
      case 'resize':
        g.w = 0.09;
        break;
      case 'shape':
        g.type = 'ellipse';
        break;
      case 'explanation':
        target.detail = 'Corrected';
        break;
      case 'spelling':
        target.answer = 'Paris, France';
        break;
      case 'audio':
        target.audio = 'pronunciation/v1/' + 'a'.repeat(24) + '.mp3';
        break;
      case 'reorder':
        b.targets.reverse();
        break;
      case 'add':
        b.targets.unshift({ ...target, id: 'added' });
        break;
      case 'remove':
        b.targets.pop();
        break;
      case 'image':
        b.image = 'atlas/v1/revised.webp';
        break;
      case 'timing':
        b.seconds = 8;
        break;
    }
    const after = await ids(b);
    for (const t of b.targets) {
      const i = a.targets.findIndex((x) => x.id === t.id);
      if (i >= 0) expect(after[b.targets.indexOf(t)]).toBe(before[i]);
    }
  });
  it('separates target state, source identity, deck identity and replacement targets', async () => {
    const s = map(),
      [a, b] = await ids(s);
    expect(a).not.toBe(b);
    expect(a).not.toBe(await stableKey('other', s.id, s.targets[0].id));
    expect(a).not.toBe(await stableKey('deck', s.id));
    s.targets[0].id = 'new';
    expect((await ids(s))[0]).not.toBe(a);
  });
  it('stores one image reference for a multi-target pack and projects opaque sibling IDs', async () => {
    const s = map(),
      rows = await projectSource('deck', s, '');
    expect(packClips(rows, false)).toHaveLength(1);
    expect(rows[0].languageMedia).not.toContain('Second label');
  });
  it.each([
    'negative width',
    'outside',
    'duplicate',
    'invalid ref',
    'invalid time',
    'invalid source id',
  ])('rejects %s', (key) => {
    const s = map();
    switch (key) {
      case 'negative width':
        s.targets[0].shapes![0].w = -1;
        break;
      case 'outside':
        s.targets[0].shapes![0].x = 1;
        break;
      case 'duplicate':
        s.targets[0].id = s.targets[1].id;
        break;
      case 'invalid ref':
        s.image = 'https://external.invalid';
        break;
      case 'invalid time':
        s.seconds = -1;
        break;
      case 'invalid source id':
        delete (s as Partial<Source>).id;
        break;
    }
    expect(() => validateSource(s)).toThrow();
  });
});
describe('Cloze authoring and content exchange', () => {
  it('hides a Unicode selection, groups repeated ordinals and preserves unselected Chinese', async () => {
    const s = { ...exampleSource('cloze'), text: '成都在四川，昆明在云南。', targets: [] };
    const one = { ...s, ...hideSelection(s, 0, 2) },
      two = {
        ...one,
        ...hideSelection(one, one.text.indexOf('四川'), one.text.indexOf('四川') + 2),
      },
      group = {
        ...two,
        ...hideSelection(two, two.text.indexOf('昆明'), two.text.indexOf('昆明') + 2, 'c1'),
      };
    const rows = await projectSource('deck', group, '');
    expect(rows).toHaveLength(2);
    expect(rows[0].front).toBe('［…］在四川，［…］在云南。');
    expect(rows[0].back).toContain('成都 · 昆明');
  });
  it.each(['！{{c1::咖啡}}。', '今天，我喝{{c1::咖啡}}。', '{{c1::咖啡}}，我每天都喝。'])(
    'preserves the target after editing %s',
    async (text) => {
      const a = exampleSource('cloze'),
        b = { ...a, text, targets: clozeTargets(text, a.targets) };
      expect(await ids(a)).toEqual(await ids(b));
    },
  );
  it.each(['{{c1::}}', '{{c0::茶}}', '{{c1::茶', '{{c1::a::b::c}}', '{{c1::{{c2::x}}}}'])(
    'rejects malformed %s',
    (text) => expect(() => blanks(text)).toThrow(),
  );
  it('rejects overlapping selections', () => {
    const s = exampleSource('cloze'),
      i = s.text!.indexOf('咖');
    expect(() => hideSelection(s, i, i + 1)).toThrow();
  });
  it('imports multiple rows of targets with portable stable IDs', async () => {
    const file =
        'source_text,target,source_id,target_id\n成都在四川。,成都,place,city\n成都在四川。,四川,place,province',
      s = await csvSources(file);
    expect(s).toHaveLength(1);
    expect(s[0].targets.map((t) => t.id)).toEqual(['city', 'province']);
    expect(await ids(s[0])).toEqual(await ids((await csvSources(file))[0]));
  });
  it('rejects ambiguous repeated plain-text targets', async () => {
    await expect(csvSources('source_text,target\n茶还是茶,茶')).rejects.toThrow();
  });
  it('compares public package reimports and detects retired targets, duplicates, missing attachments and archived questions', async () => {
    const a = map(),
      pkg = await exportSources('owner', 'deck', [a]),
      row = { source: a, revision: 'r', retired: [], pending: [] };
    expect(inspectSources(pkg, [row]).matches).toBe(2);
    expect(
      inspectSources({ ...pkg, sources: [{ ...a, targets: a.targets.slice(1) }] }, [row]).archived,
    ).toBe(1);
    expect(() => inspectSources(pkg, [{ ...row, retired: [a.targets[0].id] }])).toThrow();
    expect(() => inspectSources({ ...pkg, sources: [a, a] }, [])).toThrow();
    a.image = 'clip_' + 'a'.repeat(30);
    expect(inspectSources(pkg, []).missing).toHaveLength(1);
    expect(JSON.stringify(pkg)).not.toMatch(/reviewCount|userId|schedule/);
  });
  it.each([
    ['茶\ttea', ''],
    ['茶 — tea', ''],
    ['茶,"tea, especially green"', ''],
  ])('previews delimiter, quoted fields and duplicates in %s', (text, delimiter) => {
    const r = pastedRows(text + '\n' + text + '\nmissing', delimiter, []);
    expect(r.cards).toHaveLength(1);
    expect(r.duplicates).toBe(1);
    expect(r.invalid).toBe(1);
  });
});
