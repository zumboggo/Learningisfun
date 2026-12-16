import { blanks, type Source, type Target } from './generated-sources';
export function clozeTargets(text: string, existing: Target[]): Target[] {
  const byKey = new Map(existing.map((t) => [t.key, t])),
    targets = new Map<string, Target>();
  for (const p of blanks(text)) {
    if (!p.key) continue;
    const prior = targets.get(p.key);
    if (prior) {
      if (!prior.answer.split(' · ').includes(p.text)) prior.answer += ' · ' + p.text;
      continue;
    }
    const t = byKey.get(p.key);
    targets.set(p.key, {
      ...t,
      key: p.key,
      id: t?.id || crypto.randomUUID(),
      answer: p.text,
      hint: p.hint || t?.hint || '',
    });
  }
  return [...targets.values()];
}
export function hideSelection(s: Source, start: number, end: number, groupKey?: string) {
  const text = s.text || '',
    selection = text.slice(start, end),
    before = text.slice(0, start);
  if (
    !selection.trim() ||
    /[{}]/.test(selection) ||
    before.lastIndexOf('{{') > before.lastIndexOf('}}')
  )
    throw Error('Highlight an unmarked word or phrase first.');
  const numbers = s.targets.map((t) => Number(t.key?.slice(1)) || 0);
  const key = groupKey || 'c' + (Math.max(0, ...numbers) + 1);
  const value = before + '{{' + key + '::' + selection + '}}' + text.slice(end);
  return { text: value, targets: clozeTargets(value, s.targets) };
}
